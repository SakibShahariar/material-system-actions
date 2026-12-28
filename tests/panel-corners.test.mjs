// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('shared panel surfaces clip child painting to their rounded corners', () => {
    const css = read('../stylesheet.css');
    const panel = css.match(/\.sa-panel\s*\{([^}]*)\}/)?.[1];
    const flatPanel = css.match(/\.sa-panel-flat\s*\{([^}]*)\}/)?.[1];

    assert.ok(panel, 'shared panel rule must exist');
    assert.match(panel, /border-radius:\s*20px/);
    assert.match(panel, /overflow:\s*hidden/);
    assert.ok(flatPanel, 'flat panel rule must exist');
    assert.match(flatPanel, /border-radius:\s*18px/);
    assert.match(flatPanel, /overflow:\s*hidden/);
});

test('all standard panel layouts use one of the clipped shared surfaces', () => {
    const layouts = [
        'avatar', 'banner', 'bento', 'capsule', 'card', 'circles',
        'dock', 'grid', 'halo', 'list', 'pill', 'split', 'tiles', 'tui'
    ];

    for (const layout of layouts) {
        const code = read(`../lib/layouts/${layout}.js`);
        assert.match(code, /sa-panel(?:-flat)?\b/, `${layout} must use a shared clipped panel surface`);
    }
});
