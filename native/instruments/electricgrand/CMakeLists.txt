# The Electric Grand (electricgrand/): its engine and model in C++, its plugins and its WebAssembly.
include(electricgrand-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_electricgrand STATIC electricgrand-model.cpp electricgrand-engine.cpp electricgrand-instrument.cpp)
target_include_directories(forte_electricgrand PUBLIC .)
target_link_libraries(forte_electricgrand PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(electricgrand NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_electricgrand)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(electricgrand INSTRUMENT forte_electricgrand SOURCES electricgrand-web.cpp OUT ${FORTE_ROOT}/electricgrand/wasm/electricgrand.wasm)
endif()
