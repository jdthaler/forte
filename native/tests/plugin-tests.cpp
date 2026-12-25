// plugin-tests.cpp — the shared CLAP plugin driven as a host drives it, on the smoke-test
// instrument: any sample rate and block size, notes and MIDI, presets, controllers, state, and MPE
// (from MIDI, and as CLAP's note expressions).

#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <numbers>
#include <string>
#include <vector>

#include <clap/clap.h>

#include "check.h"
#include "plugin.h"

const forte::InstrumentInfo &forte_instrument();

namespace {

struct Events { // a host's event lists
  std::vector<std::vector<uint8_t>> in;
  std::vector<clap_event_param_value_t> out;
  clap_input_events_t inList{this, [](const clap_input_events_t *l) { return (uint32_t)((Events *)l->ctx)->in.size(); },
                             [](const clap_input_events_t *l, uint32_t i) { return (const clap_event_header_t *)((Events *)l->ctx)->in[i].data(); }};
  clap_output_events_t outList{this, [](const clap_output_events_t *l, const clap_event_header_t *h) {
                                 if (h->type == CLAP_EVENT_PARAM_VALUE) ((Events *)l->ctx)->out.push_back(*(const clap_event_param_value_t *)h);
                                 return true; }};
  template <class E> void add(const E &e) { in.emplace_back((const uint8_t *)&e, (const uint8_t *)&e + sizeof e); }
  void note(uint32_t t, bool on, int key, double vel) {
    clap_event_note_t e{{sizeof e, t, CLAP_CORE_EVENT_SPACE_ID, (uint16_t)(on ? CLAP_EVENT_NOTE_ON : CLAP_EVENT_NOTE_OFF), 0}, -1, 0, 0, (int16_t)key, vel};
    add(e);
  }
  void note(uint32_t t, bool on, int channel, int key, double vel) {
    clap_event_note_t e{{sizeof e, t, CLAP_CORE_EVENT_SPACE_ID, (uint16_t)(on ? CLAP_EVENT_NOTE_ON : CLAP_EVENT_NOTE_OFF), 0}, -1, 0, (int16_t)channel, (int16_t)key, vel};
    add(e);
  }
  void expression(uint32_t t, int id, int channel, int key, double v) {
    clap_event_note_expression_t e{{sizeof e, t, CLAP_CORE_EVENT_SPACE_ID, CLAP_EVENT_NOTE_EXPRESSION, 0}, (clap_note_expression)id, -1, 0, (int16_t)channel, (int16_t)key, v};
    add(e);
  }
  // MPE's configuration message on a master (channel 0 or 15): `members` member channels
  void mcm(uint32_t t, int master, int members) {
    midi(t, 0xb0 | master, 101, 0); midi(t, 0xb0 | master, 100, 6); midi(t, 0xb0 | master, 6, members);
  }
  void bend(uint32_t t, int channel, double v) { // −1 … 1
    const int b = std::clamp((int)std::lround(v * 8191) + 8192, 0, 16383);
    midi(t, 0xe0 | channel, b & 127, b >> 7);
  }
  void midi(uint32_t t, uint8_t a, uint8_t b, uint8_t c) {
    clap_event_midi_t e{{sizeof e, t, CLAP_CORE_EVENT_SPACE_ID, CLAP_EVENT_MIDI, 0}, 0, {a, b, c}};
    add(e);
  }
  void param(uint32_t t, clap_id id, double v) {
    clap_event_param_value_t e{{sizeof e, t, CLAP_CORE_EVENT_SPACE_ID, CLAP_EVENT_PARAM_VALUE, 0}, id, nullptr, -1, -1, -1, -1, v};
    add(e);
  }
};

const clap_host_t host{CLAP_VERSION, nullptr, "tests", "Forte", "", "1", [](const clap_host_t *, const char *) -> const void * { return nullptr; },
                       [](const clap_host_t *) {}, [](const clap_host_t *) {}, [](const clap_host_t *) {}};

struct Instance {
  const clap_plugin_t *p;
  const clap_plugin_params_t *params;
  const clap_plugin_state_t *state;
  explicit Instance(double fs) {
    forte::entryInit(forte_instrument());
    auto f = (const clap_plugin_factory_t *)forte::entryFactory(CLAP_PLUGIN_FACTORY_ID);
    p = f->create_plugin(f, &host, f->get_plugin_descriptor(f, 0)->id);
    p->init(p);
    params = (const clap_plugin_params_t *)p->get_extension(p, CLAP_EXT_PARAMS);
    state = (const clap_plugin_state_t *)p->get_extension(p, CLAP_EXT_STATE);
    p->activate(p, fs, 1, 4096);
    p->start_processing(p);
  }
  ~Instance() { p->stop_processing(p); p->deactivate(p); p->destroy(p); }
  clap_id id(const char *name) {
    for (uint32_t i = 0; i < params->count(p); i++) { clap_param_info_t info; params->get_info(p, i, &info); if (!std::strcmp(info.name, name)) return info.id; }
    return CLAP_INVALID_ID;
  }
  double value(const char *name) { double v = 0; params->get_value(p, id(name), &v); return v; }
  // run n frames in blocks of `block`, events (sorted, absolute times) delivered in their block
  std::vector<float> run(int n, int block, Events &ev) {
    std::vector<float> L(n), R(n);
    size_t next = 0;
    for (int at = 0; at < n; at += block) {
      const int m = std::min(block, n - at);
      Events e;
      while (next < ev.in.size()) {
        auto *h = (clap_event_header_t *)ev.in[next].data();
        if ((int)h->time >= at + m) break;
        std::vector<uint8_t> copy = ev.in[next++];
        ((clap_event_header_t *)copy.data())->time -= at;
        e.in.push_back(copy);
      }
      float *ch[2] = {L.data() + at, R.data() + at};
      clap_audio_buffer_t out{ch, nullptr, 2, 0, 0};
      clap_process_t proc{-1, (uint32_t)m, nullptr, nullptr, &out, 0, 1, &e.inList, &e.outList};
      p->process(p, &proc);
      ev.out.insert(ev.out.end(), e.out.begin(), e.out.end());
    }
    return L;
  }
};

// the amplitude of the tone at f Hz in x[a … b)
double tone(const std::vector<float> &x, double f, double fs, int a, int b) {
  double c = 0, d = 0;
  for (int i = a; i < b; i++) { c += x[i] * std::cos(2 * std::numbers::pi * f * i / fs); d += x[i] * std::sin(2 * std::numbers::pi * f * i / fs); }
  return 2 * std::hypot(c, d) / (b - a);
}
// the loudest of the frequencies `fs` in x[a … b), as an index
int loudest(const std::vector<float> &x, std::initializer_list<double> fs, int a, int b) {
  int best = -1, k = 0;
  double m = 0;
  for (double f : fs) { const double t = tone(x, f, 48000, a, b); if (t > m) { m = t; best = k; } k++; }
  return best;
}

double peak(const std::vector<float> &x, int a = 0, int b = -1) {
  double m = 0;
  for (int i = a; i < (b < 0 ? (int)x.size() : b); i++) { if (!std::isfinite(x[i])) return INFINITY; m = std::max(m, (double)std::fabs(x[i])); }
  return m;
}

} // namespace

