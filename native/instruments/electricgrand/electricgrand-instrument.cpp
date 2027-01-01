// electricgrand-instrument.cpp — the electric grand as the plugins and the WebAssembly build see it: its
// generated description (electricgrand-params.h) with its engine.

#include "electricgrand-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::electricgrand::info([](double fs) -> forte::Engine * { return new forte::electricgrand::GrandEngine(fs); });
  return info;
}
