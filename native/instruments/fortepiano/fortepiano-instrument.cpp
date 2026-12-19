// fortepiano-instrument.cpp — the fortepiano as the plugins and the WebAssembly build see it: its
// generated description (fortepiano-params.h) with its engine.

#include "fortepiano-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::fortepiano::info([](double fs) -> forte::Engine * { return new forte::fortepiano::FortepianoEngine(fs); });
  return info;
}
