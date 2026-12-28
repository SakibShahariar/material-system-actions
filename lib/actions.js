// SPDX-License-Identifier: GPL-2.0-or-later

import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import {applyActionPreferences, areAllActionsHidden} from './action-preferences.js';
import {parseCustomActions} from './custom-actions.js';
import {isHibernateCapabilityAvailable} from './hibernate-capability.js';
import {buildSwitchUserActions} from './switch-users.js';
import {formatDiscoveryDiagnostic} from './logind-diagnostics.js';
import {createActionCache, mergeActions} from './action-cache.js';

const dynamicActionCache = createActionCache();

const debug = message => {
    if (GLib.getenv('MATERIAL_SYSTEM_ACTIONS_DEBUG') === '1') log(`material-system-actions: ${message}`);
};
const elapsedMs = startedAt => Math.max(0, Math.round((GLib.get_monotonic_time() - startedAt) / 1000));

function which(name) {
    return GLib.find_program_in_path(name) !== null;
}

/** Promise wrapper for bounded system-bus calls to systemd-logind. */
export function callLogind(method, parameters = null, replyType = null, timeoutMs = 1200, objectPath = '/org/freedesktop/login1', interfaceName = 'org.freedesktop.login1.Manager') {
    return new Promise((resolve, reject) => {
        Gio.DBus.system.call(
            'org.freedesktop.login1',
            objectPath,
            interfaceName,
            method,
            parameters,
            replyType,
            Gio.DBusCallFlags.NONE,
            timeoutMs,
            null,
            (connection, result) => {
                try {
                    resolve(connection.call_finish(result));
                } catch (error) {
                    reject(error);
                }
            }
        );
    });
}

async function getSessionProperties(path, previousAction = null) {
    const startedAt = GLib.get_monotonic_time();
    try {
        const reply = await callLogind(
            'GetAll',
            new GLib.Variant('(s)', ['org.freedesktop.login1.Session']),
            new GLib.VariantType('(a{sv})'),
            700,
            path,
            'org.freedesktop.DBus.Properties'
        );
        const properties = reply.deep_unpack()[0];
        debug(`logind discovery session properties: ok in ${elapsedMs(startedAt)} ms`);
        return properties && typeof properties === 'object' ? properties : null;
    } catch (error) {
        debug(formatDiscoveryDiagnostic('session properties', error, elapsedMs(startedAt)));
        return previousAction ? {
            Type: previousAction.type,
            Class: previousAction.class,
            Remote: previousAction.remote
        } : null;
    }
}

async function getSwitchUserActions(confirmSwitchUser = true, previousSessions = []) {
    if (!which('loginctl')) return [];
    const startedAt = GLib.get_monotonic_time();
    try {
        const reply = await callLogind('ListSessions', null, new GLib.VariantType('(a(susso))'), 900);
        const sessions = reply.deep_unpack()[0];
        const currentSessionId = GLib.getenv('XDG_SESSION_ID') || '';
        const currentUser = GLib.get_user_name();
        const candidates = [];
        const preserved = [];
        const eligible = sessions.filter(([id, _uid, user, seat]) => seat && user !== currentUser && id !== currentSessionId);

        // Bound concurrent property requests so a host with many sessions does
        // not flood logind or serialize a long sequence of round trips.
        const previousById = new Map(previousSessions.map(action => [action.id, action]));
        const results = new Array(eligible.length);
        let cursor = 0;
        const worker = async () => {
            while (cursor < eligible.length) {
                const index = cursor++;
                const [id, _uid, user, seat, path] = eligible[index];
                const previousAction = previousById.get(`switch-user-${id}`) ?? null;
                const properties = await getSessionProperties(path, previousAction);
                results[index] = {id, user, seat, properties, previousAction};
            }
        };
        await Promise.all(Array.from({length: Math.min(4, eligible.length)}, () => worker()));
        for (const result of results) {
            if (!result.properties) {
                if (result.previousAction) preserved.push(result.previousAction);
                continue;
            }
            candidates.push({
                id: result.id,
                user: result.user,
                seat: result.seat,
                type: result.properties.Type,
                class: result.properties.Class,
                remote: result.properties.Remote
            });
        }
        debug(`logind discovery ListSessions: ok in ${elapsedMs(startedAt)} ms`);
        const discovered = buildSwitchUserActions(candidates, currentUser, currentSessionId, confirmSwitchUser);
        const discoveredIds = new Set(discovered.map(action => action.id));
        return [...discovered, ...preserved.filter(action => !discoveredIds.has(action.id))];
    } catch (error) {
        debug(formatDiscoveryDiagnostic('ListSessions', error, elapsedMs(startedAt)));
        return null;
    }
}

async function getCapability(method) {
    const startedAt = GLib.get_monotonic_time();
    try {
        const reply = await callLogind(method, null, new GLib.VariantType('(s)'), 1200);
        const available = isHibernateCapabilityAvailable(reply.deep_unpack()[0]);
        debug(`logind discovery ${method}: ${available ? 'available' : 'unavailable'} in ${elapsedMs(startedAt)} ms`);
        return available;
    } catch (error) {
        debug(formatDiscoveryDiagnostic(method, error, elapsedMs(startedAt)));
        return null;
    }
}

