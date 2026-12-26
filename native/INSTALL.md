# Installing the Forte plugins

The plugins and the Forte app are stashed for now: the website no longer offers them, and the last
ones are [Forte 0.63.0's, on GitHub](https://github.com/jdthaler/forte/releases/tag/plugins-v0.63.0).
Where this page says All Plugins or ↓ Plugin, take the file from there.

Each instrument comes in every format its system has: CLAP, VST3 and a standalone app on
macOS, Windows and Linux, and an Audio Unit (AU) on macOS. They are instruments: put one on
an instrument or MIDI track. Each has a window with the instrument's controls, its presets and
a keyboard you can play with the mouse or the computer's keys (Z…/ and Q…], as on the website),
so the standalone apps play without a MIDI keyboard. Its **Views** button, beside the pedal,
opens the instrument's views from its page on the website above the controls, drawing what the
plugin plays; drag the bar between them to share the window. The plugins are built from the same C++ as the instruments on
<https://forte.jthaler.net>, and sound the same.

The download with every instrument also has the Forte app: one standalone with all of them,
picked from the Instrument menu at the top of its window. It reopens on the last one played.
For the Forte app alone, take **Forte app** in a system's box on All Plugins
(`Forte-app-<system>`); `make install-app` in it puts just that app in place. On a Mac and on
Windows each standalone app has its own icon, in its instrument's colour; Linux's are plain
executables, with none.

Download every instrument together from <https://forte.jthaler.net/#plugins> (All Plugins),
or one at a time from an instrument's page (↓ Plugin): in each system's box, All has every format,
and the AU, VST3, CLAP and app links just that one. They are free and unsigned: macOS and Windows will
warn about them until you allow them, as below.

## The quickest way (Windows and Linux)

All Plugins also has downloads that install themselves, with every instrument in every format:

- **Windows:** **Installer** (`Forte-plugins-windows-setup.exe`). Run it: SmartScreen warns
  that it is unsigned, so choose **More info ▸ Run anyway**, and Windows asks once for
  administrator rights. Its Components page installs everything, or just the Forte app, or the
  formats and instruments you tick. The VST3s and CLAPs go in the folders every DAW looks in,
  the standalone apps in `C:\Program Files\Forte` with a Start menu shortcut each. Running a
  newer one updates them; uninstall from **Settings ▸ Apps ▸ Installed apps ▸ Forte plugins**.
  From a terminal, `Forte-plugins-windows-setup.exe /VERYSILENT` installs without asking, and
  `/COMPONENTS="clap,instruments\gongs"` picks what (each instrument by its page's address:
  `gongs` for forte.jthaler.net/gongs/).
- **Debian, Ubuntu, Mint:** **.deb** (`Forte-plugins-linux.deb`), for Debian 13, Ubuntu 24.04
  and Mint 22 or later: `sudo apt install ./Forte-plugins-linux.deb`.
- **Fedora:** **.rpm** (`Forte-plugins-linux.rpm`), for Fedora 40 or later:
  `sudo dnf install ./Forte-plugins-linux.rpm`.

The Linux packages fetch the libraries the plugins need (WebKitGTK for their window, ALSA and
JACK for the apps), and put the plugins where every host and every user finds them:
`/usr/lib/vst3`, `/usr/lib/clap`, the standalone apps in `/usr/lib/forte`, and the Forte app
in the app menu and as `forte`. Installing a newer package updates them; `sudo apt remove
forte-plugins` (or `sudo dnf remove forte-plugins`) removes them. Use the package or the
archive's `make install` below, not both, or a DAW lists every plugin twice.

## The quick way (macOS and Linux)

Unzip or unpack the download, then in Terminal, in the folder it made (type `cd `, drag the
folder onto the window and press Return):

```bash
make install    # copy the plugins to your plugin folders; on a Mac, also clear the quarantine
make verify     # check each one is installed and loads (on a Mac, auval tests the Audio Units)
```

To do one format alone, add it: `make install-au`, `make install-vst3`, `make install-clap` or
`make install-app` (the standalone), and the same for `verify-` and `uninstall-`. `make check`
checks the plugins in the folder without installing anything, and `make check-app` the
standalone alone, which runs from the folder too. On a Mac, `make unquarantine` (or
`make unquarantine-app`…) clears the download quarantine on the plugins where they are, without
moving them; for a copy somewhere else, name its folder, e.g.
`make unquarantine-app APP_DIR=/Applications`. `make uninstall` removes them again, and
`make` alone explains the rest. On a Mac, `make` comes
with Apple's command line tools: if macOS offers to install them, accept (or run
`xcode-select --install`). Without make, `bash install.sh install` does the same. The
standalone apps go in `~/Applications` on a Mac and `~/.local/bin` on Linux. Nothing needs
`sudo`. The sections below do the same by hand, and say what Windows needs.

