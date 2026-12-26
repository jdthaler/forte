# 2d CFTs: its engine in C++, its plugins and its WebAssembly. Its model (the catalog, the ring in equilibrium,
# the probes) is the 2D CFT model PhuzzBox's Conformal Ring plays too, cft_model (jdthaler/2dcft,
# native/cmake/dependencies.cmake); the massive free fermions (2dcft-massive), the open strip (2dcft-strip), the gauged circle (2dcft-gauge), the generic theory of any c (2dcft-generic), the probe Λ (2dcft-lambda), the keys of the Primaries mode (2dcft-keys), what they fuse into (2dcft-fusion), the canon's maps of time (2dcft-canon), the torus turned (2dcft-mirror) and the tree of the settings (2dcft-tree) are the instrument's own.
include(2dcft-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_2dcft STATIC 2dcft-massive.cpp 2dcft-strip.cpp 2dcft-gauge.cpp 2dcft-generic.cpp 2dcft-lambda.cpp 2dcft-fields.cpp 2dcft-keys.cpp 2dcft-fusion.cpp 2dcft-tree.cpp 2dcft-engine.cpp 2dcft-instrument.cpp)
target_include_directories(forte_2dcft PUBLIC .)
target_link_libraries(forte_2dcft PUBLIC forte_core cft_model)

if (FORTE_PLUGINS)
  forte_add_plugin(2dcft NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_2dcft VIEWS ${CMAKE_CURRENT_SOURCE_DIR}/2dcft-views.cpp)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(2dcft INSTRUMENT forte_2dcft SOURCES 2dcft-web.cpp OUT ${FORTE_ROOT}/2dcft/wasm/2dcft.wasm)
endif()
