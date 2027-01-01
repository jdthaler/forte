# Timpani and Tabla: its engine and model in C++, its plugins and its WebAssembly.
include(timpani-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_timpani STATIC timpani-model.cpp timpani-engine.cpp timpani-instrument.cpp)
target_include_directories(forte_timpani PUBLIC .)
target_link_libraries(forte_timpani PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(timpani NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_timpani)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(timpani INSTRUMENT forte_timpani SOURCES timpani-web.cpp OUT ${FORTE_ROOT}/timpani/wasm/timpani.wasm)
endif()
