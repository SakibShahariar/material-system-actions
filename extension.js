// SPDX-License-Identifier: GPL-2.0-or-later

import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {SystemActionsDialog} from './lib/dialog.js';
import {cleanupProcesses} from './lib/process.js';
import {runningIndicator} from './lib/running-indicator.js';
import {discoverDynamicActions, getCachedDynamicActions, setCachedDynamicActions} from './lib/actions.js';
import {STYLES, DEFAULT_STYLE} from './lib/layouts/registry.js';

const DBUS_NAME = 'org.gnome.Shell.Extensions.MaterialSystemActions';
const DBUS_PATH = '/org/gnome/Shell/Extensions/MaterialSystemActions';
const DBUS_XML = `<node><interface name="org.gnome.Shell.Extensions.MaterialSystemActions"><method name="Open"/><method name="Close"/><method name="Toggle"/><method name="Preview"><arg name="style" type="s" direction="in"/></method><method name="GetStatus"><arg name="version" type="s" direction="out"/><arg name="layout" type="s" direction="out"/><arg name="preview" type="b" direction="out"/></method></interface></node>`;

export default class MaterialSystemActionsExtension extends Extension {
    enable() {
        this._dynamicActionsDisabled = false;
        this._settings = this.getSettings();
        this._dynamicActionsGeneration = 0;
        this._dynamicActionsDisabled = false;
        // Warm optional logind discovery at idle, then refresh before the
        // cache TTL expires. Keep the last successful result on refresh errors.
        this._dynamicActionsWarmupId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._dynamicActionsWarmupId = 0;
            this._refreshDynamicActions();
            return GLib.SOURCE_REMOVE;
        });
        this._dynamicActionsRefreshId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 45, () => {
            this._refreshDynamicActions();
            return GLib.SOURCE_CONTINUE;
        });
        this._dynamicActionsSettingsSignalId = this._settings.connect('changed::confirm-switch-user', () => this._refreshDynamicActions());
        this._dialog = null;
        this._dbusObject = null;
        this._dbusOwnerId = Gio.bus_own_name(
            Gio.BusType.SESSION,
            DBUS_NAME,
            Gio.BusNameOwnerFlags.NONE,
            connection => {
                this._dbusObject = Gio.DBusExportedObject.wrapJSObject(DBUS_XML, {
                    Open: () => this._open(),
                    Close: () => this._close(),
                    Toggle: () => this._toggle(),
                    Preview: style => this._preview(style),
                    GetStatus: () => this._getStatus()
                });
                this._dbusObject.export(connection, DBUS_PATH);
            },
            () => {},
            () => log('material-system-actions: could not own D-Bus session name')
        );

        Main.wm.addKeybinding('toggle-system-actions', this._settings, Meta.KeyBindingFlags.NONE, Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, () => this._toggle());
    }

    disable() {
        this._dynamicActionsDisabled = true;
        this._dynamicActionsGeneration++;
        if (this._dynamicActionsWarmupId) {
            GLib.source_remove(this._dynamicActionsWarmupId);
            this._dynamicActionsWarmupId = 0;
        }
        if (this._dynamicActionsRefreshId) {
            GLib.source_remove(this._dynamicActionsRefreshId);
            this._dynamicActionsRefreshId = 0;
        }
        if (this._dynamicActionsSettingsSignalId) {
            this._settings.disconnect(this._dynamicActionsSettingsSignalId);
            this._dynamicActionsSettingsSignalId = 0;
        }
        Main.wm.removeKeybinding('toggle-system-actions');
        this._close();
        cleanupProcesses();
        runningIndicator.clear();
        this._dbusObject?.unexport();
        this._dbusObject = null;
        if (this._dbusOwnerId) {
            Gio.bus_unown_name(this._dbusOwnerId);
            this._dbusOwnerId = 0;
        }
        this._settings = null;
    }

    _refreshDynamicActions() {
        if (this._dynamicActionsDisabled || !this._settings) return;
        const generation = ++this._dynamicActionsGeneration;
        const settings = this._settings;
        const previous = getCachedDynamicActions();
        Promise.resolve()
            .then(() => discoverDynamicActions(settings, previous))
            .then(actions => {
                // A slower earlier refresh must never replace a newer snapshot.
                if (this._dynamicActionsDisabled || generation !== this._dynamicActionsGeneration) return;
                if (!actions || !Array.isArray(actions.session) || !Array.isArray(actions.power)) {
                    throw new Error('Dynamic action discovery returned an invalid result.');
                }
                setCachedDynamicActions(actions);
            })
            .catch(error => {
                if (!this._dynamicActionsDisabled && generation === this._dynamicActionsGeneration)
                    log('material-system-actions: dynamic action refresh failed: ' + error.message);
            });
    }

    _getStatus() {
        const configuredStyle = this._settings.get_string('style') || DEFAULT_STYLE;
        const activeStyle = this._dialog?._styleName ?? (STYLES[configuredStyle] ? configuredStyle : DEFAULT_STYLE);
        return new GLib.Variant('(ssb)', [String(this.metadata?.version ?? 'unreleased'), activeStyle, Boolean(this._dialog?._previewMode)]);
    }

    _open() {
        if (this._dialog) return;
        const dialog = new SystemActionsDialog(this._settings);
        this._dialog = dialog;
        dialog.connect('closed', () => {
            if (this._dialog === dialog) this._dialog = null;
        });
        dialog.open();
    }

    _close() {
        if (!this._dialog) return;
        const dialog = this._dialog;
        this._dialog = null;
        dialog.close();
    }

    _preview(styleName) {
        this._close();
        const dialog = new SystemActionsDialog(this._settings, styleName, true);
        this._dialog = dialog;
        dialog.connect('closed', () => {
            if (this._dialog === dialog) this._dialog = null;
        });
        dialog.open();
    }

    _toggle() {
        if (this._dialog) this._close();
        else this._open();
    }
}
