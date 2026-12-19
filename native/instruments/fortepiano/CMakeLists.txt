# The Fortepiano (fortepiano/): its engine and model in C++, its plugins and its WebAssembly.
include(fortepiano-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_fortepiano STATIC fortepiano-model.cpp fortepiano-engine.cpp fortepiano-instrument.cpp)
target_include_directories(forte_fortepiano PUBLIC .)
target_link_libraries(forte_fortepiano PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(fortepiano NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_fortepiano)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(fortepiano INSTRUMENT forte_fortepiano SOURCES fortepiano-web.cpp OUT ${FORTE_ROOT}/fortepiano/wasm/fortepiano.wasm)
endif()
