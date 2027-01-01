# The Free-Reed Organ (freereed/): its engine and model in C++, its plugins and its WebAssembly.
include(freereed-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_freereed STATIC freereed-model.cpp freereed-engine.cpp freereed-instrument.cpp)
target_include_directories(forte_freereed PUBLIC .)
target_link_libraries(forte_freereed PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(freereed NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_freereed)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(freereed INSTRUMENT forte_freereed SOURCES freereed-web.cpp OUT ${FORTE_ROOT}/freereed/wasm/freereed.wasm)
endif()
