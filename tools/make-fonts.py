#!/usr/bin/env python3
"""make-fonts.py — Forte Sans, the letters of every page but its names: Jost's letters and digits
(after Futura), and beside them, drawn to match, every Greek letter, arrow and sign of physics the
pages use and Jost has not, from Inter, Noto Sans Math and Noto Sans Symbols. One font with all of
them, so a page looks the same on every device.

What it changes of Jost:
- it is drawn 12% larger, or its small letters (short beside a system font's) are hard to read at
  the size of a slider's name;
- its digits are its tabular ones, all of one width, so a number never moves what is beside it, on
  a canvas too, where a page cannot ask for them;
- its line is as tall as a system font's, with the capitals in its middle.

Usage: python3 tools/make-fonts.py <folder>     write shared/fonts/forte-sans-{400,500,600}.woff2
<folder> holds the fonts' .ttf files, at any depth: npm's @expo-google-fonts/{jost,inter,
noto-sans-math,noto-sans-symbols,noto-sans-symbols-2}. Needs fonttools and brotli. All five are
under the SIL Open Font License (shared/fonts/OFL.txt), and so is what this makes.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
LARGER = 1.12
LATIN = {*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2028), 0x218, 0x219, 0x21A, 0x21B, 0x2030, 0x2032, 0x2033, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2212}
GREEK = {*range(0x391, 0x3A2), *range(0x3A3, 0x3AA), *range(0x3B1, 0x3CA), 0x3D5}
SIGNS = set(map(ord, '′″‴⁗⁄₀₁₂₃₄₅₆₇₈₉₊₋⁰ⁱ⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥᵃᵇᵏᵐᵖᵗˢᶻ⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞'
                     '←↑→↓↔↗⤒∂∆∇∈∏∑√∝∞∥∧∨∩∪∫∬∼≈≠≡≤≥≪≫≲⊕⊗⊛⊥⋆⌀⌈⌉⟨⟩‖ℏℓℤℋ№𝟙ɑɛɔẋẍẏẑẇ'
                     '●○◉■◆▬▲▼▶◀▴▾▸◂★☉♭♮♯✕✓⌒⌨ⓘ'))
MARKS = {0x300, 0x301, 0x302, 0x303, 0x304, 0x307, 0x308}
LETTERS = {*range(0x41, 0x5B), *range(0x61, 0x7B), *GREEK}


def weight(folder, family, w):
    """the family's upright font of this weight, or its only one"""
    all_ = [p for p in Path(folder).rglob('*.ttf') if p.name.startswith(family + '_') and 'Italic' not in p.name]
    return TTFont(next((p for p in all_ if f'_{w}' in p.name), None) or next(p for p in all_ if '_400' in p.name))


def height(font, ch):
    """how tall a letter stands, in ems"""
    glyphs, pen = font.getGlyphSet(), None
    pen = BoundsPen(glyphs)
    glyphs[font.getBestCmap()[ord(ch)]].draw(pen)
    return pen.bounds[3] / font['head'].unitsPerEm


def put(font, new, glyph, advance):
    font.setGlyphOrder([*font.getGlyphOrder(), new])
    font['glyf'][new] = glyph
    glyph.recalcBounds(font['glyf'])
    font['hmtx'][new] = (advance, glyph.xMin)


def add(font, donor, cp, scale, rise=0):
    """a donor's glyph, its strokes and all, at `scale` times its own size in this font's em, and raised by `rise` of it"""
    glyphs, name = donor.getGlyphSet(), donor.getBestCmap()[cp]
    k = scale * font['head'].unitsPerEm / donor['head'].unitsPerEm
    record, pen = DecomposingRecordingPen(glyphs), TTGlyphPen(None)
    glyphs[name].draw(record)
    record.replay(TransformPen(pen, (k, 0, 0, k, 0, rise * font['head'].unitsPerEm)))
    new = f'forte{cp:04X}'
    put(font, new, pen.glyph(), round(donor['hmtx'][name][0] * k))
    for table in font['cmap'].tables:
        if table.isUnicode() and (cp < 0x10000 or table.format == 12):
            table.cmap[cp] = new


