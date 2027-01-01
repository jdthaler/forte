// cyclotron-instrument.cpp — the Vortex Cyclotron as the plugins and the WebAssembly build see it: its
// generated description (cyclotron-params.h) with its engine.

#include "cyclotron-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::cyclotron::info([](double fs) -> forte::Engine * { return new forte::cyclotron::CyclotronEngine(fs); });
  return info;
}
