# Vortex Cyclotron: its engine and model in C++, its plugins and its WebAssembly.
include(cyclotron-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_cyclotron STATIC cyclotron-model.cpp cyclotron-engine.cpp cyclotron-instrument.cpp)
target_include_directories(forte_cyclotron PUBLIC .)
target_link_libraries(forte_cyclotron PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(cyclotron NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_cyclotron)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(cyclotron INSTRUMENT forte_cyclotron SOURCES cyclotron-web.cpp OUT ${FORTE_ROOT}/cyclotron/wasm/cyclotron.wasm)
endif()
