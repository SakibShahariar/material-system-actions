// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyActionPreferences, areAllActionsHidden} from '../lib/action-preferences.js';

test('dynamic switch-user actions share one order group', () => {
    const actions = [{id: 'lock'}, {id: 'switch-user-4'}, {id: 'switch-user-5'}, {id: 'shutdown'}];
    const settings = {get_strv: name => (name === 'action-order' ? ['shutdown', 'switch-user-*', 'lock'] : [])};
    const ordered = applyActionPreferences(actions, settings).map(action => action.id);
    assert.deepEqual(ordered, ['shutdown', 'switch-user-4', 'switch-user-5', 'lock']);
});

test('one visibility preference hides every dynamic switch-user action', () => {
    const actions = [{id: 'switch-user-4'}, {id: 'switch-user-5'}, {id: 'lock'}];
    const settings = {get_strv: name => (name === 'action-order' ? ['switch-user-*', 'lock'] : ['switch-user-*'])};
    const visible = applyActionPreferences(actions, settings).map(action => action.id);
    assert.deepEqual(visible, ['lock']);
    assert.equal(areAllActionsHidden(['switch-user-4', 'switch-user-5'], ['switch-user-*']), true);
});

test('Preferences includes the missing built-ins and dynamic session group', () => {
    const prefs = readFileSync(new URL('../prefs.js', import.meta.url), 'utf8');
    assert.ok(prefs.includes("id: 'lock-suspend'"));
    assert.ok(prefs.includes("id: 'hybrid-sleep'"));
    assert.ok(prefs.includes("id: 'switch-user-*'"));
});
