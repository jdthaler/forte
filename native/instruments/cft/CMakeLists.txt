# 2d CFTs: its engine and model in C++, its plugins and its WebAssembly.
include(cft-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_cft STATIC cft-model.cpp cft-minimal.cpp cft-engine.cpp cft-instrument.cpp)
target_include_directories(forte_cft PUBLIC .)
target_link_libraries(forte_cft PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(cft NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_cft)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(cft INSTRUMENT forte_cft SOURCES cft-web.cpp OUT ${FORTE_ROOT}/cft/wasm/cft.wasm)
endif()
