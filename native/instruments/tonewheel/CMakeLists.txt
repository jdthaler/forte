# The Tonewheel Organ (tonewheel/): its engine and model in C++, its plugins and its WebAssembly.
include(tonewheel-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

# with V8's fdlibm (forte/fdlibm.h, tanh and hypot too), so it plays the same samples everywhere
add_library(forte_tonewheel STATIC tonewheel-model.cpp tonewheel-engine.cpp tonewheel-instrument.cpp)
target_include_directories(forte_tonewheel PUBLIC .)
target_link_libraries(forte_tonewheel PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(tonewheel NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_tonewheel)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(tonewheel INSTRUMENT forte_tonewheel SOURCES tonewheel-web.cpp OUT ${FORTE_ROOT}/tonewheel/wasm/tonewheel.wasm)
endif()
