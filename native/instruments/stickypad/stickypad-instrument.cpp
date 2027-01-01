// stickypad-instrument.cpp — the Sticky-Pad Piano as the plugins and the WebAssembly build see it: its
// generated description (stickypad-params.h) with its engine.

#include "stickypad-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::stickypad::info([](double fs) -> forte::Engine * { return new forte::stickypad::PianetEngine(fs); });
  return info;
}
