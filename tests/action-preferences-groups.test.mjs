// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyActionPreferences, areAllActionsHidden} from '../lib/action-preferences.js';

const makeSettings = (order, hidden = []) => ({
    get_strv(key) {
        return key === 'action-order' ? order : hidden;
    }
});

test('dynamic switch-user actions share one order group', () => {
    const actions = [
        {id: 'lock'},
        {id: 'switch-user-4'},
        {id: 'switch-user-5'},
        {id: 'shutdown'}
    ];
    const settings = makeSettings(['shutdown', 'switch-user-*', 'lock']);
    const ordered = applyActionPreferences(actions, settings);
    assert.deepEqual(ordered.map(action => action.id), ['shutdown', 'switch-user-4', 'switch-user-5', 'lock']);
});

test('one visibility preference hides every dynamic switch-user action', () => {
    const actions = [{id: 'switch-user-4'}, {id: 'switch-user-5'}, {id: 'lock'}];
    const settings = makeSettings(['switch-user-*', 'lock'], ['switch-user-*']);
    assert.deepEqual(applyActionPreferences(actions, settings).map(action => action.id), ['lock']);
    assert.equal(areAllActionsHidden(['switch-user-4', 'switch-user-5'], ['switch-user-*']), true);
});

test('Preferences lists all built-ins and one dynamic switch-user group', () => {
    const prefs = readFileSync(new URL('../prefs.js', import.meta.url), 'utf8');
    const ids = ['lock', 'lock-suspend', 'logout', 'suspend', 'hibernate', 'hybrid-sleep', 'reboot', 'shutdown', 'switch-user-*'];
    for (const id of ids) assert.ok(prefs.includes(`id: '${id}'`));
});
