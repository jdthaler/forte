// clavecin-instrument.cpp — the Clavecin électrique as the plugins and the WebAssembly build see it:
// its generated description (clavecin-params.h) with its engine.

#include "clavecin-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::clavecin::info([](double fs) -> forte::Engine * { return new forte::clavecin::ClavecinEngine(fs); });
  return info;
}
