# The Steam Calliope (calliope/): its engine and model in C++, its plugins and its WebAssembly. Its
# whistles are the Pipe Organ's flue pipes (native/instruments/pipes), stopped, blown by steam.
include(calliope-info.cmake) # generated: FORTE_NAME, FORTE_VERSION, FORTE_AU_SUBTYPE

add_library(forte_calliope STATIC calliope-model.cpp calliope-engine.cpp calliope-instrument.cpp)
target_include_directories(forte_calliope PUBLIC .)
target_link_libraries(forte_calliope PUBLIC forte_pipes_flue) # the Pipe Organ's flue pipes (pipes-flue.h)

if (FORTE_PLUGINS)
  forte_add_plugin(calliope NAME "${FORTE_NAME}" VERSION ${FORTE_VERSION} AU_SUBTYPE ${FORTE_AU_SUBTYPE} INSTRUMENT forte_calliope)
endif()
if (EMSCRIPTEN)
  forte_add_wasm(calliope INSTRUMENT forte_calliope SOURCES calliope-web.cpp OUT ${FORTE_ROOT}/calliope/wasm/calliope.wasm)
endif()
