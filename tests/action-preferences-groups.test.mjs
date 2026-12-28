// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyActionPreferences, areAllActionsHidden} from '../lib/action-preferences.js';

test('dynamic switch-user actions share one order group', () => {
    const first = {id: 'switch-user-4'};
    const second = {id: 'switch-user-5'};
    const lock = {id: 'lock'};
    const shutdown = {id: 'shutdown'};
    const actions = [lock, first, second, shutdown];
    const settings = {
        get_strv(key) {
            if (key === 'action-order') return ['shutdown', 'switch-user-*', 'lock'];
            return [];
        }
    };
    const ordered = applyActionPreferences(actions, settings);
    assert.deepEqual(ordered, [shutdown, first, second, lock]);
});

test('one visibility preference hides every dynamic switch-user action', () => {
    const first = {id: 'switch-user-4'};
    const second = {id: 'switch-user-5'};
    const lock = {id: 'lock'};
    const actions = [first, second, lock];
    const settings = {
        get_strv(key) {
            if (key === 'action-order') return ['switch-user-*', 'lock'];
            return ['switch-user-*'];
        }
    };
    assert.deepEqual(applyActionPreferences(actions, settings), [lock]);
    assert.equal(areAllActionsHidden([first.id, second.id], ['switch-user-*']), true);
});

test('Preferences lists all built-ins and one dynamic switch-user group', () => {
    const prefs = readFileSync(new URL('../prefs.js', import.meta.url), 'utf8');
    const ids = ['lock', 'lock-suspend', 'logout', 'suspend', 'hibernate', 'hybrid-sleep', 'reboot', 'shutdown', 'switch-user-*'];
    for (const id of ids) {
        assert.ok(prefs.includes('id: ' + "'" + id + "'"));
    }
});
