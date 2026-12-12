// cft-instrument.cpp — the c = 1 Keyboard as the plugins and the WebAssembly build see it: its
// generated description (cft-params.h) with its engine.

#include "cft-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::cft::info([](double fs) -> forte::Engine * { return new forte::cft::CftEngine(fs); });
  return info;
}
