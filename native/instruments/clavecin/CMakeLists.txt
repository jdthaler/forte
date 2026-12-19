# The Clavecin électrique (clavecin/): its engine and model in C++, its plugins and its WebAssembly.
# Its bells' modes are the Carillon's FEM's, solved once for a hemispherical timbre (timbre-table.h,
# from tools/clavecin-timbre.mjs).
include(clavecin-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_clavecin STATIC clavecin-model.cpp clavecin-engine.cpp clavecin-instrument.cpp)
target_include_directories(forte_clavecin PUBLIC .)
target_link_libraries(forte_clavecin PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(clavecin NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_clavecin)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(clavecin INSTRUMENT forte_clavecin SOURCES clavecin-web.cpp OUT ${FORTE_ROOT}/clavecin/wasm/clavecin.wasm)
endif()