TEST("plugin: plays at 44.1, 48, 96 and 192 kHz, with any block size, the same sound") {
  for (double fs : {44100.0, 48000.0, 96000.0, 192000.0}) {
    std::vector<float> first;
    for (int block : {1, 37, 128, 512, 4096}) {
      Instance in(fs);
      Events ev;
      ev.note(100, true, 60, 0.8); ev.note((uint32_t)(0.3 * fs), false, 60, 0);
      auto L = in.run((int)(0.5 * fs), block, ev);
      CHECK(peak(L) > 0.01 && peak(L) < 1);
      if (first.empty()) first = L;
      else { double d = 0; for (size_t i = 0; i < L.size(); i++) d = std::max(d, (double)std::fabs(L[i] - first[i])); CHECK(d < 2e-5); } // (a faded voice is dropped at a block's end)
      CHECK(peak(L, 0, 100) == 0); // nothing before the note, to the sample
    }
  }
}
TEST("plugin: MIDI notes, the pedal, All Notes Off") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0xb0, 64, 127);           // pedal down
  ev.midi(10, 0x90, 64, 100);
  ev.midi(4800, 0x80, 64, 0);          // released, but the pedal holds it
  ev.midi(24000, 0xb0, 123, 0);        // All Notes Off
  auto L = in.run(48000, 128, ev);
  CHECK(peak(L, 9600, 12000) > 0.01);  // still sounding under the pedal
  CHECK(peak(L, 24200, 48000) == 0);   // silenced
}
TEST("plugin: keys past a historical compass play once Full range opens it, in the window too") {
  auto level = [](int key, bool open) {
    Instance in(48000);
    Events ev;
    if (open) ev.param(0, in.id("Full range"), 1);
    ev.note(10, true, key, 0.8);
    return peak(in.run(4800, 128, ev));
  };
  CHECK(level(60, false) > 0.01 && level(36, false) > 0.01 && level(96, false) > 0.01); // the compass, 36–96
  CHECK(level(35, false) == 0 && level(21, false) == 0 && level(108, false) == 0);    // past it: silent
  CHECK(level(21, true) > 0.01 && level(108, true) > 0.01);                           // opened: every key
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  const std::string d = bridge->call(in.p, "[\"describe\"]");
  CHECK(d.find("\"keyLo\": 21") != std::string::npos && d.find("\"keyHi\": 108") != std::string::npos);
  CHECK(d.find("\"compass\": [36, 96, 2]") != std::string::npos); // the window's keys follow the toggle
}
TEST("plugin: a note past the keys that play is counted for the window, which says so: the last, the keys, what opens them, how MIDI moved it") {
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  auto miss = [&] { // poll()'s "miss", as it reads
    const std::string r = bridge->call(in.p, "[\"poll\"]");
    const size_t at = r.find('[', r.find("\"miss\":"));
    return at == std::string::npos ? std::string() : r.substr(at, r.find(']', at) + 1 - at);
  };
  CHECK(miss() == "[0, -1, 36, 96, false, 0, 0]");        // none yet
  Events ev;
  ev.note(10, true, 60, 0.8);                             // in the compass: no miss
  ev.midi(20, 0x90, 100, 100);                            // past it: still in keyLo…keyHi, so Full range would play it
  in.run(128, 128, ev);
  CHECK(miss() == "[1, 100, 36, 96, true, 0, 0]");
  Events moved;
  moved.param(0, in.id("Octave"), 5);                     // +1
  moved.midi(10, 0x90, 108, 100);                         // C8 an octave up: past every key
  in.run(128, 128, moved);
  CHECK(miss() == "[2, 120, 36, 96, false, 1, 0]");
  bridge->call(in.p, "[\"note\", 30, 0.8]");             // the window's own key: Octave doesn't move it
  Events none;
  in.run(128, 128, none);
  CHECK(miss() == "[3, 30, 36, 96, true, 0, 0]");
  Events open;
  open.param(0, in.id("Full range"), 1);
  open.note(10, true, 30, 0.8);                           // plays now
  in.run(128, 128, open);
  CHECK(miss() == "[3, 30, 21, 108, false, 0, 0]");
}
TEST("plugin: a key held past the keys that play is told to the window until it is let go, on every channel holding it") {
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  auto list = [&](const char *name) { // poll()'s "keys" or "quiet", as it reads
    const std::string r = bridge->call(in.p, "[\"poll\"]");
    const size_t at = r.find('[', r.find(std::string("\"") + name + "\":"));
    return at == std::string::npos ? std::string() : r.substr(at, r.find(']', at) + 1 - at);
  };
  auto play = [&](std::initializer_list<std::array<int, 3>> midi) {
    Events ev;
    for (auto &m : midi) ev.midi(0, (uint8_t)m[0], (uint8_t)m[1], (uint8_t)m[2]);
    in.run(128, 128, ev);
  };
  CHECK(list("quiet") == "[]");
  play({{0x90, 60, 100}, {0x90, 100, 100}, {0x91, 100, 100}, {0x90, 20, 100}}); // the compass is 36–96
  CHECK(list("keys") == "[60]" && list("quiet") == "[20, 100]");
  play({{0x80, 100, 0}});
  CHECK(list("quiet") == "[20, 100]"); // the other channel's still down
  play({{0x81, 100, 0}, {0x80, 20, 0}});
  CHECK(list("keys") == "[60]" && list("quiet") == "[]");
  Events up;
  up.param(0, in.id("Octave"), 5); // an octave up: 90 plays 102, past the compass, and its note-off finds it
  up.midi(1, 0x90, 90, 100);
  in.run(128, 128, up);
  CHECK(list("quiet") == "[102]");
  Events back;
  back.param(0, in.id("Octave"), 4);
  back.midi(1, 0x80, 90, 0);
  back.midi(2, 0x90, 99, 100);
  in.run(128, 128, back);
  CHECK(list("quiet") == "[99]");
  play({{0xb0, 123, 0}}); // All Notes Off lets go of them too
  CHECK(list("keys") == "[]" && list("quiet") == "[]");
}
TEST("plugin: the velocity curve bends MIDI velocity; the soft pedal strikes softer") {
  auto level = [](int curve, bool softPedal) {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Velocity curve"), curve);
    if (softPedal) ev.midi(1, 0xb0, 67, 127);
    ev.midi(10, 0x90, 60, 64);
    return peak(in.run(4800, 128, ev));
  };
  const double normal = level(1, false), v = 64 / 127.0;
  CHECK(normal > 0.001);
  CHECK_NEAR(level(0, false) / normal, std::pow(v, 0.6) / v, 0.02);
  CHECK_NEAR(level(2, false) / normal, std::pow(v, 1.6) / v, 0.02);
  CHECK_NEAR(level(1, true) / normal, 0.6, 0.02);
  Instance in(48000);
  CHECK(std::fabs(in.value("Velocity curve") - 1) < 1e-12); // Normal by default
  char text[64];
  in.params->value_to_text(in.p, in.id("Velocity curve"), 2, text, sizeof text);
  CHECK(!std::strcmp(text, "Hard"));
}
TEST("plugin: Quality is the plugin's own (High by default, not automatable), reaches the engine, and is High when the host renders offline") {
  // two notes at once: the smoke engine plays one voice at Low
  auto level = [](double quality, bool offline) {
    Instance in(48000);
    if (offline) {
      auto render = (const clap_plugin_render_t *)in.p->get_extension(in.p, CLAP_EXT_RENDER);
      CHECK(render && !render->has_hard_realtime_requirement(in.p));
      in.p->stop_processing(in.p);
      CHECK(render->set(in.p, CLAP_RENDER_OFFLINE));
      in.p->start_processing(in.p);
    }
    Events ev;
    ev.param(0, in.id("Quality"), quality);
    ev.note(10, true, 60, 0.8); ev.note(10, true, 67, 0.8);
    return peak(in.run(9600, 128, ev));
  };
  const double high = level(0, false), low = level(2, false);
  CHECK(high > 0.25 && low > 0.1 && low < 0.2);         // two voices, then one
  CHECK(std::fabs(level(1, false) - high) < 1e-9);      // Medium: eight voices, both play
  CHECK(std::fabs(level(2, true) - high) < 1e-9);       // offline: High
  Instance in(48000);
  CHECK(in.value("Quality") == 0);
  char text[64];
  CHECK(in.params->value_to_text(in.p, in.id("Quality"), 2, text, sizeof text) && std::string(text) == "Low");
  clap_param_info_t info;
  for (uint32_t i = 0; i < in.params->count(in.p); i++) if (in.params->get_info(in.p, i, &info) && info.id == in.id("Quality")) break;
  CHECK(!(info.flags & CLAP_PARAM_IS_AUTOMATABLE) && std::string(info.module) == "CPU");
}
TEST("plugin: the sostenuto pedal holds the keys down as it goes down, and only those") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0x90, 60, 100);
  ev.midi(100, 0xb0, 66, 127);         // sostenuto down: 60 is caught
  ev.midi(200, 0x80, 60, 0);           // let go, but held
  ev.midi(300, 0x90, 72, 100);         // struck after: not caught
  ev.midi(4800, 0x80, 72, 0);
  ev.midi(24000, 0xb0, 66, 0);         // sostenuto up: 60 ends
  auto L = in.run(48000, 128, ev);
  // only 60 is left after 72's damping: its pitch alone from 0.15 s
  int crossings = 0;
  for (int i = 14400; i < 19200; i++) crossings += (L[i - 1] < 0) != (L[i] < 0);
  CHECK(std::abs(crossings / 2 / 0.1 - 261.6) < 15);
  CHECK(peak(L, 14400, 19200) > 0.001);
  CHECK(peak(L, 40000, 48000) < 1e-4);
}
TEST("plugin: the Preset parameter applies a preset, keeping the kept parameters, and tells the host") {
  Instance in(48000);
  Events ev;
  ev.param(0, in.id("Volume"), 1.5);
  ev.param(10, in.id("Preset"), 1);    // "Long ring": decay 6
  in.run(256, 128, ev);
  CHECK(std::fabs(in.value("Ring time") - 6) < 1e-12);
  CHECK(std::fabs(in.value("Volume") - 1.5) < 1e-12); // kept
  bool told = false;
  for (auto &e : ev.out) told |= e.param_id == in.id("Ring time") && e.value == 6;
  CHECK(told);
}
TEST("plugin: a preset's change fades the sound out in 6 ms and back in 12 ms, so it doesn't click (shared/worklet.js)") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0x90, 60, 100);
  ev.param(4800, in.id("Preset"), 1);
  auto L = in.run(9600, 64, ev);
  CHECK(std::fabs(in.value("Ring time") - 6) < 1e-12); // the host hears of it at once
  const double playing = peak(L, 4600, 4800);
  CHECK(playing > 0.01);
  CHECK(peak(L, 4800 + 280, 4800 + 300) < 0.02 * playing); // at the bottom, 6 ms on
  CHECK(peak(L, 4800 + 900, 4800 + 1100) > 0.5 * playing); // back up by 18 ms
  double jump = 0, usual = 0;
  for (int i = 4700; i < 4800; i++) usual = std::max(usual, (double)std::fabs(L[i] - L[i - 1]));
  for (int i = 4800; i < 6000; i++) jump = std::max(jump, (double)std::fabs(L[i] - L[i - 1]));
  CHECK(jump < 1.5 * usual);
}
TEST("plugin: Morph takes every parameter part way from one preset to another, keeps the kept ones and tells the host") {
  Instance in(48000);
  CHECK(in.value("Morph from") == 0 && in.value("Morph to") == 1 && in.value("Morph") == 0); // Default settings to the first preset
  Events ev;
  ev.param(0, in.id("Volume"), 1.5);
  ev.param(10, in.id("Morph"), 0.5);   // Ring time 1 s to "Long ring"'s 6 s, a log parameter: by equal ratios
  in.run(256, 128, ev);
  CHECK(std::fabs(in.value("Ring time") - std::sqrt(6.0)) < 1e-9);
  CHECK(std::fabs(in.value("Volume") - 1.5) < 1e-12); // kept
  bool told = false;
  for (auto &e : ev.out) told |= e.param_id == in.id("Ring time") && std::fabs(e.value - std::sqrt(6.0)) < 1e-9;
  CHECK(told);
  Events end;
  end.param(0, in.id("Morph"), 1);     // all the way: the preset itself, and the Preset menu names it
  in.run(128, 128, end);
  CHECK(std::fabs(in.value("Ring time") - 6) < 1e-12 && in.value("Preset") == 1);
  Events back;
  back.param(0, in.id("Morph"), 0);
  in.run(128, 128, back);
  CHECK(std::fabs(in.value("Ring time") - 1) < 1e-12 && in.value("Preset") == 0);
  // choosing a preset makes it where Morph starts now, at 0 %, even Morph to's (the window's menu is From)
  Events at;
  at.param(0, in.id("Morph"), 0.5);
  at.param(1, in.id("Preset"), 1);
  in.run(128, 128, at);
  CHECK(in.value("Morph from") == 1 && in.value("Morph to") == 1 && in.value("Morph") == 0 && std::fabs(in.value("Ring time") - 6) < 1e-12);
  // Keep this mix (the window's): Morph back at 0, every value where Morph put it, and the host told
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  Events mix;
  mix.param(0, in.id("Morph to"), 0);
  mix.param(1, in.id("Morph"), 0.5);
  in.run(128, 128, mix);
  CHECK(std::fabs(in.value("Ring time") - std::sqrt(6.0)) < 1e-9);
  bridge->call(in.p, "[\"keepMix\"]");
  Events kept;
  in.run(128, 128, kept);
  CHECK(in.value("Morph") == 0 && in.value("Morph from") == 1 && std::fabs(in.value("Ring time") - std::sqrt(6.0)) < 1e-9);
  bool zero = false;
  for (auto &e : kept.out) zero |= e.param_id == in.id("Morph") && e.value == 0;
  CHECK(zero);
  // at 100 %, the mix is Morph to's preset, where the morph starts now
  Events whole;
  whole.param(0, in.id("Morph"), 1);
  in.run(128, 128, whole);
  bridge->call(in.p, "[\"keepMix\"]");
  Events kept2;
  in.run(128, 128, kept2);
  CHECK(in.value("Morph") == 0 && in.value("Morph from") == 0 && std::fabs(in.value("Ring time") - 1) < 1e-12);
  char text[64];
  CHECK(in.params->value_to_text(in.p, in.id("Morph"), 0.4, text, sizeof text) && std::string(text) == "40 %");
  CHECK(in.params->value_to_text(in.p, in.id("Morph to"), 1, text, sizeof text) && std::string(text) == "Long ring");
  clap_param_info_t info{};
  for (uint32_t i = 0; i < in.params->count(in.p); i++) if (in.params->get_info(in.p, i, &info) && info.id == in.id("Morph")) break;
  CHECK(info.flags & CLAP_PARAM_IS_AUTOMATABLE);
}
TEST("plugin: Morph's top is the sound as it is when the window moves a control (a custom configuration, kept with the state), Swap trades the ends keeping the sound, and the window's menu names the preset the sound is") {
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  auto call = [&](const char *json) { return bridge->call(in.p, json); };
  auto named = [&] { // poll()'s "named": the preset the parameters are, or -1
    const std::string r = call("[\"poll\"]");
    const size_t at = r.find("\"named\": ");
    return at == std::string::npos ? -9 : std::atoi(r.c_str() + at + 9);
  };
  call("[\"describe\"]");
  CHECK(named() == 0); // Default settings
  char text[64];
  CHECK(in.params->value_to_text(in.p, in.id("Morph from"), 2, text, sizeof text) && std::string(text) == "Custom configuration");
  Events moved;
  moved.param(0, in.id("Ring time"), 2.5); // a control moved by hand, Morph on
  in.run(128, 128, moved);
  CHECK(named() == -1); // Custom configuration
  call("[\"morphHere\", 0]");
  Events none;
  in.run(128, 128, none);
  CHECK(in.value("Morph from") == 2 && in.value("Morph") == 0 && std::fabs(in.value("Ring time") - 2.5) < 1e-12);
  Events half;
  half.param(0, in.id("Morph"), 0.5); // from the custom configuration's 2.5 s to "Long ring"'s 6 s
  in.run(128, 128, half);
  CHECK(std::fabs(in.value("Ring time") - std::sqrt(2.5 * 6)) < 1e-9);
  call("[\"morphSwap\"]");
  in.run(128, 128, none);
  CHECK(in.value("Morph from") == 1 && in.value("Morph to") == 2 && in.value("Morph") == 0.5 && std::fabs(in.value("Ring time") - std::sqrt(2.5 * 6)) < 1e-9);
  Events bottom;
  bottom.param(0, in.id("Morph"), 1); // all the way down: the custom configuration, which names no preset
  in.run(128, 128, bottom);
  CHECK(std::fabs(in.value("Ring time") - 2.5) < 1e-12 && in.value("Preset") == 0 && named() == -1);
  // a kept parameter moved (the volume) leaves the top as it is
  call("[\"morphHere\", 1]");
  in.run(128, 128, none);
  CHECK(in.value("Morph from") == 1 && in.value("Morph") == 1);
  // saved and loaded: the custom configuration at the bottom too
  std::string saved;
  clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
  CHECK(in.state->save(in.p, &os));
  CHECK(saved.find("\nmorphTo.decay 2.5\n") != std::string::npos && saved.find("morphFrom.") == std::string::npos);
  Instance b(48000);
  struct Reader { std::string s; size_t at = 0; } r{saved};
  clap_istream_t is{&r, [](const clap_istream_t *s, void *buf, uint64_t n) -> int64_t {
    auto *r = (Reader *)s->ctx; const size_t k = std::min<size_t>(n, r->s.size() - r->at);
    std::memcpy(buf, r->s.data() + r->at, k); r->at += k; return (int64_t)k; }};
  CHECK(b.state->load(b.p, &is));
  Events top;
  top.param(0, b.id("Morph"), 0);
  b.run(128, 128, top);
  CHECK(std::fabs(b.value("Ring time") - 6) < 1e-12);
  Events down;
  down.param(0, b.id("Morph"), 1);
  b.run(128, 128, down);
  CHECK(b.value("Morph to") == 2 && std::fabs(b.value("Ring time") - 2.5) < 1e-12);
  // the top made where the sound is a preset's is that preset
  Events preset;
  preset.param(0, in.id("Preset"), 1);
  in.run(128, 128, preset);
  CHECK(named() == 1);
  call("[\"morphSwap\"]");
  in.run(128, 128, none);
  call("[\"morphHere\", -1]");
  in.run(128, 128, none);
  CHECK(in.value("Morph from") == 1 && in.value("Morph") == 0);
}
TEST("plugin: the mod wheel starts from where its control stands, a preset's or a hand's value, and comes back to it, after a song saved with the wheel up too") {
  Instance in(48000);
  auto wheel = [](Instance &in, int v) { Events ev; ev.midi(0, 0xb0, 1, (uint8_t)v); in.run(128, 128, ev); return in.value("Ring time"); };
  Events hand;
  hand.param(0, in.id("Ring time"), 3);
  in.run(128, 128, hand);
  CHECK(wheel(in, 0) == 3);                    // at rest: nothing moves
  CHECK(wheel(in, 1) > 3 && wheel(in, 1) < 3.2); // a touch: from there
  CHECK_NEAR(wheel(in, 127), 10, 1e-9);
  std::string saved;
  clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
  CHECK(in.state->save(in.p, &os));
  CHECK(saved.find("\nwheelRest 3\n") != std::string::npos);
  CHECK(wheel(in, 0) == 3);
  Instance again(48000);
  struct Reader { const std::string &t; size_t at = 0; } r{saved};
  clap_istream_t is{&r, [](const clap_istream_t *s, void *b, uint64_t n) -> int64_t { auto *r = (Reader *)s->ctx; n = std::min<uint64_t>(n, r->t.size() - r->at); std::memcpy(b, r->t.data() + r->at, n); r->at += n; return (int64_t)n; }};
  CHECK(again.state->load(again.p, &is));
  CHECK_NEAR(wheel(again, 64), 3 * std::pow(10 / 3.0, 64 / 127.0), 0.1);
  CHECK(wheel(again, 0) == 3);
  Events preset;                               // a preset chosen with the wheel up: from its value
  wheel(in, 127);
  preset.param(0, in.id("Preset"), 1);
  in.run(128, 128, preset);
  const double at = in.value("Ring time");
  CHECK(wheel(in, 0) == at);
}
TEST("plugin: the mod wheel moves its parameter from the default (at rest) to the maximum") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0xb0, 1, 127);
  in.run(128, 128, ev);
  CHECK(std::fabs(in.value("Ring time") - 10) < 1e-9);
  Events back;
  back.midi(0, 0xb0, 1, 0);
  in.run(128, 128, back);
  CHECK(std::fabs(in.value("Ring time") - 1) < 1e-9);
}
TEST("plugin: a foot controller: CC80 is the sustain pedal, CC81 the sostenuto, CC82 the soft pedal (a Roland FC-300's CTL 1, CTL 2, EXP 1's toe)") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0xb0, 80, 127);           // CTL 1 down: the sustain pedal
  ev.midi(10, 0x90, 64, 100);
  ev.midi(4800, 0x80, 64, 0);          // released, but the pedal holds it
  ev.midi(24000, 0xb0, 80, 0);         // CTL 1 up: the note ends
  auto L = in.run(48000, 128, ev);
  CHECK(peak(L, 9600, 12000) > 0.01);
  CHECK(peak(L, 40000, 48000) < 1e-4);
  auto level = [](int cc) {
    Instance in(48000);
    Events ev;
    if (cc) ev.midi(1, 0xb0, (uint8_t)cc, 127);
    ev.midi(10, 0x90, 60, 64);
    return peak(in.run(4800, 128, ev));
  };
  CHECK_NEAR(level(82) / level(0), 0.6, 0.02); // the soft pedal
  Instance s(48000);
  Events sev;
  sev.midi(0, 0x90, 60, 100);
  sev.midi(100, 0xb0, 81, 127);        // CTL 2: the sostenuto catches 60
  sev.midi(200, 0x80, 60, 0);
  auto S = s.run(24000, 128, sev);
  CHECK(peak(S, 14400, 19200) > 0.001);
}
TEST("plugin: a continuous sustain pedal is a switch where the dampers have no part way: up to 63 it is up, from 64 down") {
  auto left = [](int cc) {
    Instance in(48000);
    Events ev;
    ev.midi(0, 0xb0, 64, (uint8_t)cc);
    ev.midi(10, 0x90, 64, 100);
    ev.midi(4800, 0x80, 64, 0);
    return peak(in.run(24000, 128, ev), 19200, 24000);
  };
  CHECK(left(63) == left(0) && left(64) == left(127) && left(127) > 10 * left(0));
}
TEST("plugin: the volume (CC7) and expression (CC11) pedals turn the output down, (v/127)² each, smoothly; full until they move") {
  auto run = [](std::initializer_list<std::pair<int, int>> ccs) {
    Instance in(48000);
    Events ev;
    for (auto [cc, v] : ccs) ev.midi(0, 0xb0, (uint8_t)cc, (uint8_t)v);
    ev.midi(10, 0x90, 60, 100);
    return in.run(9600, 128, ev);
  };
  const auto full = run({}), top = run({{7, 127}, {11, 127}}), half = run({{7, 64}}), both = run({{7, 64}, {11, 64}}), off = run({{11, 0}});
  const double g = 64 / 127.0;
  CHECK(peak(full) > 0.01);
  CHECK(std::fabs(peak(top) - peak(full)) < 1e-9);         // both at the top: as without them
  CHECK_NEAR(peak(half, 4800, 9600) / peak(full, 4800, 9600), g * g, 0.01);
  CHECK_NEAR(peak(both, 4800, 9600) / peak(full, 4800, 9600), g * g * g * g, 0.01);
  CHECK(peak(off, 4800, 9600) < 1e-4 * peak(full, 4800, 9600)); // heel down: silent (−80 dB within 0.1 s)
  // a pedal moved while a note sounds glides to its level in about 10 ms, no click
  Instance in(48000);
  Events ev;
  ev.midi(0, 0x90, 60, 100);
  ev.midi(4800, 0xb0, 7, 0);
  auto L = in.run(14400, 64, ev);
  double jump = 0;
  for (int i = 4800; i < 4900; i++) jump = std::max(jump, (double)std::fabs(L[i] - L[i - 1]));
  CHECK(peak(L, 4790, 4800) > 0.01 && peak(L, 9600, 14400) < 1e-4 * peak(L, 4790, 4800)); // −80 dB 0.1 s on (a 10 ms glide)
  CHECK(jump < 0.2);
  Events reset;
  reset.midi(0, 0xb0, 121, 0);         // Reset All Controllers: full again
  reset.midi(10, 0x90, 64, 100);
  CHECK(peak(in.run(4800, 128, reset)) > 0.01);
}
TEST("plugin: a program change n plays preset n + 1 and tells the host; past the presets, nothing") {
  Instance in(48000);
  Events ev;
  ev.midi(0, 0xc0, 0, 0);              // a foot controller's pedal 1: the first preset
  in.run(128, 128, ev);
  CHECK(in.value("Preset") == 1);
  CHECK(std::fabs(in.value("Ring time") - 6) < 1e-12);
  bool told = false;
  for (auto &e : ev.out) told |= e.param_id == in.id("Preset") && e.value == 1;
  CHECK(told);
  Events past;
  past.param(0, in.id("Ring time"), 2);
  past.midi(10, 0xc0, 5, 0);           // there is no sixth preset
  in.run(128, 128, past);
  CHECK(std::fabs(in.value("Ring time") - 2) < 1e-12);
}
TEST("plugin: a fader moves its parameter across the whole range, in log(value) for a log one; a toggle at 64") {
  Instance in(48000);
  auto fader = [&](int cc, int v) { Events ev; ev.midi(0, 0xb0, (uint8_t)cc, (uint8_t)v); in.run(128, 128, ev); };
  fader(107, 0);
  CHECK(std::fabs(in.value("Ring time") - 0.1) < 1e-9);
  fader(107, 127);
  CHECK(std::fabs(in.value("Ring time") - 10) < 1e-9);
  fader(107, 64);
  CHECK(std::fabs(in.value("Ring time") - 0.1 * std::pow(100.0, 64 / 127.0)) < 1e-9); // as shared/midi.js ccValue
  fader(109, 63);
  CHECK(in.value("Full range") == 0);
  fader(109, 64);
  CHECK(in.value("Full range") == 1);
}
TEST("plugin: state saved and loaded into a new instance, by parameter id") {
  std::string saved;
  {
    Instance a(48000);
    Events ev;
    ev.param(0, a.id("Morph"), 0.25);    // then a value moved by hand after it
    ev.param(0, a.id("Ring time"), 3.5);
    ev.param(0, a.id("Volume"), 0.25);
    ev.param(0, a.id("Quality"), 1);
    a.run(128, 128, ev);
    clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
    CHECK(a.state->save(a.p, &os));
  }
  CHECK(saved.rfind("forte smoke 0.0.1\n", 0) == 0);
  Instance b(48000);
  struct Reader { std::string s; size_t at = 0; } r{saved + "unknown 7\n"}; // an id from a later version: ignored
  clap_istream_t is{&r, [](const clap_istream_t *s, void *b, uint64_t n) -> int64_t {
    auto *r = (Reader *)s->ctx; const size_t k = std::min<size_t>(n, std::min<size_t>(3, r->s.size() - r->at)); // a few bytes at a time
    std::memcpy(b, r->s.data() + r->at, k); r->at += k; return (int64_t)k; }};
  CHECK(b.state->load(b.p, &is));
  Events none;
  b.run(128, 128, none);
  CHECK(std::fabs(b.value("Ring time") - 3.5) < 1e-12);
  CHECK(std::fabs(b.value("Volume") - 0.25) < 1e-12);
  CHECK(b.value("Quality") == 1); // the project keeps its Quality
  CHECK(b.value("Morph") == 0.25 && std::fabs(b.value("Ring time") - 3.5) < 1e-12); // Morph as it was, without moving the values saved after it
}
TEST("plugin: values read as the page shows them, and typed values are understood") {
  Instance in(48000);
  char text[64];
  CHECK(in.params->value_to_text(in.p, in.id("Ring time"), 2.5, text, sizeof text) && std::string(text) == "2.50 s");
  double v = 0;
  CHECK(in.params->text_to_value(in.p, in.id("Ring time"), "4 s", &v) && std::fabs(v - 4) < 1e-12);
  CHECK(in.params->value_to_text(in.p, in.id("Preset"), 1, text, sizeof text) && std::string(text) == "Long ring");
}

