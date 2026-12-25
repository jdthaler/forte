// 2dcft-views.cpp — what the plugin's window asks of the engine beyond its messages (plugin/site.h):
// which keys play, as the Primaries keyboard ends at the theory's last primary (2dcft-keys.h). The
// plugins' only, not the WebAssembly's.

#include "2dcft-engine.h"
#include "site.h"

namespace {
bool plays(const forte::Engine &e, int key) { return static_cast<const forte::cft::CftEngine &>(e).plays(key); }
} // namespace

extern const forte::Views forte_views;
const forte::Views forte_views{nullptr, nullptr, plays};
