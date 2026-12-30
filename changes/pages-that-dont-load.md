# a page that doesn’t load whole says so

### Forte (patch)
- **A page missing a file says so.** On a poor connection, before the offline copy is made, an instrument
  whose script or WebAssembly didn’t arrive stayed an empty page with no keys and no explanation. It now
  says that part of it didn’t load, with a Reload button that fetches its files afresh.
- **A page opens whatever its stored settings hold.** Settings damaged into something that isn’t a list of
  settings stopped an instrument’s page at every load; it now starts from the defaults.
- Reload and reset stops, with nothing changed, when the server doesn’t give a file of the new release.
- The counts on the front page’s tabs have more contrast.
