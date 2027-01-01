// timpani-instrument.cpp — the Timpani and Tabla as the plugins and the WebAssembly build see it: its
// generated description (timpani-params.h) with its engine.

#include "timpani-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::timpani::info([](double fs) -> forte::Engine * { return new forte::timpani::DrumEngine(fs); });
  return info;
}
