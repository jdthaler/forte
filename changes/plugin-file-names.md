# plugin files named without accents

### Forte (patch)
- **Plugin files are named in plain ASCII:** an instrument whose name has an accent gets its plugin files, installer paths and archive entries named without it ("Clavecin electrique.vst3"), since Windows tools read non-ASCII paths in the ANSI code page and could not load the plugin. The name shown in hosts and menus keeps its accent.

### Clavecin électrique (patch)
- **The Windows plugins build and load:** the plugin files are named "Clavecin electrique", so the VST3 validator and Windows hosts find them.
