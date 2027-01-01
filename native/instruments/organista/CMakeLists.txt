# The Viola Organista (organista/): its engine and model in C++, its plugins and its WebAssembly.
include(organista-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_organista STATIC organista-model.cpp organista-string.cpp organista-engine.cpp organista-instrument.cpp)
target_include_directories(forte_organista PUBLIC .)
target_link_libraries(forte_organista PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(organista NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_organista)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(organista INSTRUMENT forte_organista SOURCES organista-web.cpp OUT ${FORTE_ROOT}/organista/wasm/organista.wasm)
endif()
