// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {applyActionPreferences, areAllActionsHidden} from '../lib/action-preferences.js';

test('wildcard preferences order and hide all dynamic switch-user actions', () => {
    const actions = [{id: 'switch-user-4'}, {id: 'switch-user-5'}, {id: 'lock'}];
    const orderSettings = {
        get_strv(key) {
            if (key === 'action-order') return ['switch-user-*', 'lock'];
            return [];
        }
    };
    const ordered = applyActionPreferences(actions, orderSettings);
    assert.deepEqual(ordered.map(action => action.id), ['shutdown', 'switch-user-4', 'switch-user-5', 'lock']);
    const hiddenSettings = {
        get_strv(key) {
            if (key === 'action-order') return ['switch-user-*', 'lock'];
            return ['switch-user-*'];
        }
    };
    assert.deepEqual(applyActionPreferences(actions, hiddenSettings), [actions[2]]);
    assert.equal(areAllActionsHidden([actions[0].id, actions[1].id], ['switch-user-*']), true);
});
