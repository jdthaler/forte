// plugins.js — where the native plugins are downloaded (docs/PLUGINS.md, step 5): the archives
// of the latest GitHub Release, one per system for every instrument together and one per system
// for each instrument (`plugin.ready` in the registry). The release-plugins workflow publishes
// them, and tools/plugin-release.mjs links them.
// The plugins are stashed (docs/ROADMAP.md): no page loads this file, and the offline copy leaves
// it out (tools/offline.mjs). The tools that build and package them by hand still use it.
// The site goes live before the plugins finish building, so the downloads also say
// which release they are and which instruments it holds (latestRelease, releaseLine).

import { INSTRUMENTS, FORTE_VERSION } from './registry.js';

export const LATEST = 'https://github.com/jdthaler/forte/releases/latest/download/';
export const INSTALL = 'https://github.com/jdthaler/forte/blob/live/native/INSTALL.md';
export const RELEASES = 'https://github.com/jdthaler/forte/releases';
const API = 'https://api.github.com/repos/jdthaler/forte/releases/latest';

// the formats, by the names the archives (and the downloads' Makefile) use
export const FORMATS = { au: 'AU', vst3: 'VST3', clap: 'CLAP', app: 'app' };

/** @type {[system: string, suffix: string, formats: string[]][]} */
export const SYSTEMS = [
  ['macOS', 'macos.zip', ['au', 'vst3', 'clap', 'app']],
  ['Windows', 'windows.zip', ['vst3', 'clap', 'app']],
  ['Linux', 'linux.tar.gz', ['vst3', 'clap', 'app']],
];

export const withPlugins = () => INSTRUMENTS.filter((i) => i.ready && i.plugin?.ready);

// A plugin's files are named by its instrument's name without accents ("Clavecin electrique.vst3"),
// so that every tool on every system can open them: on Windows the VST3 SDK's validator, and any
// program that reads its command line in the system's code page, can't find a file named with an
// é. The plugins still call themselves by the name with its accents in a host
// (<slug>-info.cmake's FORTE_FILE_NAME, written by tools/gen-native-params.mjs).
export const fileName = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// The archive names: Forte-plugins-<system> holds every instrument, Forte-<id>-<system> one,
// each in every format; Forte-<id>-<format>-<system> (and Forte-plugins-<format>-<system>) in one.
// Forte-app-<system> holds just the Forte app, every instrument in one standalone.
export const archive = (id, suffix, format) => `Forte-${id ?? 'plugins'}-${format ? `${format}-` : ''}${suffix}`;
export const APP = 'app'; // archive(APP, suffix): the Forte app alone
// What installs itself, every instrument in every format, offered beside every instrument's
// archive: Windows' installer (tools/windows-installer.mjs) and Linux's packages
// (tools/package-linux.sh), as [name, archive(null, suffix), what it is] by system.
export const PACKAGES = {
  Windows: [['Installer', 'windows-setup.exe', 'an installer, with every instrument (pick the formats and instruments as it installs)']],
  Linux: [['.deb', 'linux.deb', 'a package for Debian, Ubuntu and Mint'], ['.rpm', 'linux.rpm', 'a package for Fedora']],
};
export const downloads = (id) => SYSTEMS.map(([name, suffix, formats]) => ({
  name, formats: formats.map((f) => FORMATS[f]).join(' · '), file: archive(id, suffix), url: LATEST + archive(id, suffix),
  each: formats.map((f) => ({ format: f, name: FORMATS[f], file: archive(id, suffix, f), url: LATEST + archive(id, suffix, f) })),
  app: id ? null : { file: archive(APP, suffix), url: LATEST + archive(APP, suffix) },
  packages: id ? [] : (PACKAGES[name] ?? []).map(([label, sfx, what]) => ({ name: label, what, file: archive(null, sfx), url: LATEST + archive(null, sfx) })),
}));
// The downloads for an instrument (or, with no id, every instrument): a box per system with
// "All | AU · VST3 · CLAP · app", All being the archive with every format; with every
// instrument, also "| Forte app", the one app with all of them and nothing else, and
// "| Installer" (Windows) or "| .deb · .rpm" (Linux).
export const downloadLinks = (id) => downloads(id).map((d) => {
  // each group (with the bar before it) wraps to the next line as one, never mid-group
  const group = (links, bar = true) => `<span class="forte-plugin-group">${bar ? '<i>|</i>' : ''}${links.join('<i>·</i>')}</span>`;
  const link = (url, title, text) => `<a href="${url}" title="${title}">${text}</a>`;
  return `<div class="button forte-plugin-sys">${d.name}<span>
  ${group([link(d.url, `${d.name}: every format`, 'All')], false)}${group(d.each.map((e) => link(e.url, `${d.name}: just the ${e.format === 'app' ? 'standalone app' : `${e.name} plugin`}`, e.name)))}${d.app ? group([link(d.app.url, `${d.name}: just the Forte app, every instrument in one`, 'Forte app')]) : ''}${d.packages.length ? group(d.packages.map((k) => link(k.url, `${d.name}: ${k.what}`, k.name))) : ''}
</span></div>`;
}).join('');

// What a plugin release holds, from its notes (tools/plugin-release.mjs): the Forte version it was
// built with, and each instrument's version from its table, by id.
export function parseRelease({ tag_name: tag, html_url: url, body = '' }) {
  const versions = {};
  for (const m of body.matchAll(/^\| \[[^\]]*\]\(https:\/\/forte\.jthaler\.net\/([\w-]+)\/\) \| ([^ |]+) \|/gm)) versions[m[1]] = m[2];
  return { tag, url, forte: body.match(/\(Forte ([\w.-]+)\)/)?.[1] ?? null, versions };
}

// The latest plugin release, asked of GitHub once a visit (kept ten minutes in the tab); null
// when it can't be had (offline, GitHub's limit), and the downloads then just say nothing more.
const KEY = 'forte/plugin-release';
let asked = null;
export function latestRelease() {
  return (asked ??= (async () => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEY));
      if (kept && Date.now() - kept.at < 600e3) return kept.release;
    } catch { /* no storage */ }
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const release = parseRelease(await r.json());
    try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), release })); } catch { /* no storage */ }
    return release;
  })().catch(() => (asked = null)));
}

// The line under the downloads saying what they are. For an instrument: its version in the
// release, or that its plugin (or this version of it) is still to come, in the plugin release
// that follows the site's; with no instrument, the release's Forte version, and whether the
// site is newer. `ok` is false when the instrument has no download in that release yet.
const NEXT = 'the next plugin release, which follows the site';
export function releaseLine(rel, inst) {
  const link = `<a href="${rel.url}" target="_blank" rel="noopener">${rel.tag}</a>`;
  if (inst) {
    const v = rel.versions[inst.id];
    if (!v) return { ok: false, html: `No plugin of the ${inst.name} yet: it comes in ${NEXT}. The latest is ${link}.` };
    return { ok: true, html: v === inst.version
      ? `The ${inst.name} ${v}, from ${link}.`
      : `The ${inst.name} ${v}, from ${link}. This page is ${inst.version}, whose plugin comes in ${NEXT}.` };
  }
  if (!rel.forte || rel.forte === FORTE_VERSION) return { ok: true, html: `${rel.forte ? `Forte ${rel.forte}’s plugins` : 'The plugins'}, from ${link}.` };
  return { ok: true, html: `Forte ${rel.forte}’s plugins, from ${link}. The site is Forte ${FORTE_VERSION}, whose plugins come in ${NEXT}.` };
}
