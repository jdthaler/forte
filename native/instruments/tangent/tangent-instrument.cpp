// tangent-instrument.cpp — the tangent clavier as the plugins and the WebAssembly build see it: its
// generated description (tangent-params.h) with its engine.

#include "tangent-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::tangent::info([](double fs) -> forte::Engine * { return new forte::tangent::ClavierEngine(fs); });
  return info;
}