TEST("plugin: while the window shows the views, its polls bring the engine's sound") {
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  auto call = [&](const char *json) { return bridge->call(in.p, json); };
  CHECK(call("[\"describe\"]").find("\"page\"") == std::string::npos); // the smoke test has no page
  Events none;
  call("[\"note\", 69, 0.8]");
  in.run(1280, 128, none);
  CHECK(call("[\"poll\"]").find("\"s\"") == std::string::npos); // nothing while they don't show
  CHECK(call("[\"views\", 1]").find("\"fs\": 48000") != std::string::npos);
  call("[\"poll\"]");
  in.run(1280, 128, none);
  const std::string polled = call("[\"poll\"]");
  const size_t at = polled.find("\"s\": \"");
  CHECK(at != std::string::npos && polled.find("\"m\": [") != std::string::npos);
  const size_t end = polled.find('"', at + 6);
  CHECK(end - (at + 6) == (1280 * 4 + 2) / 3 * 4); // 1280 float32s, base64
  CHECK(call("[\"views\", 0]").find("\"fs\"") != std::string::npos);
  in.run(1280, 128, none);
  CHECK(call("[\"poll\"]").find("\"s\"") == std::string::npos);
}

TEST("plugin: the editor's calls set parameters, play notes and show what the host changed") {
  Instance in(48000);
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  CHECK(bridge != nullptr);
  auto call = [&](const char *json) { return bridge->call(in.p, json); };
  const std::string d = call("[\"describe\"]");
  CHECK(d.find("\"name\": \"Forte Smoke Test\"") != std::string::npos);
  CHECK(d.find("\"Long ring\"") != std::string::npos && d.find("\"presets\": 8") != std::string::npos);
  CHECK(d.find("\"space\": \"sustain\"") != std::string::npos);
  CHECK(call("[\"poll\"]").find("[1, 0.4, \"-1.9 dB\", ") != std::string::npos); // every value once (and the engine's value)
  CHECK(call("[\"poll\"]").find("\"p\": []") != std::string::npos);            // then only changes

  // a slider half way along: Ring time is a log parameter, 0.1 … 10 s
  CHECK(call("[\"gesture\", 0, 1]") == "null");
  CHECK(call("[\"set\", 0, 0.5]").find("\"text\": \"1.00 s\"") != std::string::npos);
  CHECK(std::fabs(in.value("Ring time") - 1) < 1e-9); // the host reads it at once
  CHECK(call("[\"set\", 1, 0.75]").find("\"v\": 1.5") != std::string::npos); // its value, for the views (they don't hear of it by the poll:)
  CHECK(call("[\"poll\"]").find("\"p\": []") != std::string::npos); // the editor's own changes don't come back
  call("[\"gesture\", 0, 0]");
  Events ev;
  in.run(128, 128, ev);
  CHECK(std::fabs(in.value("Volume") - 1.5) < 1e-12);
  bool told = false;
  for (auto &e : ev.out) told |= e.param_id == in.id("Volume") && std::fabs(e.value - 1.5) < 1e-12;
  CHECK(told); // the host records it

  // a key from the editor sounds, and shows as down; the host's preset comes back to the editor
  call("[\"note\", 69, 0.8]");
  Events preset;
  preset.param(0, in.id("Preset"), 1);
  auto L = in.run(4800, 128, preset);
  CHECK(peak(L) > 0.01);
  const std::string polled = call("[\"poll\"]");
  CHECK(polled.find("\"keys\": [69]") != std::string::npos && polled.find("\"vel\": [0.8") != std::string::npos);
  CHECK(polled.find("[8, 1, \"Long ring\", 1]") != std::string::npos && polled.find("\"6.00 s\"") != std::string::npos);
  call("[\"note\", 69, 0]");
  call("[\"panic\"]");
  Events none;
  L = in.run(4800, 128, none);
  CHECK(call("[\"poll\"]").find("\"keys\": []") != std::string::npos);
  CHECK(call("[\"set\", 99, 1]") == "null" && call("[\"nonsense\"]") == "null" && call("not json") == "error");
}

