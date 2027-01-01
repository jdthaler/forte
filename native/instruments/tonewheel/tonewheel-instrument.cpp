// tonewheel-instrument.cpp — the tonewheel organ as the plugins and the WebAssembly build see it: its
// generated description (tonewheel-params.h) with its engine.

#include "tonewheel-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::tonewheel::info([](double fs) -> forte::Engine * { return new forte::tonewheel::OrganEngine(fs); });
  return info;
}
