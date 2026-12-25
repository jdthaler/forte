// settle.h — what an engine keeps between blocks, brought to rest once it is inaudible.
#pragma once

#include <cmath>
#include <cstddef>

namespace forte {

// What rings on in silence decays into subnormal numbers (under 2·10⁻³⁰⁸), which cost an Intel or AMD
// processor up to a hundred times a normal one. A plugin tells the processor to take them as zero
// (denormals.h); WebAssembly cannot. So an engine settles every state that outlives its notes, once a
// block: what is under 10⁻³⁰, 600 dB below full scale, becomes 0 (native/tests/idle-tests.cpp).
constexpr double SETTLED = 1e-30;
inline double settled(double x) { return std::fabs(x) < SETTLED ? 0 : x; }
template <class... X> void settle(X &...x) { ((x = settled(x)), ...); }
inline void settleAll(double *x, size_t n) { for (size_t i = 0; i < n; i++) x[i] = settled(x[i]); }

} // namespace forte