const double kC4 = 261.6255653005986, kE4 = 329.6275569128699;
const double up(double f, double semitones) { return f * std::pow(2.0, semitones / 12); }

TEST("plugin: MPE on Auto: plain MIDI until the configuration message, then each member channel bends and slides its own note") {
  Instance in(48000);
  CHECK(in.value("MPE") == 0); // Auto
  Events ev;
  ev.midi(0, 0x91, 60, 100); ev.midi(0, 0x92, 64, 100); // C4 on channel 2, E4 on 3
  ev.bend(10, 1, 0.5);                                   // plain MIDI: the whole instrument, +1 semitone
  auto L = in.run(9600, 128, ev);
  CHECK(loudest(L, {up(kC4, 1), up(kC4, 24)}, 4800, 9600) == 0);
  CHECK(loudest(L, {up(kE4, 1), kE4}, 4800, 9600) == 0);

  Events mpe;
  mpe.bend(0, 1, 0); mpe.midi(0, 0xb1, 74, 0); // as a controller sends them before its note
  mpe.mcm(0, 0, 15);                          // the lower zone, 15 members
  mpe.midi(0, 0x81, 60, 0); mpe.midi(0, 0x82, 64, 0);
  mpe.bend(100, 1, 0.25);                     // ignored: no note on channel 2 yet
  mpe.midi(200, 0x91, 60, 100);               // C4 struck at channel 2's bend: +12 semitones
  mpe.midi(200, 0x92, 64, 100);
  mpe.bend(4800, 2, -1.0 / 48);               // E4 down a semitone, C4 left where it is
  L = in.run(14400, 128, mpe);
  CHECK(loudest(L, {kC4, up(kC4, 12)}, 1000, 4800) == 1);
  CHECK(loudest(L, {up(kC4, 12), kC4, up(kC4, 11)}, 9600, 14400) == 0);
  CHECK(loudest(L, {kE4, up(kE4, -1)}, 9600, 14400) == 1);
}

