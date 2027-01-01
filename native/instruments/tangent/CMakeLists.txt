# The Tangent Clavier (tangent/): its engine and model in C++, its plugins and its WebAssembly.
include(tangent-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_tangent STATIC tangent-model.cpp tangent-engine.cpp tangent-instrument.cpp)
target_include_directories(forte_tangent PUBLIC .)
target_link_libraries(forte_tangent PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(tangent NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_tangent)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(tangent INSTRUMENT forte_tangent SOURCES tangent-web.cpp OUT ${FORTE_ROOT}/tangent/wasm/tangent.wasm)
endif()
