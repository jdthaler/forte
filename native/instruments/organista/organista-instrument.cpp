// organista-instrument.cpp — the viola organista as the plugins and the WebAssembly build see it: its
// generated description (organista-params.h) with its engine.

#include "organista-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::organista::info([](double fs) -> forte::Engine * { return new forte::organista::OrganistaEngine(fs); });
  return info;
}