TEST("plugin: MPE On needs no configuration message; Off never decodes one; the choice is saved") {
  for (int mode : {1, 2}) {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("MPE"), mode);
    ev.mcm(0, 15, mode == 2 ? 15 : 0); // On: an upper zone of none leaves the lower zone as it was
    ev.midi(10, 0x93, 60, 100);
    ev.bend(10, 3, 0.25);               // +12 on MPE, +0.5 as plain MIDI
    auto L = in.run(9600, 128, ev);
    CHECK(loudest(L, {up(kC4, 12), up(kC4, 0.5)}, 4800, 9600) == (mode == 1 ? 0 : 1));
    std::string saved;
    clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
    CHECK(in.state->save(in.p, &os));
    CHECK(saved.find("\nmpe " + std::to_string(mode) + "\n") != std::string::npos);
  }
}

TEST("plugin: RPN 0 on a member sets the zone's bend range; a note struck plain after an MPE note on its key starts unbent") {
  Instance in(48000);
  Events ev;
  ev.mcm(0, 0, 7);
  ev.midi(0, 0xb2, 101, 0); ev.midi(0, 0xb2, 100, 0); ev.midi(0, 0xb2, 6, 12); // ±12 semitones
  ev.bend(0, 4, 0.5);
  ev.midi(10, 0x94, 60, 100);
  auto L = in.run(9600, 128, ev);
  CHECK(loudest(L, {up(kC4, 6), up(kC4, 24)}, 4800, 9600) == 0);
  Events plain;
  plain.midi(0, 0x84, 60, 0);
  plain.midi(4800, 0x90, 60, 100); // on the master: a plain note
  L = in.run(14400, 128, plain);
  CHECK(loudest(L, {kC4, up(kC4, 6)}, 9600, 14400) == 0);
}

