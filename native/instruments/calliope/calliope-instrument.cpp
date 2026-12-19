// calliope-instrument.cpp — the steam calliope as the plugins and the WebAssembly build see it:
// its generated description (calliope-params.h) with its engine.

#include "calliope-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::calliope::info([](double fs) -> forte::Engine * { return new forte::calliope::CalliopeEngine(fs); });
  return info;
}
