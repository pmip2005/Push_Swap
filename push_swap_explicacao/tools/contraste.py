#!/usr/bin/env python3
"""contraste.py - checks the color contrast of the light and dark themes.

Reads the CSS variables of css/style.css and tests every text/background
pair used by the site against WCAG 2.1 (4.5:1 for text, 3:1 for big text).

Use:  python3 tools/contraste.py
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CSS = os.path.join(HERE, '..', 'css', 'style.css')

# (text color, background color, minimum ratio)
PAIRS = [
    ('ink', 'bg', 4.5), ('ink', 'surface', 4.5), ('ink', 'surface-2', 4.5),
    ('muted', 'bg', 4.5), ('muted', 'surface', 4.5), ('muted', 'surface-2', 4.5),
    ('accent', 'bg', 4.5), ('accent', 'surface', 4.5),
    ('accent-ink', 'accent-soft', 4.5), ('primary-ink', 'primary-bg', 4.5),
    ('good', 'surface', 4.5), ('bad', 'surface', 4.5), ('warn', 'surface', 4.5),
    ('good', 'good-soft', 4.5), ('bad', 'bad-soft', 4.5), ('big', 'big-soft', 4.5),
    ('ink', 'warn-soft', 4.5), ('ink', 'good-soft', 4.5), ('ink', 'cur-bg', 4.5),
    ('ink', 'small-soft', 4.5), ('ink', 'mid-soft', 4.5), ('ink', 'big-soft', 4.5),
    ('muted', 'accent-soft', 4.5), ('ink', 'bar', 4.5), ('muted', 'bar', 4.5),
    ('code-ink', 'code-bg', 4.5), ('code-ink', 'cur-bg', 4.5), ('code-ink', 'seen-bg', 4.5),
    ('c-com', 'code-bg', 4.5), ('c-str', 'code-bg', 4.5), ('c-num', 'code-bg', 4.5),
    ('c-kw', 'code-bg', 4.5), ('c-type', 'code-bg', 4.5), ('c-const', 'code-bg', 4.5),
    ('c-fn', 'code-bg', 4.5), ('c-com', 'seen-bg', 4.5), ('c-fn', 'seen-bg', 4.5),
    ('c-kw', 'cur-bg', 4.5), ('c-fn', 'cur-bg', 4.5), ('c-str', 'cur-bg', 4.5),
    ('c-kw', 'surface', 4.5),
    ('callee', 'surface', 4.5), ('caller', 'surface', 4.5),
    ('callee', 'small-soft', 4.5),
    ('mark-ink', 'mark-bg', 4.5), ('term-ink', 'term-bg', 4.5), ('term-err', 'term-bg', 4.5),
    ('header-ink', 'header-bg', 4.5), ('header-ink', 'header-hover', 4.5),
    ('header-on-ink', 'header-on-bg', 4.5), ('bg', 'ink', 4.5),
    # borders and bars (not text): 3:1 against the surface
    ('small', 'surface', 3.0), ('mid', 'surface', 3.0), ('big', 'surface', 3.0),
    ('cur-bar', 'cur-bg', 3.0), ('accent', 'line', 1.0),
]


def themes(css):
    out = {}
    for name, body in re.findall(r'\[data-theme="(\w+)"\]\s*\{(.*?)\n\}', css, re.S):
        out[name] = dict(re.findall(r'--([\w-]+):\s*(#[0-9a-fA-F]{6})', body))
    return out


def luminance(hex_color):
    rgb = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def main():
    with open(CSS, encoding='utf-8') as f:
        all_themes = themes(f.read())
    bad = 0
    for theme, colors in all_themes.items():
        print('== ' + theme)
        for fg, bg, need in PAIRS:
            if fg not in colors or bg not in colors:
                print('  ?? missing --%s or --%s' % (fg, bg))
                bad += 1
                continue
            r = ratio(colors[fg], colors[bg])
            mark = 'ok' if r >= need else 'FAIL'
            if r < need:
                bad += 1
            print('  %-4s %5.2f  --%s on --%s (need %.1f)' % (mark, r, fg, bg, need))
    print('\n%d problem(s).' % bad)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