TEST("plugin: a note repeated quickly on an MPE controller keeps its press: a channel moves its note only until the note-off, and a newer note on the key takes it from an older one still held") {
  // C4 pressed on channel 2 (the smoke engine doubles a pressed note), let go, struck again on channel 3
  // and pressed; then channel 2's last messages (its pressure falling, a bend), which must reach no
  // note. Notes as MIDI and as CLAP's note events (the AU and VST3 wrappers'); and a second finger
  // landing on the key before the first lets go.
  for (int clapNotes = 0; clapNotes < 2; clapNotes++) for (int overlap = 0; overlap < 2; overlap++) for (int late = 0; late < 2; late++) {
    Instance in(48000);
    Events ev;
    ev.mcm(0, 0, 15);
    auto note = [&](uint32_t t, bool on, int ch, int key) {
      if (clapNotes) ev.note(t, on, ch, key, 0.8); else ev.midi(t, (on ? 0x90 : 0x80) | ch, key, on ? 100 : 0);
    };
    note(10, true, 1, 60); ev.midi(100, 0xd1, 127, 0);
    if (!overlap) note(4800, false, 1, 60);
    note(4900, true, 2, 60); ev.midi(5000, 0xd2, 127, 0);
    if (late) { ev.midi(5100, 0xd1, 0, 0); ev.bend(5200, 1, -1); }
    if (overlap) note(5300, false, 1, 60);
    auto L = in.run(24000, 128, ev);
    const double held = tone(L, kC4, 48000, 14400, 24000);
    static double want[2][2];
    if (!late) want[clapNotes][overlap] = held;
    else CHECK(std::fabs(held / want[clapNotes][overlap] - 1) < 0.01);
    CHECK(loudest(L, {kC4, up(kC4, -48)}, 14400, 24000) == 0);
  }
}

TEST("plugin: CLAP's note expressions bend and slide one note; the AU wrapper's channel-wide bend and pressure are the channel's MIDI") {
  Instance in(48000);
  Events ev;
  ev.note(0, true, 0, 60, 0.8); ev.note(0, true, 0, 64, 0.8);
  ev.expression(10, CLAP_NOTE_EXPRESSION_TUNING, 0, 64, -2); // E4 down a tone (Bitwig, VST3's tuning)
  ev.expression(10, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 60, 0); // C4's own ring time: the wheel at rest, the default
  auto L = in.run(9600, 128, ev);
  CHECK(loudest(L, {kE4, up(kE4, -2)}, 4800, 9600) == 1);
  CHECK(loudest(L, {kC4, up(kC4, -2)}, 4800, 9600) == 0);
  Events au;
  au.expression(0, CLAP_NOTE_EXPRESSION_TUNING, 0, -1, 1); // the wheel half up, as the AU wrapper sends it: +1 semitone, every note
  L = in.run(9600, 128, au);
  CHECK(loudest(L, {kC4, up(kC4, 1)}, 4800, 9600) == 1);
  CHECK(loudest(L, {up(kE4, -2), up(kE4, -1)}, 4800, 9600) == 1);
  // a slide shortens one note's ring: from where it began (0) fully up, the wheel's top (10 s) from the default 1 s
  Events slide;
  slide.note(0, true, 0, 72, 0.8);
  slide.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 0);
  slide.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 1);
  slide.note(0, true, 0, 76, 0.8);
  L = in.run(48000, 128, slide);
  const double c5 = tone(L, up(kC4, 13), 48000, 36000, 48000), e5 = tone(L, up(kE4, 13), 48000, 36000, 48000);
  CHECK(c5 > 5 * e5);
}

TEST("plugin: a slide down a one-way control (the smoke instrument's ring time: slideMin is slideMax) moves it as up does, or with One-way slide on Up only, nothing; the choice is saved") {
  for (int upOnly : {0, 1}) {
    Instance in(48000);
    CHECK(in.value("One-way slide") == 0); // Both ways
    Events ev;
    if (upOnly) ev.param(0, in.id("One-way slide"), 1);
    ev.note(0, true, 0, 72, 0.8);
    ev.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 1); // it lands at the key's top end
    ev.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 0); // and slides down to its bottom
    ev.note(0, true, 0, 76, 0.8);
    auto L = in.run(48000, 128, ev);
    const double c5 = tone(L, up(kC4, 13), 48000, 36000, 48000), e5 = tone(L, up(kE4, 13), 48000, 36000, 48000);
    if (upOnly) CHECK(c5 < 2 * e5 && e5 < 2 * c5); // its own ring time is the knob's, as its neighbour's
    else CHECK(c5 > 5 * e5);                       // the wheel's top, 10 s, as a slide up
    std::string saved;
    clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
    CHECK(in.state->save(in.p, &os));
    CHECK(saved.find("\noneWaySlide " + std::to_string(upOnly) + "\n") != std::string::npos);
  }
}

