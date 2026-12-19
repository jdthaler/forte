# 2d CFTs: its engine and model in C++, its plugins and its WebAssembly.
include(2dcft-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_2dcft STATIC 2dcft-model.cpp 2dcft-minimal.cpp 2dcft-rational.cpp 2dcft-massive.cpp 2dcft-engine.cpp 2dcft-instrument.cpp)
target_include_directories(forte_2dcft PUBLIC .)
target_link_libraries(forte_2dcft PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(2dcft NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_2dcft)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(2dcft INSTRUMENT forte_2dcft SOURCES 2dcft-web.cpp OUT ${FORTE_ROOT}/2dcft/wasm/2dcft.wasm)
endif()
