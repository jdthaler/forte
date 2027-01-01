# The Sticky-Pad Piano (stickypad/): its engine and model in C++, its plugins and its WebAssembly.
include(stickypad-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

# with V8's fdlibm (forte/fdlibm.h), so the reeds and the bond's peel give the same numbers everywhere
add_library(forte_stickypad STATIC stickypad-model.cpp stickypad-engine.cpp stickypad-instrument.cpp)
target_include_directories(forte_stickypad PUBLIC .)
target_link_libraries(forte_stickypad PUBLIC forte_core)

if (FORTE_PLUGINS)
  forte_add_plugin(stickypad NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_stickypad)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(stickypad INSTRUMENT forte_stickypad SOURCES stickypad-web.cpp OUT ${FORTE_ROOT}/stickypad/wasm/stickypad.wasm)
endif()