TEST("plugin: the Expression switches: off, Strike plays every note as hard as the window's keys, Glide and Slide hold back a note's own bend and slide, Press its pressure, Lift its release velocity") {
  // Strike: two notes, struck softly and hard; off, both as the window's keys (0.75)
  auto struck = [](bool on) {
    Instance in(48000);
    Events ev;
    if (!on) ev.param(0, in.id("Strike"), 0);
    ev.note(0, true, 0, 60, 0.2); ev.note(0, true, 0, 72, 1);
    auto L = in.run(4800, 128, ev);
    return std::array{tone(L, kC4, 48000, 0, 2400), tone(L, 2 * kC4, 48000, 0, 2400)};
  };
  auto a = struck(true), b = struck(false);
  CHECK_NEAR(a[0] / a[1], 0.2, 0.02);
  CHECK_NEAR(b[0] / b[1], 1, 0.02);
  CHECK_NEAR(b[1] / a[1], 0.75, 0.02);
  // Glide: a note's own bend; turned off while bent, the note goes back to its key
  {
    Instance in(48000);
    Events ev;
    ev.note(0, true, 0, 64, 0.8);
    ev.expression(10, CLAP_NOTE_EXPRESSION_TUNING, 0, 64, -2);
    auto L = in.run(4800, 128, ev);
    CHECK(loudest(L, {kE4, up(kE4, -2)}, 2400, 4800) == 1);
    Events off;
    off.param(0, in.id("Glide"), 0);
    off.expression(10, CLAP_NOTE_EXPRESSION_TUNING, 0, 64, -1); // held back
    L = in.run(4800, 128, off);
    CHECK(loudest(L, {kE4, up(kE4, -2), up(kE4, -1)}, 2400, 4800) == 0);
  }
  // Slide: a note's own ring time, from where it began fully up (10 s), or the default (1 s) with Slide off
  auto ring = [](bool on) {
    Instance in(48000);
    Events ev;
    if (!on) ev.param(0, in.id("Slide"), 0);
    ev.note(0, true, 0, 72, 0.8);
    ev.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 0);
    ev.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 72, 1);
    auto L = in.run(48000, 128, ev);
    return tone(L, 2 * kC4, 48000, 36000, 48000) / tone(L, 2 * kC4, 48000, 0, 4800);
  };
  CHECK(ring(true) > 0.3);
  CHECK(ring(false) < 0.01);
  // Press: pressure doubles the smoke test's note; off, ignored, and a note pressed as it turns off lets go
  {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Ring time"), 10);
    ev.note(128, true, 0, 60, 0.8); // after the block that takes the ring time
    ev.midi(2400, 0xa0, 60, 127);
    auto L = in.run(4800, 128, ev);
    const auto rung = [](double samples) { return std::exp(-6.9 / 10 * samples / 48000); }; // a 10 s ring, between two windows' middles
    CHECK_NEAR(tone(L, kC4, 48000, 2400 + 256, 4800) / tone(L, kC4, 48000, 256, 2400), 2 * rung(2400), 0.03);
    Events off;
    off.param(0, in.id("Press"), 0);
    off.midi(10, 0xd0, 127, 0); // held back
    const double before = tone(L, kC4, 48000, 4800 - 1200, 4800);
    L = in.run(4800, 128, off);
    CHECK_NEAR(tone(L, kC4, 48000, 256, 1456) / before, 0.5 * rung(1456), 0.02);
  }
  // Lift: a fast release damps the smoke test's note at once (50 ms), a slow one lets it ring (0.4 s);
  // off, both at its own speed (0.1 s)
  auto lift = [](bool on, double vel) {
    Instance in(48000);
    Events ev;
    if (!on) ev.param(0, in.id("Lift"), 0);
    ev.note(0, true, 0, 60, 0.8);
    ev.note(2400, false, 0, 60, vel);
    auto L = in.run(9600, 128, ev);
    return tone(L, kC4, 48000, 2400 + 2400, 2400 + 3600) / tone(L, kC4, 48000, 0, 2400);
  };
  CHECK(lift(true, 0) > 5 * lift(true, 1));
  CHECK_NEAR(lift(false, 0) / lift(false, 1), 1, 0.01);
  Instance in(48000);
  for (const char *name : {"Strike", "Glide", "Slide", "Press", "Lift"}) CHECK(in.value(name) == 1); // all on by default
}

// ---- what the faders and MPE move, as the player chose it (moves.h, shared/moves.js) ------------------
// the slots and what they can move here: 0 fader 1, 5 strike, 6 glide, 7 slide, 8 press, 9 lift; the smoke
// instrument's Ring time (0: 0.1 … 10 s, log) and Volume (1: 0 … 2, 0.8 at first)
void choose(Instance &in, int slot, int what, double to = 0) {
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  bridge->call(in.p, ("[\"move\", " + std::to_string(slot) + ", " + std::to_string(what) + ", " + std::to_string(to) + "]").c_str());
}
std::string stateOf(Instance &in) {
  std::string saved;
  clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
  CHECK(in.state->save(in.p, &os));
  return saved;
}
bool loadInto(Instance &in, const std::string &state) {
  struct Reader { std::string s; size_t at = 0; } r{state};
  clap_istream_t is{&r, [](const clap_istream_t *s, void *b, uint64_t n) -> int64_t {
    auto *r = (Reader *)s->ctx; const size_t k = std::min<size_t>(n, r->s.size() - r->at);
    std::memcpy(b, r->s.data() + r->at, k); r->at += k; return (int64_t)k; }};
  return in.state->load(in.p, &is);
}

TEST("plugin: a fader moves the parameter chosen for it, or nothing, or the instrument's own again") {
  Instance in(48000);
  auto fader = [&](int v) { Events ev; ev.midi(0, 0xb0, 107, (uint8_t)v); in.run(128, 128, ev); return ev.out.size(); };
  choose(in, 0, 1); // fader 1: the volume
  CHECK(fader(127) > 0 && in.value("Volume") == 2 && in.value("Ring time") == 1); // and the host is told
  choose(in, 0, 2); // Full range, a switch: on from halfway
  fader(64); CHECK(in.value("Full range") == 1);
  fader(63); CHECK(in.value("Full range") == 0);
  choose(in, 0, -2); // nothing
  CHECK(fader(0) == 0 && in.value("Volume") == 2 && in.value("Ring time") == 1);
  choose(in, 0, -1); // its own
  fader(127); CHECK(std::fabs(in.value("Ring time") - 10) < 1e-9);
}

TEST("plugin: a dimension moves the slider chosen for it, for every note, as far as its end, in place of its own Glide, Slide or Press; the slider stays put") {
  // Press on the volume, to 2: a full press plays 2 / 0.8 as loud (the smoke test's own press would double the note besides), half of one 1.4 / 0.8
  for (double press : {1.0, 0.5}) {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Ring time"), 10);
    in.run(128, 128, ev);
    choose(in, 8, 1, 2);
    Events play;
    play.note(0, true, 0, 60, 0.03); play.note(0, true, 0, 72, 0.03);
    play.expression(9600, CLAP_NOTE_EXPRESSION_PRESSURE, 0, 60, press);
    auto L = in.run(24000, 128, play); // (the chain's volume follows in some 20 ms)
    const auto rung = [](double samples) { return std::exp(-6.9 / 10 * samples / 48000); };
    for (double f : {kC4, 2 * kC4}) CHECK_NEAR(tone(L, f, 48000, 19200, 24000) / tone(L, f, 48000, 4800, 9600), (0.8 + 1.2 * press) / 0.8 * rung(14400), 0.02);
    CHECK(in.value("Volume") == 0.8);
  }
  // Glide on the volume, to 2: three semitones down is half as far the other way, to 0.2; the pitch stays,
  // and with the finger gone the volume too, until the next note starts plain
  {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Ring time"), 10);
    in.run(128, 128, ev);
    choose(in, 6, 1, 2);
    Events play;
    play.note(0, true, 0, 60, 0.03);
    play.expression(9600, CLAP_NOTE_EXPRESSION_TUNING, 0, 60, -3);
    play.midi(24000, 0xb0, 64, 127); play.note(24000, false, 0, 60, 0); // held by the pedal
    play.note(33600, true, 0, 72, 0.03);
    auto L = in.run(48000, 128, play);
    const auto rung = [](double samples) { return std::exp(-6.9 / 10 * samples / 48000); };
    CHECK(loudest(L, {kC4, up(kC4, -3)}, 19200, 24000) == 0);
    const double plain = tone(L, kC4, 48000, 4800, 9600);
    CHECK_NEAR(tone(L, kC4, 48000, 19200, 24000) / plain, 0.25 * rung(14400), 0.01);
    CHECK_NEAR(tone(L, kC4, 48000, 28800, 33600) / plain, 0.25 * rung(24000), 0.01);
    CHECK_NEAR(tone(L, kC4, 48000, 43200, 48000) / plain, rung(38400), 0.05);
  }
  // Slide where the slider has no room below (the volume at 0): down is the way up, or with One-way slide on
  // Up only, none
  for (int upOnly : {0, 1}) {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Volume"), 0);
    if (upOnly) ev.param(0, in.id("One-way slide"), 1);
    in.run(128, 128, ev);
    choose(in, 7, 1, 2);
    Events play;
    play.note(0, true, 0, 60, 0.3);
    play.expression(0, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 60, 1); // it lands at the key's top end
    play.expression(2400, CLAP_NOTE_EXPRESSION_BRIGHTNESS, 0, 60, 0); // and slides down to its bottom
    auto L = in.run(9600, 128, play);
    CHECK(peak(L, 0, 2400) < 1e-6);
    CHECK(upOnly ? peak(L) < 1e-6 : tone(L, kC4, 48000, 7200, 9600) > 0.03);
    auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
    CHECK(std::string(bridge->call(in.p, "[\"poll\"]")).find("\"touch\": {\"f\": [[0.0, -1, 0.0") != std::string::npos); // the window marks where the finger is
  }
  // an MPE key struck again before its note-off: its finger is still down, pressing as it was
  {
    Instance in(48000);
    Events ev;
    ev.param(0, in.id("Ring time"), 10); ev.mcm(0, 0, 15);
    in.run(128, 128, ev);
    choose(in, 8, 1, 2);
    Events play;
    play.midi(0, 0x91, 60, 40); play.midi(2400, 0xd1, 127, 0);
    play.midi(9600, 0x91, 60, 40);
    auto L = in.run(24000, 128, play);
    CHECK(tone(L, kC4, 48000, 19200, 24000) > 1.8 * tone(L, kC4, 48000, 0, 2400)); // (2 / 0.8 as loud, less the ring's decay)
  }
  // a finger on a key past those that play, sliding: gone with its note-off
  {
    Instance in(48000);
    auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
    auto fingers = [&] { return std::string(bridge->call(in.p, "[\"poll\"]")).find("\"touch\": {\"f\": [[") != std::string::npos; };
    Events ev, up;
    ev.mcm(0, 0, 15); ev.midi(10, 0x91, 100, 100); ev.midi(20, 0xb1, 74, 64); ev.midi(30, 0xb1, 74, 100);
    in.run(128, 128, ev);
    CHECK(fingers());
    up.midi(0, 0x81, 100, 0);
    in.run(128, 128, up);
    CHECK(!fingers());
  }
}

