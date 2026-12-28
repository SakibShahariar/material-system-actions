// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectWallpaperUri} from '../lib/wallpaper.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('wallpaper URI follows GNOME light and dark color schemes', () => {
    assert.equal(selectWallpaperUri('file:///wallpapers/light.jpg', 'file:///wallpapers/dark.jpg', 'prefer-dark'), 'file:///wallpapers/dark.jpg');
    assert.equal(selectWallpaperUri('file:///wallpapers/light.jpg', 'file:///wallpapers/dark.jpg', 'default'), 'file:///wallpapers/light.jpg');
    assert.equal(selectWallpaperUri('file:///wallpapers/light.jpg', '', 'prefer-dark'), 'file:///wallpapers/light.jpg');
    assert.equal(selectWallpaperUri('', '', 'prefer-dark'), null);
    assert.equal(selectWallpaperUri(null, null, 'default'), null);
});

test('Banner reads GNOME wallpaper settings and follows wallpaper/theme changes', () => {
    const banner = read('../lib/layouts/banner.js');
    assert.match(banner, /org\.gnome\.desktop\.background/);
    assert.match(banner, /org\.gnome\.desktop\.interface/);
    assert.match(banner, /picture-uri-dark/);
    assert.match(banner, /changed::picture-uri/);
    assert.match(banner, /changed::color-scheme/);
    assert.match(banner, /selectWallpaperUri\(/);
    assert.match(banner, /Gio\.File\.new_for_uri\(uri\)/);
    assert.match(banner, /!file\.get_path\(\) \|\| !file\.query_exists\(null\)/);
    assert.match(banner, /catch \(_e\) \{[\s\S]*?placeholder\(\)/);
    assert.match(banner, /backgroundSettings\.disconnect\(signalId\)/);
    assert.doesNotMatch(banner, /\.config', 'background\.jpg/);
});
