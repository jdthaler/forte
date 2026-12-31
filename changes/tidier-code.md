# tidier code

### Forte (patch)
- The code is tidied, and nothing plays, looks or behaves differently. What six instruments repeated to work out
  their notes ahead of the keys is shared (`shared/ahead.js`), as are the Room and Volume controls and the notes'
  names, and the shell of every page is split into its parts (`shared/shell-*.js`).
- `shared/types.js` says what an instrument, a parameter and an engine are, and `npm run types` (which
  `npm run lint` ends with) holds the shared code and all 68 instruments' settings to it, on every pull request.
- `npm run lint` keeps a new line of script under 160 characters, and the test suites share one `test()`
  (`test/suite.mjs`), which fails a suite that stops before its end.
