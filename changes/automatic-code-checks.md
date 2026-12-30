# a linter and an accessibility check

### Forte (patch)
- `npm run lint` runs ESLint over every script (`tools/eslint.config.mjs`), and the `tests` workflow runs it on
  every pull request. The names it found that nothing used are gone from 32 instruments, the shared code, the
  tests and the tools; nothing plays, looks or behaves differently.
- `tools/check-pages.mjs` checks every page with axe-core against the accessibility standard (WCAG 2.1, levels A
  and AA), on the desktop and the phone, as it opens and with every control and view on.
- `npm run setup` installs both, from `tools/package-lock.json`. The site itself still depends on nothing.