/** Discover optional logind actions without blocking GNOME Shell's main loop. */
export async function discoverDynamicActions(settings = null, previous = null) {
    const confirmSwitchUser = settings ? settings.get_boolean('confirm-switch-user') : true;
    const previousSessions = (previous?.session ?? []).map(action => ({...action, destructive: confirmSwitchUser !== false}));
    const discoveredSessions = which('loginctl') ? await getSwitchUserActions(confirmSwitchUser, previousSessions) : [];
    const session = discoveredSessions ?? previousSessions;
    const power = [];
    if (which('systemctl')) {
        const [hibernate, hybridSleep] = await Promise.all([
            getCapability('CanHibernate'),
            getCapability('CanHybridSleep')
        ]);
        if (hibernate === true) power.push({id: 'hibernate', label: 'Hibernate', icon: 'system-suspend-hibernate-symbolic', cmd: ['systemctl', 'hibernate'], destructive: true, key: 'h'});
        else if (hibernate === null) {
            const lastKnown = previous?.power?.find(action => action.id === 'hibernate');
            if (lastKnown) power.push(lastKnown);
        }
        if (hybridSleep === true) power.push({id: 'hybrid-sleep', label: 'Hybrid Sleep', icon: 'system-suspend-hibernate-symbolic', cmd: ['systemctl', 'hybrid-sleep'], destructive: true, key: 'y'});
        else if (hybridSleep === null) {
            const lastKnown = previous?.power?.find(action => action.id === 'hybrid-sleep');
            if (lastKnown) power.push(lastKnown);
        }
    }
    return {session, power};
}

export function setCachedDynamicActions(actions) {
    dynamicActionCache.set(actions);
}

export function getCachedDynamicActions() {
    return dynamicActionCache.get() ?? dynamicActionCache.getLastKnown();
}

export function getActions(settings = null) {
    const session = [];
    const power = [];
    if (which('loginctl')) {
        session.push({id: 'lock', label: 'Lock', icon: 'system-lock-screen-symbolic', cmd: ['loginctl', 'lock-session'], destructive: false, key: 'l'});
        session.push({id: 'lock-suspend', label: 'Lock & Suspend', icon: 'system-lock-screen-symbolic', cmd: ['loginctl', 'lock-session'], destructive: false, key: 'c'});
    }
    if (which('gnome-session-quit')) {
        session.push({id: 'logout', label: 'Log out', icon: 'system-log-out-symbolic', cmd: ['gnome-session-quit', '--logout', '--no-prompt'], destructive: true, key: 'o'});
    }
    if (which('systemctl')) {
        power.push({id: 'suspend', label: 'Suspend', icon: 'weather-clear-night-symbolic', cmd: ['systemctl', 'suspend'], destructive: false, key: 's'});
        power.push({id: 'reboot', label: 'Reboot', icon: 'system-reboot-symbolic', cmd: ['systemctl', 'reboot'], destructive: true, key: 'r'});
        power.push({id: 'shutdown', label: 'Shutdown', icon: 'system-shutdown-symbolic', cmd: ['systemctl', 'poweroff'], destructive: true, key: 'p'});
    }
    const dynamic = getCachedDynamicActions() ?? {session: [], power: []};
    const merged = mergeActions({session, power}, dynamic);
    let custom = [];
    if (settings) {
        try {
            custom = parseCustomActions(settings.get_string('custom-actions'));
        } catch (e) {
            logError(e, 'material-system-actions: invalid custom-actions setting');
        }
    }
    const discovered = [...merged.session, ...merged.power, ...custom];
    const ordered = applyActionPreferences(discovered, settings);
    const hiddenIds = settings ? settings.get_strv('hidden-actions') : [];
    const allHidden = areAllActionsHidden(
        discovered.map(action => action.id),
        hiddenIds
    );
    const sessionIds = new Set(merged.session.map(action => action.id));
    const powerIds = new Set(merged.power.map(action => action.id));
    const customIds = new Set(custom.map(action => action.id));
    return {
        session: ordered.filter(action => sessionIds.has(action.id)),
        power: ordered.filter(action => powerIds.has(action.id) || customIds.has(action.id)),
        custom: ordered.filter(action => customIds.has(action.id)),
        all: ordered,
        allHidden
    };
}

export function getUptime() {
    try {
        const [ok, bytes] = GLib.file_get_contents('/proc/uptime');
        if (!ok) return '?';
        const text = new TextDecoder().decode(bytes);
        const secs = Math.floor(parseFloat(text.split(' ')[0]));
        const d = Math.floor(secs / 86400);
        const h = Math.floor((secs % 86400) / 3600);
        const m = Math.floor((secs % 3600) / 60);
        if (d) return `${d}d ${h}h`;
        if (h) return `${h}h ${m}m`;
        return `${m}m`;
    } catch (_e) {
        return '?';
    }
}

export {spawnCommand} from './process.js';
