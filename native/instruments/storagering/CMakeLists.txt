# Storage Ring: its engine and model in C++, its plugins and its WebAssembly.
include(storagering-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_storagering STATIC storagering-model.cpp storagering-engine.cpp storagering-instrument.cpp)
target_include_directories(forte_storagering PUBLIC .)
target_link_libraries(forte_storagering PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(storagering NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_storagering)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(storagering INSTRUMENT forte_storagering SOURCES storagering-web.cpp OUT ${FORTE_ROOT}/storagering/wasm/storagering.wasm)
endif()
