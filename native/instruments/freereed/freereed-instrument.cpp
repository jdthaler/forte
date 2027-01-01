// freereed-instrument.cpp — the free-reed organ as the plugins and the WebAssembly build see it:
// its generated description (freereed-params.h) with its engine.

#include "freereed-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::freereed::info([](double fs) -> forte::Engine * { return new forte::freereed::HarmoniumEngine(fs); });
  return info;
}
