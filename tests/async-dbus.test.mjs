// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {callDBusAsync, mapWithConcurrency} from '../lib/async-dbus.js';

function fakeConnection({reply = 'ok', error = null, defer = false} = {}) {
    const calls = [];
    return {
        calls,
        call(...args) {
            calls.push(args);
            const callback = args.at(-1);
            const result = {reply, error};
            if (defer) queueMicrotask(() => callback(this, result));
            else callback(this, result);
        },
        call_finish(result) {
            if (result.error) throw result.error;
            return result.reply;
        }
    };
}

test('wraps a successful D-Bus reply in a Promise and preserves call arguments', async () => {
    const connection = fakeConnection({reply: {value: 42}, defer: true});
    const reply = await callDBusAsync(connection, 'org.example.Service', '/org/example/Object', 'org.example.Interface', 'GetValue', null, null, 0, 650);
    assert.deepEqual(reply, {value: 42});
    assert.equal(connection.calls.length, 1);
    assert.equal(connection.calls[0][0], 'org.example.Service');
    assert.equal(connection.calls[0][1], '/org/example/Object');
    assert.equal(connection.calls[0][3], 'GetValue');
    assert.equal(connection.calls[0][7], 650);
});

test('rejects when call_finish reports a timeout or permission failure', async () => {
    for (const message of ['Timeout was reached', 'Access denied']) {
        const connection = fakeConnection({error: new Error(message)});
        await assert.rejects(
            callDBusAsync(connection, 'org.example.Service', '/', 'org.example.Interface', 'Call', null, null, 0, 500),
            new RegExp(message)
        );
    }
});

test('source keeps logind discovery and inhibitor checks asynchronous and bounded', () => {
    const actions = readFileSync(new URL('../lib/actions.js', import.meta.url), 'utf8');
    const base = readFileSync(new URL('../lib/layouts/base.js', import.meta.url), 'utf8');
    const extension = readFileSync(new URL('../extension.js', import.meta.url), 'utf8');
    assert.doesNotMatch(actions, /Gio\.DBus\.system\.call_sync/);
    assert.match(actions, /export async function discoverDynamicActions/);
    assert.match(actions, /Math\.min\(4, eligible\.length\)/);
    assert.match(actions, /1200/);
    assert.match(actions, /900/);
    assert.doesNotMatch(base, /Gio\.DBus\.system\.call_sync/);
    assert.match(base, /async _querySleepInhibitors/);
    assert.match(extension, /generation !== this\._dynamicActionsGeneration/);
    assert.match(extension, /this\._dynamicActionsDisabled/);
});

test('maps many sessions without exceeding the configured concurrency', async () => {
    const sessions = Array.from({length: 37}, (_, index) => index);
    let active = 0;
    let maximum = 0;
    const results = await mapWithConcurrency(sessions, 4, async session => {
        active++;
        maximum = Math.max(maximum, active);
        await new Promise(resolve => setImmediate(resolve));
        active--;
        return session * 2;
    });
    assert.equal(maximum, 4);
    assert.deepEqual(results, sessions.map(session => session * 2));
});

test('rejects invalid concurrency limits', async () => {
    await assert.rejects(mapWithConcurrency([1], 0, async value => value), RangeError);
});
