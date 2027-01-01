// storagering-instrument.cpp — the Storage Ring as the plugins and the WebAssembly build see it: its
// generated description (storagering-params.h) with its engine.

#include "storagering-engine.h"

const forte::InstrumentInfo &forte_instrument() {
  static const forte::InstrumentInfo info = forte::storagering::info([](double fs) -> forte::Engine * { return new forte::storagering::StorageRingEngine(fs); });
  return info;
}
