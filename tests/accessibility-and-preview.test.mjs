// SPDX-License-Identifier: GPL-2.0-or-later

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const layouts = ['card', 'list', 'split', 'grid', 'radial', 'bento', 'tui', 'dock', 'tiles', 'halo', 'capsule', 'circles', 'avatar', 'pill', 'banner'];

test('base navigation gives action controls an accessible name', () => {
    const base = source('../lib/layouts/base.js');
    assert.match(base, /registerNav\(widget, action = null\)/);
    assert.match(base, /widget\.accessible_name\s*=\s*action\.label/);
});

test('every layout registers its action controls with the shared navigation helper', () => {
    for (const layout of layouts) {
        const code = source(`../lib/layouts/${layout}.js`);
        assert.match(code, /registerNav\(/, `${layout} has no registered navigation controls`);
        assert.match(code, /registerNav\(\w+,\s*(?:action|a|this\._destructive\[0\]|\{label:\s*'Cancel'\})\)/, `${layout} does not pass action labels to the accessibility helper`);
    }
});

test('all layouts delegate action activation to the shared confirmation and preview guard', () => {
    for (const layout of layouts) {
        const code = source(`../lib/layouts/${layout}.js`);
        assert.match(code, /this\.trigger\(/, `${layout} bypasses the shared action dispatcher`);
        assert.doesNotMatch(code, /this\._run\(/, `${layout} runs a command directly`);
    }
});

test('destructive confirmation buttons have explicit accessible names', () => {
    const base = source('../lib/layouts/base.js');
    const confirmation = source('../lib/confirmation-overlay.js');
    assert.ok(base.includes("cancelAccessibleName: 'Cancel ' + actionLabel"));
    assert.ok(base.includes("confirmAccessibleName: 'Confirm ' + actionLabel"));
    assert.ok(base.includes("cancelAccessibleName: 'Cancel suspend'"));
    assert.ok(base.includes("confirmAccessibleName: 'Force suspend despite sleep inhibitors'"));
    assert.ok(confirmation.includes('accessible_name: cancelAccessibleName'));
    assert.ok(confirmation.includes('accessible_name: confirmAccessibleName'));
});

test('preview mode exits before any action can run', () => {
    const base = source('../lib/layouts/base.js');
    const trigger = base.slice(base.indexOf('    trigger(action) {'), base.indexOf('    _querySleepInhibitors()'));
    assert.match(trigger, /if \(this\.dialog\._previewMode\)\s*\{\s*this\.dialog\.close\(\);\s*return;/);
    assert.ok(trigger.indexOf('_previewMode') < trigger.indexOf('this._run('));
});

test('focus and pressed states share one transition duration and replace stale timers', () => {
    const base = source('../lib/layouts/base.js');
    const dialog = source('../lib/dialog.js');
    const timing = source('../lib/interaction-timing.js');
    const stylesheet = source('../stylesheet.css');

    assert.ok(timing.includes('INTERACTION_STATE_DURATION_MS = 300'));
    assert.ok(base.includes('widget._saPressedTimeoutId'));
    assert.ok(base.includes('GLib.source_remove(previousTimeout)'));
    assert.ok(base.includes('this._setPressedState(widget, true, INTERACTION_STATE_DURATION_MS)'));
    assert.ok(base.includes('this._setPressedState(widget, false)'));
    assert.ok(base.includes("widget.connect('destroy', () => this._setPressedState(widget, false))"));
    assert.ok(dialog.includes('--sa-state-transition-duration: ${stateDuration}ms;'));
    assert.ok(stylesheet.includes('transition-duration: var(--sa-state-transition-duration, 300ms);'));
});

test('Preferences displays and refreshes the all-actions-hidden warning', () => {
    const prefs = source('../prefs.js');
    assert.ok(prefs.includes('All actions are hidden'));
    assert.ok(prefs.includes('areAllActionsHidden(order, hidden)'));
    assert.ok(prefs.includes('changed::hidden-actions'));
});

test('Preferences exposes the switch-user confirmation setting', () => {
    const prefs = source('../prefs.js');
    assert.ok(prefs.includes('Confirm before switching users'));
    assert.ok(prefs.includes("settings.get_boolean('confirm-switch-user')"));
    assert.ok(prefs.includes("settings.set_boolean('confirm-switch-user'"));
});

test('dialog shows a Preferences recovery state when every available action is hidden', () => {
    const actions = source('../lib/actions.js');
    const dialog = source('../lib/dialog.js');
    const stylesheet = source('../stylesheet.css');
    assert.ok(actions.includes('const allHidden = areAllActionsHidden'));
    assert.ok(dialog.includes('this._actions.allHidden ? this._buildEmptyState() : this._style.buildUI()'));
    assert.ok(dialog.includes('No actions are visible'));
    assert.ok(dialog.includes('Open Preferences and enable at least one action under System actions.'));
    assert.ok(dialog.includes('Clutter.KEY_Escape'));
    assert.ok(stylesheet.includes('.sa-empty-state'));
});

test('status-header density is shared and scoped to layouts that render the header', () => {
    const base = source('../lib/layouts/base.js');
    const prefs = source('../prefs.js');
    const stylesheet = source('../stylesheet.css');
    const helper = source('../lib/status-header.js');
    assert.ok(helper.includes("['comfortable', 'compact']"));
    assert.ok(base.includes("normalizeStatusHeaderDensity(this.dialog._settings.get_string('status-header-density'))"));
    assert.ok(prefs.includes("settings.set_string('status-header-density'"));
    assert.ok(stylesheet.includes('.sa-shared-status-header.sa-status-header-compact'));
});

test('preview mode is visible, announced, and remains non-executing', () => {
    const dialog = source('../lib/dialog.js');
    const base = source('../lib/layouts/base.js');
    const stylesheet = source('../stylesheet.css');
    assert.ok(dialog.includes('PREVIEW · actions are disabled'));
    assert.ok(dialog.includes("accessible_description = 'Preview mode. Actions are disabled and will not execute.'"));
    assert.ok(stylesheet.includes('.sa-preview-banner'));
    assert.ok(base.includes('if (this.dialog._previewMode)'));
});

test('destructive confirmation and inhibitor warnings expose accessible consequences', () => {
    const base = source('../lib/layouts/base.js');
    const confirmation = source('../lib/confirmation-overlay.js');
    assert.ok(base.includes('accessibleDescription: consequence'));
    assert.ok(base.includes("cancelAccessibleDescription: 'Cancel ' + actionLabel + '; no action will be taken.'"));
    assert.ok(base.includes('Force the computer to suspend even though applications are blocking sleep.'));
    assert.ok(confirmation.includes('root.accessible_description = accessibleDescription'));
    assert.ok(confirmation.includes('detailsBox.accessible_description = detailsAccessibleDescription'));
    assert.ok(confirmation.includes('confirmAccessibleDescription'));
});

test('confirmation overlays relayout and reposition after replacing the action sheet', () => {
    const base = source('../lib/layouts/base.js');
    const confirmation = source('../lib/confirmation-overlay.js');
    assert.ok(base.includes('overlay.queue_relayout()'));
    assert.ok(base.includes('this.dialog._applyPosition()'));
    assert.ok(base.includes('raiseActorAboveSiblings(component.root)'));
    assert.ok(confirmation.includes('x_align: Clutter.ActorAlign.CENTER'));
    assert.ok(confirmation.includes('y_align: Clutter.ActorAlign.CENTER'));
});

test('confirmation button accessibility descriptions are assigned compatibly', () => {
    const confirmation = source('../lib/confirmation-overlay.js');
    assert.doesNotMatch(confirmation, /accessible_description: cancelAccessibleDescription/);
    assert.doesNotMatch(confirmation, /accessible_description: confirmAccessibleDescription/);
    assert.ok(confirmation.includes('cancelButton.accessible_description = cancelAccessibleDescription'));
    assert.ok(confirmation.includes('confirmButton.accessible_description = confirmAccessibleDescription'));
});

test('initial focus prefers the configured visible action and safely falls back', () => {
    const helper = source('../lib/focus-preferences.js');
    const base = source('../lib/layouts/base.js');
    const prefs = source('../prefs.js');
    assert.ok(helper.includes('selectInitialFocusWidget'));
    assert.ok(base.includes('selectInitialFocusWidget(this._navWidgets, preferredId)'));
    assert.ok(prefs.includes("settings.get_string('default-focused-action')"));
});

test('action buttons expose labels and destructive confirmation context to assistive technology', () => {
    const base = source('../lib/layouts/base.js');
    assert.ok(base.includes('widget.accessible_name = action.label'));
    assert.ok(base.includes('widget.accessible_description ='));
    assert.ok(base.includes('is a destructive action and requires confirmation.'));
});

test('destructive action widgets receive the shared error tier across layouts', () => {
    const base = source('../lib/layouts/base.js');
    const stylesheet = source('../stylesheet.css');
    assert.ok(base.includes("widget.add_style_class_name('sa-tier-error')"));
    assert.ok(stylesheet.includes('.sa-tui-row.sa-tier-error'));
    assert.ok(stylesheet.includes('.sa-layout-card .sa-card-action.sa-tier-error'));
    assert.ok(stylesheet.includes('.sa-tile-btn.sa-tier-error'));
    assert.ok(stylesheet.includes('.sa-circle-btn.sa-tier-error'));
});

test('action execution failures use safe action-label notifications and one process path', () => {
    const base = source('../lib/layouts/base.js');
    const actions = source('../lib/actions.js');
    const process = source('../lib/process.js');
    assert.ok(base.includes('const trackedActionId = auditCustomAction ? actionId : null'));
    assert.ok(base.includes('completion = spawnCommand(cmd, actionLabel, auditCustomAction, trackedActionId)'));
    assert.ok(base.includes('this._notifyActionFailure(actionLabel, error)'));
    assert.ok(base.includes('Main.notify(notice.title, notice.message)'));
    assert.ok(base.includes("_run(action.cmd, action.label, action.id.startsWith('custom-'), action.id)"));
    assert.ok(process.includes('wait_check_async'));
    assert.ok(actions.includes("export {spawnCommand} from './process.js'"));
    assert.ok(!base.includes("cmd.join(' ')"));
});

test('power countdown is opt-in, limited to shutdown/reboot, and cancelled with its confirmation', () => {
    const base = source('../lib/layouts/base.js');
    const schema = source('../schemas/org.gnome.shell.extensions.material-system-actions.gschema.xml');
    const prefs = source('../prefs.js');
    assert.ok(schema.includes('<key name="power-countdown-enabled" type="b">'));
    assert.ok(schema.includes('<default>false</default>'));
    assert.ok(base.includes("['reboot', 'shutdown'].includes(action.id)"));
    assert.ok(base.includes("this.dialog._settings.get_boolean('power-countdown-enabled')"));
    assert.ok(base.includes('state.countdownSourceId'));
    assert.ok(base.includes('GLib.source_remove(state.countdownSourceId)'));
    assert.ok(base.includes("this.dialog.connect('closed', () => cleanup(false))"));
    assert.ok(prefs.includes('Countdown before shutdown or reboot'));
});

test('confirmation restores focus to the originating action when it remains available', () => {
    const base = source('../lib/layouts/base.js');
    assert.ok(base.includes('this._navWidgets.find(widget => widget._saActionId === action.id)'));
    assert.ok(base.includes('this._navWidgets.find(widget => widget._saActionId === action?.id)'));
    assert.ok(base.includes('originWidget.get_stage() === global.stage'));
    assert.ok(base.includes('originWidget.grab_key_focus()'));
    assert.ok(base.includes('this._focusedIdx = this._navWidgets.indexOf(originWidget)'));
    assert.equal((base.match(/this\._restoreFocus\(originWidget\)/g) ?? []).length, 1);
    assert.ok(base.includes('this.grabInitialFocus();'));
});

test('reduced-motion setting disables decorative CSS transitions without changing interaction paths', () => {
    const dialog = source('../lib/dialog.js');
    const base = source('../lib/layouts/base.js');
    assert.ok(dialog.includes('St.Settings.get().enable_animations'));
    assert.ok(dialog.includes('getStateTransitionDuration'));
    assert.ok(base.includes('trigger(action)'));
    assert.ok(base.includes('_confirmThenRun(action)'));
});