TEST("plugin: what a strike moves is there as the note starts: the same sound as with the slider set there") {
  auto play = [](bool chosen, double vel) {
    Instance in(48000);
    Events ev;
    if (!chosen) ev.param(0, in.id("Ring time"), std::pow(10, vel)); // from 1 s toward 10 s, along a log slider
    in.run(128, 128, ev);
    if (chosen) choose(in, 5, 0, 10);
    Events note;
    note.note(37, true, 0, 60, vel);
    return in.run(9600, 128, note);
  };
  for (double vel : {0.25, 1.0}) {
    const auto a = play(true, vel), b = play(false, vel);
    double d = 0;
    for (size_t i = 0; i < a.size(); i++) d = std::max(d, (double)std::fabs(a[i] - b[i]));
    CHECK(peak(b) > 0.02 && d < 1e-6);
  }
}

TEST("plugin: what the faders and MPE move is saved with the song, only where the player chose, and the window is told") {
  Instance a(48000);
  CHECK(stateOf(a).find("move.") == std::string::npos);
  choose(a, 0, 1); choose(a, 1, -2); choose(a, 7, 0, 0.5);
  choose(a, 8, 2, 1);  // a switch: no dimension moves one
  choose(a, 9, 99, 1); // no such parameter
  const std::string saved = stateOf(a);
  CHECK(saved.find("\nmove.fader1 volume\nmove.fader2 -\nmove.slide decay 0.5\n") != std::string::npos);
  CHECK(saved.find("move.press") == std::string::npos && saved.find("move.lift") == std::string::npos);
  Instance b(48000);
  choose(b, 8, 1, 2); // gone with the state's
  CHECK(loadInto(b, saved + "move.lift gone 3\nmove.nothing volume 1\n"));
  CHECK(stateOf(b) == saved);
  auto bridge = (const forte::EditorBridge *)b.p->get_extension(b.p, forte::kEditorBridge);
  CHECK(std::string(bridge->call(b.p, "[\"poll\"]")).find("\"moves\": [[1, 0.0], [-2, 0.0], [-1, 0.0], [-1, 0.0], [-1, 0.0], [-1, 0.0], [-1, 0.0], [0, 0.5], [-1, ") != std::string::npos);
  CHECK(std::string(bridge->call(b.p, "[\"poll\"]")).find("\"moves\"") == std::string::npos); // once
  CHECK(loadInto(b, stateOf(b).substr(0, saved.find("move."))) && stateOf(b).find("move.") == std::string::npos);
}

TEST("plugin: Octave and Transpose move the MIDI keys, not the window's; a note held while they change ends where it began; saved") {
  Instance in(48000);
  char text[64];
  CHECK(in.value("Transpose") == 12 && in.value("Octave") == 4); // the indices of 0
  CHECK(in.params->value_to_text(in.p, in.id("Transpose"), 14, text, sizeof text) && std::string(text) == "+2");
  CHECK(in.params->value_to_text(in.p, in.id("Octave"), 0, text, sizeof text) && std::string(text) == "\xe2\x88\x92" "4");
  double v = -1;
  CHECK(in.params->text_to_value(in.p, in.id("Transpose"), "+2", &v) && v == 14);
  clap_param_info_t info;
  for (uint32_t i = 0; i < in.params->count(in.p); i++) if (in.params->get_info(in.p, i, &info) && info.id == in.id("Octave")) break;
  CHECK(!(info.flags & CLAP_PARAM_IS_AUTOMATABLE) && std::string(info.module) == "MIDI");

  Events ev;
  ev.param(0, in.id("Transpose"), 14);   // +2
  ev.midi(10, 0x90, 60, 100);            // C4 plays D4
  ev.param(4800, in.id("Transpose"), 12); // back to 0 while it is held
  ev.midi(9600, 0x80, 60, 0);            // and its note-off ends D4
  auto L = in.run(48000, 128, ev);
  CHECK(loudest(L, {kC4, up(kC4, 2)}, 2400, 4800) == 1);
  CHECK(loudest(L, {kC4, up(kC4, 2)}, 6000, 9600) == 1);
  CHECK(peak(L, 40000, 48000) < 1e-4);

  Events both;
  both.param(0, in.id("Octave"), 3);     // −1
  both.param(0, in.id("Transpose"), 16); // +4
  both.note(10, true, 0, 60, 0.8);       // a CLAP note: C4 plays G♯3
  both.note(4800, false, 0, 60, 0);
  L = in.run(9600, 128, both);
  CHECK(loudest(L, {kC4, up(kC4, -8)}, 2400, 4800) == 1);

  // the window's keys play what they show
  auto bridge = (const forte::EditorBridge *)in.p->get_extension(in.p, forte::kEditorBridge);
  bridge->call(in.p, "[\"panic\"]");
  bridge->call(in.p, "[\"note\", 60, 0.8]");
  Events none;
  L = in.run(9600, 128, none);
  CHECK(loudest(L, {kC4, up(kC4, -8)}, 4800, 9600) == 0);
  bridge->call(in.p, "[\"note\", 60, 0]");

  // an MPE member's bend follows its moved note
  Events mpe;
  mpe.param(0, in.id("Octave"), 4); mpe.param(0, in.id("Transpose"), 14); // +2
  mpe.mcm(0, 0, 15);
  mpe.midi(0, 0x90, 127, 100);           // past G9: nowhere to play, and its note-off is dropped too
  mpe.midi(10, 0x80, 127, 0);
  mpe.midi(100, 0x91, 60, 100);          // C4 on channel 2 plays D4
  mpe.bend(200, 1, -1.0 / 48);           // down a semitone: C♯4
  L = in.run(9600, 128, mpe);
  CHECK(loudest(L, {up(kC4, 2), up(kC4, 1)}, 4800, 9600) == 1);

  std::string saved;
  clap_ostream_t os{&saved, [](const clap_ostream_t *s, const void *b, uint64_t n) -> int64_t { ((std::string *)s->ctx)->append((const char *)b, n); return (int64_t)n; }};
  CHECK(in.state->save(in.p, &os));
  CHECK(saved.find("\nmidiTranspose 14\n") != std::string::npos && saved.find("\nmidiOctave 4\n") != std::string::npos);
  Instance again(48000);
  struct Reader { std::string s; size_t at = 0; } r{saved};
  clap_istream_t is{&r, [](const clap_istream_t *s, void *b, uint64_t n) -> int64_t {
    auto *r = (Reader *)s->ctx; const size_t k = std::min<size_t>(n, r->s.size() - r->at);
    std::memcpy(b, r->s.data() + r->at, k); r->at += k; return (int64_t)k; }};
  CHECK(again.state->load(again.p, &is));
  CHECK(again.value("Transpose") == 14 && again.value("Octave") == 4);
}

int main() { return check::run(); }
