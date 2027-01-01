# Native unit tests (CTest), and the CI-only smoke-test plugin.
add_executable(forte_tests core-tests.cpp shared-tests.cpp tuning-tests.cpp mpe-tests.cpp)
target_link_libraries(forte_tests PRIVATE forte_core)
if (EMSCRIPTEN) # run in Node; the repository's package.json makes .js an ES module
  set_target_properties(forte_tests PROPERTIES SUFFIX ".cjs")
  target_link_options(forte_tests PRIVATE -sALLOW_MEMORY_GROWTH=1 -sENVIRONMENT=node)
endif()
# Node's CI reaches getenv (node-env.js), so the timing tests skip on CI as natively
set(forte_node_env --pre-js ${CMAKE_CURRENT_SOURCE_DIR}/node-env.js)
add_test(NAME core COMMAND forte_tests)

# each ported instrument's own native tests: <slug>-tests.cpp
foreach(slug template bubbles vibraphone carillon glass gongs ribbon harpsichord tangent electricgrand organista tines reeds freereed stickypad pipes arc pyrophone windharp huygens quantum blackhole springs stars tonewheel)
  if (TARGET forte_${slug})
    add_executable(forte_${slug}_tests ${slug}-tests.cpp)
    target_link_libraries(forte_${slug}_tests PRIVATE forte_${slug})
    if (EMSCRIPTEN) # with the stack the instrument's WebAssembly has (forte_add_wasm): Eigen keeps blocks of up to 128 KB on it
      set_target_properties(forte_${slug}_tests PROPERTIES SUFFIX ".cjs")
      target_link_options(forte_${slug}_tests PRIVATE -sALLOW_MEMORY_GROWTH=1 -sENVIRONMENT=node -sSTACK_SIZE=256kb ${forte_node_env})
    endif()
    add_test(NAME ${slug} COMMAND forte_${slug}_tests)
  endif()
endforeach()

# every instrument let go and left for a minute (idle-tests.cpp): nothing grows, nothing decays on
# into subnormal numbers
if (NOT EMSCRIPTEN)
  get_property(forte_all GLOBAL PROPERTY FORTE_INSTRUMENTS)
  foreach(slug ${forte_all})
    add_executable(forte_${slug}_idle_tests idle-tests.cpp)
    target_link_libraries(forte_${slug}_idle_tests PRIVATE forte_${slug})
    add_test(NAME ${slug}-idle COMMAND forte_${slug}_idle_tests)
  endforeach()
endif()

if (FORTE_PLUGINS)
  # the shared plugin driven as a host drives it, on a test instrument (tests/smoke) with a mod
  # wheel, a pedal and a preset
  add_library(forte_smoke STATIC smoke/smoke.cpp)
  target_link_libraries(forte_smoke PUBLIC forte_core)
  add_executable(forte_plugin_tests plugin-tests.cpp)
  target_link_libraries(forte_plugin_tests PRIVATE forte_plugin forte_smoke)
  add_test(NAME plugin COMMAND forte_plugin_tests)
  # an instrument's own plugin, where its switches need the plugin's glue (the organ's Leslie)
  if (TARGET forte_tonewheel)
    add_executable(forte_tonewheel_plugin_tests tonewheel-plugin-tests.cpp)
    target_link_libraries(forte_tonewheel_plugin_tests PRIVATE forte_plugin forte_tonewheel)
    add_test(NAME tonewheel-plugin COMMAND forte_tonewheel_plugin_tests)
  endif()
  # the Forte app's plugin, every instrument in one
  if (TARGET forte_suite_impl)
    add_executable(forte_suite_plugin_tests suite-plugin-tests.cpp)
    target_link_libraries(forte_suite_plugin_tests PRIVATE forte_suite_impl)
    target_compile_definitions(forte_suite_plugin_tests PRIVATE FORTE_STATES_DIR="${CMAKE_CURRENT_SOURCE_DIR}/states"
                               FORTE_PRESETS_TEST_DIR="${CMAKE_CURRENT_SOURCE_DIR}/presets"
                               FORTE_TUNING_TEST_DIR="${CMAKE_CURRENT_SOURCE_DIR}/tuning")
    add_test(NAME suite-plugin COMMAND forte_suite_plugin_tests)
  endif()
endif()