def accented(font):
    """a bar, a hat or another mark over any letter, T̄ or χ̄ (they come as two characters), each a glyph of its own"""
    cmap, glyphs, rules = font.getBestCmap(), font['glyf'], []
    for mark in sorted(MARKS):
        m = glyphs[cmap[mark]]
        for letter in sorted(LETTERS):
            g, pen = glyphs[cmap[letter]], TTGlyphPen(font.getGlyphSet())
            pen.addComponent(cmap[letter], (1, 0, 0, 1, 0, 0))
            pen.addComponent(cmap[mark], (1, 0, 0, 1, round((g.xMin + g.xMax - m.xMin - m.xMax) / 2), round(g.yMax + 0.09 * font['head'].unitsPerEm - m.yMin)))
            new = f'forte{letter:04X}_{mark:04X}'
            put(font, new, pen.glyph(), font['hmtx'][cmap[letter]][0])
            rules.append(f'sub {cmap[letter]} {cmap[mark]} by {new};')
    del font['GSUB']
    addOpenTypeFeaturesFromString(font, 'languagesystem DFLT dflt; languagesystem latn dflt; languagesystem grek dflt; feature ccmp { ' + ' '.join(rules) + ' } ccmp;', tables=['GSUB'])


def make(folder, w):
    font = weight(folder, 'Jost', w)
    # Jost, its digits the tabular ones
    tabular = {}
    for f in font['GSUB'].table.FeatureList.FeatureRecord:
        if f.FeatureTag == 'tnum':
            for i in f.Feature.LookupListIndex:
                for s in font['GSUB'].table.LookupList.Lookup[i].SubTable:
                    tabular.update(getattr(getattr(s, 'ExtSubTable', s), 'mapping', {}))
    for table in font['cmap'].tables:
        for cp in range(0x30, 0x3A):
            if cp in table.cmap:
                table.cmap[cp] = tabular.get(table.cmap[cp], table.cmap[cp])
        table.cmap.pop(0x3A9, None)  # its Ω is no taller than a small letter
    options = subset.Options(layout_features=['kern'], hinting=False, notdef_outline=True, name_IDs=[], glyph_names=True)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=LATIN | GREEK | SIGNS | MARKS)
    subsetter.subset(font)
    # what it has not: Greek and most signs from Inter, its small letters and its capitals as tall as Jost's; the rest from Noto
    inter, noto = weight(folder, 'Inter', w), [weight(folder, f, w) for f in ('NotoSansMath', 'NotoSansSymbols', 'NotoSansSymbols2')]
    small, capital = height(font, 'x') / height(inter, 'x'), height(font, 'H') / height(inter, 'H')
    font['post'].formatType = 2.0
    font['post'].extraNames, font['post'].mapping = [], {}
    missing = []
    for cp in sorted(LATIN | GREEK | SIGNS | MARKS):
        if cp in font.getBestCmap():
            continue
        if cp in inter.getBestCmap():
            add(font, inter, cp, small * 1.03 if 0x3B1 <= cp <= 0x3D5 or cp in MARKS else capital * (0.75 if chr(cp) in '⊕⊗' else 1), 0.1 if chr(cp) in '⊕⊗' else 0)
        elif donor := next((n for n in noto if cp in n.getBestCmap()), None):
            size = height(font, 'H') / height(noto[0], 'H') if cp in noto[0].getBestCmap() else 1 / LARGER
            add(font, donor, cp, size * (0.8 if chr(cp) in '⊕⊗⊛' else 1), 0.1 if chr(cp) in '♭♮♯⊕⊗⊛' else 0) # (a sharp in a note's name stands on its line)
        else:
            missing.append(chr(cp))
    accented(font)
    font['maxp'].numGlyphs = len(font.getGlyphOrder())
    # 12% larger: fewer units to the em; and a line's height
    em = font['head'].unitsPerEm = round(font['head'].unitsPerEm / LARGER)
    up, down = round(0.995 * em), round(0.215 * em)
    font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = up, -down, 0
    os2 = font['OS/2']
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap, os2.usWinAscent, os2.usWinDescent = up, -down, 0, round(1.2 * em), round(0.35 * em)
    os2.fsSelection |= 1 << 7
    name = font['name']
    name.names = []
    style = {400: 'Regular', 500: 'Medium', 600: 'SemiBold'}[w]
    for i, s in {0: 'Copyright 2020 The Jost Project Authors; 2016 The Inter Project Authors; 2022 The Noto Project Authors. Put together for Forte.',
                 1: 'Forte Sans', 2: style, 4: f'Forte Sans {style}', 6: f'ForteSans-{style}', 13: 'SIL Open Font License, Version 1.1', 14: 'https://openfontlicense.org'}.items():
        name.setName(s, i, 3, 1, 0x409)
    font['post'].formatType = 3.0
    font.flavor = 'woff2'
    out = ROOT / 'shared/fonts' / f'forte-sans-{w}.woff2'
    out.parent.mkdir(exist_ok=True)
    font.save(out)
    print(out.relative_to(ROOT), f'{out.stat().st_size / 1024:.0f} KB', len(font.getBestCmap()), 'characters', 'none of them has ' + ' '.join(missing) if missing else '')


for w in (400, 500, 600):
    make(sys.argv[1], w)
