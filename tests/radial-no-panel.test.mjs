// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('radial opts out of the rectangular panel background', () => {
    const radial = read('../lib/layouts/radial.js');
    assert.match(radial, /this\.transparentRoot = true/);
    const dialog = read('../lib/dialog.js');
    assert.match(dialog, /if \(!target \|\| this\._style\?\.transparentRoot\) return/);
});

test('stylesheet overrides blur providers forced modal background', () => {
    const css = read('../stylesheet.css');
    assert.match(css, /\.bms-popup-surface-dark \.modal-dialog\.system-actions-dialog/);
    assert.match(css, /background-color: transparent !important/);
    assert.match(css, /\.bms-popup-blur-target\.sa-layout-radial/);
    assert.match(css, /\.bms-popup-blur-target\.sa-layout-radial \{[\s\S]*?border-radius: 999px !important/);
});

test('radial falls back to a solid disc when no blur provider is active', () => {
    const css = read('../stylesheet.css');
    assert.match(css, /\.bms-popup-blur-target\.sa-layout-radial\.sa-no-blur \{[\s\S]*?background-color: var\(--surface_container_low/);
    const dialog = read('../lib/dialog.js');
    assert.match(dialog, /add_style_class_name\('sa-no-blur'\)/);
    assert.match(dialog, /remove_style_class_name\('sa-no-blur'\)/);
    assert.doesNotMatch(dialog, /toggle_style_class_name/);
});

test('panel-opacity updates do not rewrite transparent layout inline styles', () => {
    const dialog = read('../lib/dialog.js');
    assert.match(dialog, /this\._style\?\.transparentRoot \? \[\] : \[this\._styleRoot/);
});