## macOS

Unzip the download, then copy each bundle to its folder. `~/Library` is hidden in Finder:
use **Go ▸ Go to Folder…** (⇧⌘G) to open it.

| Format | Folder |
|---|---|
| AU (`.component`) | `~/Library/Audio/Plug-Ins/Components` |
| VST3 (`.vst3`) | `~/Library/Audio/Plug-Ins/VST3` |
| CLAP (`.clap`) | `~/Library/Audio/Plug-Ins/CLAP` (create the folder if it isn't there) |

Then clear the download quarantine in Terminal. The plugins are not notarised by Apple, so
without this macOS blocks them and hosts such as Logic and MainStage don't list them:

```bash
xattr -dr com.apple.quarantine ~/Library/Audio/Plug-Ins/Components ~/Library/Audio/Plug-Ins/VST3 ~/Library/Audio/Plug-Ins/CLAP
```

The standalone apps run from anywhere, for example `/Applications`, after the same command
on them: `xattr -dr com.apple.quarantine "/Applications/Bubble Organ.app"`.

For **Logic**, **MainStage** and **GarageBand**, which use only AU, also run
`killall -9 AudioComponentRegistrar` so they notice the new components. The plugins are under
**AU Instruments ▸ Forte**. If one is missing, open **Settings ▸ Plug-in Manager**, select it
and choose **Reset & Rescan Selection**.

## Windows

The installer (above) is the easiest. With a zip instead (one instrument, or one format), unzip the download (right-click it, **Extract All…**), open the folder it made and double-click
**install.cmd**. It copies the VST3s and CLAPs to the folders every DAW looks in (Windows asks
once for administrator rights for them) and the standalone apps to your own
`%LOCALAPPDATA%\Programs\Forte`, with a Start menu shortcut each, and clears the "downloaded from
the internet" mark so SmartScreen doesn't stop them. Then rescan the plugins in your DAW.

From a terminal in that folder, `install.cmd verify` checks each one is installed and is this
download, `install.cmd uninstall` removes them, `install.cmd check` checks the plugins in the
folder without installing anything and `install.cmd unblock` clears the mark where they are. Add
a format to do just that one: `install.cmd install vst3`, `install.cmd verify clap`,
`install.cmd uninstall app`. The folders can be changed through the `VST3_DIR`, `CLAP_DIR` and
`APP_DIR` environment variables. The work is in `install.ps1`, which install.cmd runs.

By hand instead:

- VST3: copy each `.vst3` (it is a folder) into `C:\Program Files\Common Files\VST3`.
- CLAP: copy each `.clap` into `C:\Program Files\Common Files\CLAP`. Create the folder if it
  isn't there.
- The standalone `.exe` files run from anywhere. SmartScreen may warn that they are
  unsigned: choose **More info ▸ Run anyway**.

## Linux

On Debian, Ubuntu, Mint and Fedora the packages (above) are the easiest. Otherwise, unpack the download (`tar -xzf Forte-plugins-linux.tar.gz`), then:

- VST3: copy each `.vst3` to `~/.vst3`.
- CLAP: copy each `.clap` to `~/.clap`.
- The standalone apps run from anywhere.

The plugins' window needs WebKitGTK 4.1, which most desktops already have (on Debian and
Ubuntu, `sudo apt install libwebkit2gtk-4.1-0`), and X11 or XWayland.

## Making the DAW find them

| DAW | Formats | Rescan |
|---|---|---|
| Logic Pro, MainStage | AU | Scans by itself; see macOS above if one is missing. |
| Ableton Live | VST3, AU | **Settings ▸ Plug-ins**: turn on VST3 (system folders) and AU, then **Rescan**. |
| REAPER | VST3, CLAP, AU | **Preferences ▸ Plug-ins ▸ VST/CLAP**: **Re-scan**. |
| Bitwig | CLAP, VST3 | Finds them by itself. |
| No DAW | — | Open the standalone app, pick your audio output and MIDI keyboard in its settings (on a Mac, **Audio/MIDI Settings** ticks the MIDI inputs it listens to: every one at first, and it remembers those you untick), and play. |

## Playing

Notes and velocity, the sustain pedal (CC64), the mod wheel (CC1), aftertouch and pitch bend
do what they do on the instrument's page; each page's *How it works* says what. The
instrument's presets are on its **Preset** parameter, and every other control on the page is
a parameter the DAW can automate. The DAW saves the settings with the project.

Forte is free under the MIT License (`LICENSE.txt`); the open-source code compiled into the
plugins comes with its licences in `THIRD-PARTY-NOTICES.md`.

Problems and questions: <https://github.com/jdthaler/forte/issues>.
