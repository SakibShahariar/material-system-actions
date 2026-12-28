// SPDX-License-Identifier: GPL-2.0-or-later
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gdk from 'gi://Gdk?version=4.0';
import cairo from 'gi://cairo';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {getSleepInhibitors} from '../inhibitors.js';
import {getUptime, callLogind} from '../actions.js';
import {runPillPop} from '../pill-pop.js';
import {INTERACTION_STATE_DURATION_MS} from '../interaction-timing.js';
import {normalizeStatusHeaderDensity} from '../status-header.js';
import {getClockFormat} from '../clock-format.js';
import {hexToRgba, darkenHex} from '../theme-colors.js';
import {spawnCommand} from '../process.js';
import {runningIndicator} from '../running-indicator.js';
import {getActionFailureNotice} from '../action-feedback.js';
import {selectInitialFocusWidget} from '../focus-preferences.js';
import {createConfirmationOverlay} from '../confirmation-overlay.js';
import {raiseActorAboveSiblings} from '../actor-z-order.js';
import {createCountdownTick, formatPowerActionCountdown, POWER_ACTION_COUNTDOWN_SECONDS} from '../power-countdown.js';

export class BaseStyle {
    constructor(dialog, theme, actions) {
        this.dialog = dialog;
        this.theme = theme;
        this.actions = actions; // {session, power, all}
        this.position = null; // null = centered
        this._navWidgets = [];
        this._focusedIdx = 0;
        this._keyMap = Object.fromEntries(this.actions.all.filter(a => typeof a.key === 'string' && a.key.length === 1).map(a => [a.key, a]));
        this._confirmation = null;
        this._runTimeoutId = 0;
        this._tickId = 0;
    }

    // St does not clip a child icon to a parent's border-radius, so render a
    // circular PNG once per source/size and reuse it for every layout.
    _circularAvatarPath(path, size) {
        const hash = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, path, -1).slice(0, 16);
        const dir = GLib.build_filenamev([GLib.get_user_cache_dir(), 'material-system-actions']);
        GLib.mkdir_with_parents(dir, 0o700);
        const output = GLib.build_filenamev([dir, `avatar-${size}-${hash}.png`]);
        const pixbuf = GdkPixbuf.Pixbuf.new_from_file_at_scale(path, size, size, true);
        const surface = new cairo.ImageSurface(cairo.Format.ARGB32, size, size);
        const context = new cairo.Context(surface);
        context.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
        context.clip();
        Gdk.cairo_set_source_pixbuf(context, pixbuf, 0, 0);
        context.paint();
        surface.writeToPNG(output);
        return output;
    }

    // Real account avatar when available, initials otherwise. Shared by all
    // layouts so the user's account picture is used consistently.
    _buildAvatar(size, extraStyle = '') {
        const user = GLib.get_user_name() || 'U';
        const style = `width: ${size}px; height: ${size}px; min-width: ${size}px; min-height: ${size}px; ${extraStyle}`;
        const paths = [GLib.build_filenamev(['/var', 'lib', 'AccountsService', 'icons', user]), GLib.build_filenamev([GLib.get_home_dir(), '.face'])];
        for (const path of paths) {
            try {
                const file = Gio.File.new_for_path(path);
                if (!file.query_exists(null)) continue;
                let iconFile = file;
                try {
                    iconFile = Gio.File.new_for_path(this._circularAvatarPath(path, size));
                } catch (_e) {
                    // If clipping fails, still show the real account picture.
                }
                const avatar = new St.Bin({style_class: 'sa-avatar sa-avatar-image', style});
                avatar.set_child(
                    new St.Icon({
                        gicon: Gio.FileIcon.new(iconFile),
                        icon_size: size
                    })
                );
                return avatar;
            } catch (_e) {
                // Try the next source, then fall back to initials.
            }
        }
        return new St.Label({
            text: user.slice(0, 2).toUpperCase(),
            style_class: 'sa-avatar',
            style,
            x_align: Clutter.ActorAlign.CENTER
        });
    }

    // Shared lifecycle for status refreshes used by several layouts.
    startTicker(callback, intervalSeconds = 1) {
        this.stopTicker();
        this._tickId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, intervalSeconds, () => {
            callback();
            return GLib.SOURCE_CONTINUE;
        });
        this.dialog.connect('closed', () => this.stopTicker());
    }

    stopTicker() {
        if (!this._tickId) return;
        GLib.source_remove(this._tickId);
        this._tickId = 0;
    }

    // Format the time-of-day portion of the status clock. Reads the setting on
    // every tick so an open popup picks up a format change automatically.
    formatClock(dateTime, options = {}) {
        const setting = this.dialog._settings.get_string('clock-format');
        return dateTime.format(getClockFormat(setting, options)) ?? '';
    }

    buildSharedStatusHeader(vertical = false) {
        const density = normalizeStatusHeaderDensity(this.dialog._settings.get_string('status-header-density'));
        const header = new St.BoxLayout({
            orientation: vertical ? Clutter.Orientation.VERTICAL : Clutter.Orientation.HORIZONTAL,
            style_class: `sa-shared-status-header ${vertical ? 'sa-status-header-vertical' : 'sa-status-header-horizontal'} sa-status-header-${density}`,
            x_align: Clutter.ActorAlign.FILL
        });
        const user = new St.Label({
            text: vertical ? (GLib.get_user_name() || 'U').slice(0, 2).toUpperCase() : GLib.get_user_name() || 'User',
            style_class: 'sa-muted sa-status-user',
            x_expand: !vertical,
            x_align: vertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START
        });
        const clock = new St.Label({style_class: 'sa-status-clock', x_align: vertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END});
        const details = new St.Label({style_class: 'sa-muted sa-status-detail', x_align: vertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END});
        header.add_child(user);
        header.add_child(clock);
        header.add_child(details);
        const refresh = () => {
            const now = GLib.DateTime.new_now_local();
            clock.text = this.formatClock(now);
            details.text = vertical ? 'up ' + getUptime() : (now.format('%a %d %b') ?? '') + ' · up ' + getUptime();
        };
        refresh();
        this.startTicker(refresh);
        return this.bindStatusWidget(header);
    }
    bindStatusWidget(widget) {
        const settings = this.dialog._settings;
        const update = () => {
            widget.visible = settings.get_boolean('show-status-header');
        };
        update();
        const signalId = settings.connect('changed::show-status-header', update);
        this.dialog.connect('closed', () => {
            try {
                settings.disconnect(signalId);
            } catch (_e) {}
        });
        return widget;
    }

    // To override
    buildUI() {
        return new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
    }

    // Tint the background and foreground on keyboard focus. Shared by layout
    // buttons (registerNav) and confirmation buttons, which are built outside
    // the normal nav flow. Inline styles win over the shell theme's :hover and
    // :focus rules; each widget's own inline style is restored on focus-out.
    bindFocusStyle(widget) {
        if (!widget || widget._saFocusBound) return widget;
        widget._saFocusBound = true;
        const focusBg = hexToRgba(this.theme?.primary || '#b0c6ff', 0.6);
        // Keep the on_primary hue but darken it so it clears AA contrast
        // (~4.9:1) against the translucent blurred tint.
        const focusFg = darkenHex(this.theme?.on_primary || '#561d27', 0.3);
        widget.connect('key-focus-in', () => {
            widget.add_style_class_name('sa-focus-ring');
            try {
                const base = widget._saBaseStyle ?? widget.get_style?.() ?? '';
                widget._saBaseStyle = base;
                widget.set_style(`${base} background-color: ${focusBg}; color: ${focusFg}; font-weight: bold;`.trim());
            } catch (_e) {}
        });
        widget.connect('key-focus-out', () => {
            widget.remove_style_class_name('sa-focus-ring');
            try {
                if (widget._saBaseStyle !== undefined) widget.set_style(widget._saBaseStyle);
            } catch (_e) {}
        });
        return widget;
    }

    registerNav(widget, action = null) {
        if (!widget) return widget;

        // Icon-only layouts must expose the action's human-readable name to
        // assistive technology, not just its symbolic icon.
        if (action?.label) {
            try {
                widget.accessible_name = action.label;
            } catch (_e) {}
        }
        if (action?.destructive) {
            try {
                widget.add_style_class_name('sa-tier-error');
                widget.accessible_description = `${action.label} is a destructive action and requires confirmation.`;
            } catch (_e) {}
        }

        if (action?.id) widget._saActionId = action.id;
        if (!this._navWidgets.includes(widget)) this._navWidgets.push(widget);

        // Keep interaction states consistent across every layout.  St exposes
        // focus/active pseudo-classes, but explicit state classes give us a
        // stable visual contract across Shell releases and make the pressed
        // state distinct from keyboard focus.
        if (!widget._saInteractionBound) {
            widget._saInteractionBound = true;
            this.bindFocusStyle(widget);
            widget.connect('button-press-event', () => {
                this._setPressedState(widget, true);
                this._pillPop(widget);
                return Clutter.EVENT_PROPAGATE;
            });
            widget.connect('button-release-event', () => {
                this._setPressedState(widget, false);
                return Clutter.EVENT_PROPAGATE;
            });
            widget.connect('destroy', () => this._setPressedState(widget, false));
        }
        return widget;
    }

    _setPressedState(widget, pressed, timeoutMs = 0) {
        if (!widget) return;

        const previousTimeout = widget._saPressedTimeoutId ?? 0;
        if (previousTimeout) {
            try {
                GLib.source_remove(previousTimeout);
            } catch (_e) {}
            widget._saPressedTimeoutId = 0;
        }

        if (!pressed) {
            try {
                widget.remove_style_class_name('sa-pressed');
            } catch (_e) {}
            return;
        }

        try {
            widget.add_style_class_name('sa-pressed');
        } catch (_e) {
            return;
        }
        if (timeoutMs <= 0) return;

        widget._saPressedTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, timeoutMs, () => {
            widget._saPressedTimeoutId = 0;
            try {
                widget.remove_style_class_name('sa-pressed');
            } catch (_e) {}
            return GLib.SOURCE_REMOVE;
        });
    }

    pressFlash(widget) {
        if (!widget) return;
        this._setPressedState(widget, true, INTERACTION_STATE_DURATION_MS);
        this._pillPop(widget);
    }

    // Mirrors the theme's @keyframes pill-pop spring (0.94 -> 1.08 -> 0.96
    // -> 1.03 -> 1.0, ~600ms) on a center pivot, as St has no CSS keyframes.
    _pillPop(widget) {
        if (!widget || typeof widget.ease !== 'function') return;
        try {
            widget.pivot_point = {x: 0.5, y: 0.5};
        } catch (_e) {}
        const keyframes = [
            [0.94, 150, Clutter.AnimationMode.EASE_OUT_QUAD],
            [1.08, 180, Clutter.AnimationMode.EASE_OUT_QUAD],
            [0.96, 120, Clutter.AnimationMode.EASE_OUT_QUAD],
            [1.03, 90, Clutter.AnimationMode.EASE_OUT_QUAD],
            [1.0, 60, Clutter.AnimationMode.EASE_OUT_QUAD]
        ];
        runPillPop(widget, keyframes).catch(() => {});
    }

    moveNav(delta) {
        if (!this._navWidgets.length) return false;
        const focused = global.stage.get_key_focus();
        let idx = this._navWidgets.indexOf(focused);
        if (idx === -1) idx = this._focusedIdx;
        else this._focusedIdx = idx;
        idx = (((idx + delta) % this._navWidgets.length) + this._navWidgets.length) % this._navWidgets.length;
        this._focusedIdx = idx;
        const w = this._navWidgets[idx];
        if (w) {
            try {
                w.grab_key_focus();
            } catch (_e) {
                w.grab_focus?.();
            }
            return true;
        }
        return false;
    }

    _restoreFocus(originWidget) {
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            if (originWidget && this._navWidgets.includes(originWidget)) {
                try {
                    if (originWidget.get_stage() === global.stage) {
                        originWidget.grab_key_focus();
                        this._focusedIdx = this._navWidgets.indexOf(originWidget);
                        return GLib.SOURCE_REMOVE;
                    }
                } catch (_e) {}
            }
            this.grabInitialFocus();
            return GLib.SOURCE_REMOVE;
        });
    }

    grabInitialFocus() {
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            const preferredId = this.dialog?._settings?.get_string('default-focused-action') ?? 'auto';
            const target = selectInitialFocusWidget(this._navWidgets, preferredId);
            if (target) {
                try {
                    target.grab_key_focus();
                } catch (_e) {
                    target.grab_focus?.();
                }
                this._focusedIdx = this._navWidgets.indexOf(target);
            } else {
                // fallback: find first can_focus Button inside dialog
                const root = this.dialog?.contentLayout;
                if (root) {
                    const found = this._findFocusable(root);
                    if (found)
                        try {
                            found.grab_key_focus();
                        } catch (_e) {
                            found.grab_focus?.();
                        }
                }
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    _findFocusable(actor) {
        if (actor.can_focus) return actor;
        if (actor.get_children) {
            for (const c of actor.get_children()) {
                const f = this._findFocusable(c);
                if (f) return f;
            }
        }
        return null;
    }

    /** Called by dialog before generic handling. Return true if consumed. */
    onKeyPress(_sym, _keyval) {
        return false;
    }

    actionTier(action) {
        if (action.destructive) return 'error';
        if (action.id === 'lock') return 'primary';
        return 'secondary';
    }

    trigger(action) {
        if (this.dialog._previewMode) {
            this.dialog.close();
            return;
        }
        if (!action) {
            this.dialog.close();
            return;
        }
        if (action.id === 'lock-suspend' || action.id === 'suspend') {
            // Query logind asynchronously: inhibitor checks must never freeze
            // the popup or the Shell's input/render loop.
            if (this._sleepCheckInFlight) return;
            this._sleepCheckInFlight = true;
            const checkingDialog = this.dialog;
            this._sleepCheckDialog = checkingDialog;
            checkingDialog.connect('closed', () => {
                if (this._sleepCheckDialog === checkingDialog) {
                    this._sleepCheckDialog = null;
                    this._sleepCheckInFlight = false;
                }
            });
            this._querySleepInhibitors()
                .then(inhibitors => {
                    if (this._sleepCheckDialog !== checkingDialog) return;
                    this._sleepCheckDialog = null;
                    this._sleepCheckInFlight = false;
                    if (inhibitors.length) {
                        this._confirmSuspendWithInhibitors(inhibitors, action);
                    } else if (action.id === 'lock-suspend') {
                        this._runLockThenSuspend(action);
                    } else {
                        this._run(action.cmd, action.label, false, action.id);
                    }
                })
                .catch(error => {
                    if (this._sleepCheckDialog !== checkingDialog) return;
                    this._sleepCheckDialog = null;
                    this._sleepCheckInFlight = false;
                    logError(error, 'material-system-actions: could not query sleep inhibitors');
                    if (action.id === 'lock-suspend') this._runLockThenSuspend(action);
                    else this._run(action.cmd, action.label, false, action.id);
                });
            return;
        }
        if (action.destructive) {
            this._confirmThenRun(action);
            return;
        }
        this._run(action.cmd, action.label, action.id.startsWith('custom-'), action.id);
    }

    _runLockThenSuspend(action, force = false) {
        let locking;
        try {
            locking = spawnCommand(['loginctl', 'lock-session'], 'Lock');
        } catch (error) {
            this._notifyActionFailure('Lock', error);
            return false;
        }
        locking
            .then(locked => {
                // A cancelled wait is not proof that the lock command succeeded.
                if (!locked) return;
                this._run(force ? ['systemctl', '--ignore-inhibitors', 'suspend'] : ['systemctl', 'suspend'], action.label);
            })
            .catch(error => this._notifyActionFailure('Lock', error));
        return true;
    }

    async _querySleepInhibitors() {
        const reply = await callLogind(
            'ListInhibitors',
            null,
            new GLib.VariantType('(a(ssssuu))'),
            1200
        );
        return getSleepInhibitors(reply.deep_unpack()[0]);
    }

    _showConfirmation(options) {
        if (this._confirmation) return null;
        const {originWidget = global.stage.get_key_focus(), onConfirm, holdMs = 0, ...overlayOptions} = options;
        const overlay = this.dialog.contentLayout;
        // Blur my Shell creates a surface for the popup's opt-in target when
        // the popup first opens. Reuse that exact actor for the confirmation:
        // adding a second opt-in surface later depends on BMS noticing a size
        // change, which can fail and leaves the confirmation unblurred.
        const carrier = this.bmsBlurTargets?.[0] ?? this.dialog._styleRoot;
        // Hide the whole layout root, not its children. Hiding only the
        // children leaves an empty root occupying the contentLayout's vertical
        // space, which pushes the confirmation down and leaves the dialog low
        // after Cancel.
        const previousChild = overlay.get_children()[0];
        if (previousChild) previousChild.hide();
        const previousCarrierStyle = carrier?.get_style?.() ?? null;
        if (carrier && this.transparentRoot) {
            // Radial's circular blur radius should become a panel radius while
            // a rectangular confirmation occupies the shared surface.
            const style = carrier.get_style?.() ?? '';
            carrier.set_style?.(style.replace(/border-radius:\s*999px/, 'border-radius: 20px'));
        }

        let component;
        const cleanup = (restoreFocus = true) => {
            const state = this._confirmation;
            if (!state) return;
            this._confirmation = null;
            if (state.countdownSourceId) {
                GLib.source_remove(state.countdownSourceId);
                state.countdownSourceId = 0;
            }
            if (state.closedSignalId) {
                this.dialog.disconnect(state.closedSignalId);
                state.closedSignalId = 0;
            }
            component.root.destroy();
            if (carrier) {
                // The confirmation owned the blur while it was open; hand it
                // back to the layout's surface when the action sheet returns.
                carrier.add_style_class_name('bms-popup-blur-target');
                carrier.add_style_class_name('bms-redraw-blur-instant');
                if (previousCarrierStyle !== null) {
                    try {
                        carrier.set_style(previousCarrierStyle);
                    } catch (_e) {}
                }
            }
            // Re-apply panel opacity so no-blur mode drops the handed-back
            // bms-* classes again and repaints the inline solid surface.
            this.dialog._applyPanelOpacity?.();
            if (previousChild) previousChild.show();
            // Re-center/reposition now that the full layout is visible again.
            // _applyPosition computes the position from the layout's preferred
            // size, overriding the confirmation's stale centered position.
            this.dialog._applyPosition?.();
            if (restoreFocus) this._restoreFocus(originWidget);
        };

        component = createConfirmationOverlay({
            ...overlayOptions,
            holdMs,
            onCancel: cleanup,
            onConfirm: () => {
                if (onConfirm?.(component) === true) return;
                cleanup();
            }
        });
        // Confirmation buttons are built outside registerNav, so wire the same
        // focus styling explicitly — otherwise only layout buttons get the tint.
        this.bindFocusStyle(component.cancelButton);
        this.bindFocusStyle(component.confirmButton);
        // Add directly to contentLayout, not as a child of the layout root.
        // Nesting inside the carrier made the confirmation inherit the layout's
        // position and appear low on screen.
        overlay.add_child(component.root);
        // Only one surface should be blurred at a time. Move the opt-in from
        // the layout carrier to the confirmation sheet so BMS destroys the
        // action-sheet blur and creates a single blur behind the confirmation.
        carrier?.remove_style_class_name('bms-popup-blur-target');
        carrier?.remove_style_class_name('bms-redraw-blur-instant');
        component.root.add_style_class_name('bms-popup-blur-target');
        component.root.add_style_class_name('bms-redraw-blur-instant');
        // The confirmation replaces the layout after ModalDialog.open() has
        // already calculated the dialog's allocation. Force a second layout
        // pass so the panel is visible and centered instead of retaining the
        // hidden action sheet's allocation.
        component.root.show();
        raiseActorAboveSiblings(component.root);
        overlay.queue_relayout();
        this.dialog.dialogLayout.queue_relayout();
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            if (this._confirmation) {
                overlay.queue_relayout();
                this.dialog.dialogLayout.queue_relayout();
                this.dialog._applyPosition();
                raiseActorAboveSiblings(component.root);
            }
            return GLib.SOURCE_REMOVE;
        });
        this._confirmation = {
            cleanup,
            root: component.root,
            cancelBtn: component.cancelButton,
            confirmBtn: component.confirmButton,
            countdownSourceId: 0,
            closedSignalId: 0
        };
        // Apply after _confirmation is registered so the shared surface color
        // reaches the confirmation too.
        this.dialog._applyPanelOpacity?.();
        this._confirmation.closedSignalId = this.dialog.connect('closed', () => cleanup(false));
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            try {
                component.cancelButton.grab_key_focus();
            } catch (_e) {}
            return GLib.SOURCE_REMOVE;
        });
        return this._confirmation;
    }

    _confirmSuspendWithInhibitors(inhibitors, action = null) {
        const originWidget = this._navWidgets.find(widget => widget._saActionId === action?.id) ?? global.stage.get_key_focus();
        const details = inhibitors.map(item => '• ' + item.who + ': ' + item.why + ' (' + item.mode + ')').join('\n');
        this._showConfirmation({
            originWidget,
            heading: 'Applications are inhibiting sleep',
            body: 'These applications may be preventing or delaying suspend. Forcing suspend ignores their inhibitor locks and could interrupt ongoing work.',
            details,
            detailsItems: inhibitors.map(({who, why, mode}) => ({who, why, mode})),
            rootStyle: 'spacing: 16px; min-width: 360px; max-width: 500px; padding: 26px;',
            accessibleName: 'Suspend confirmation',
            accessibleDescription: 'Applications are holding sleep inhibitors. Forcing suspend ignores those locks and could interrupt ongoing work.',
            bodyAccessibleDescription: 'These applications may be preventing or delaying suspend. Forcing suspend ignores their inhibitor locks and could interrupt ongoing work.',
            detailsAccessibleName: 'Applications holding sleep inhibitors',
            detailsAccessibleDescription: details,
            cancelLabel: 'Cancel',
            cancelAccessibleName: 'Cancel suspend',
            cancelAccessibleDescription: 'Cancel suspend and leave the applications holding inhibitors undisturbed.',
            confirmLabel: 'Force suspend',
            confirmAccessibleName: 'Force suspend despite sleep inhibitors',
            confirmAccessibleDescription: 'Force the computer to suspend even though applications are blocking sleep. This may interrupt ongoing work.',
            onConfirm: () => {
                this._runTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 150, () => {
                    this._runTimeoutId = 0;
                    if (action?.id === 'lock-suspend') this._runLockThenSuspend(action, true);
                    else this._run(['systemctl', '--ignore-inhibitors', 'suspend'], 'Force suspend');
                    return GLib.SOURCE_REMOVE;
                });
            }
        });
    }

    _confirmThenRun(action) {
        const originWidget = this._navWidgets.find(widget => widget._saActionId === action.id) ?? global.stage.get_key_focus();
        const actionLabel = action.label.toLowerCase();
        const consequence = 'This will ' + actionLabel + ' the machine now. Any unsaved work will be lost.';
        const holdEnabled = action.destructive && ['card', 'list'].includes(this.dialog._styleName) && this.dialog._settings?.get_boolean('hold-to-confirm-enabled');
        this._showConfirmation({
            holdMs: holdEnabled ? 1200 : 0,
            originWidget,
            heading: action.label + '?',
            body: consequence,
            accessibleName: 'Confirm ' + actionLabel,
            accessibleDescription: consequence,
            cancelLabel: 'Cancel',
            cancelAccessibleName: 'Cancel ' + actionLabel,
            cancelAccessibleDescription: 'Cancel ' + actionLabel + '; no action will be taken.',
            confirmLabel: action.label,
            confirmAccessibleName: 'Confirm ' + actionLabel,
            confirmAccessibleDescription: consequence,
            onConfirm: component => {
                const countdownEnabled = ['reboot', 'shutdown'].includes(action.id) && this.dialog._settings.get_boolean('power-countdown-enabled');
                if (countdownEnabled) {
                    const updateMessage = secondsRemaining => {
                        const message = formatPowerActionCountdown(action.id, secondsRemaining);
                        component.bodyLabel.text = message;
                        component.bodyLabel.accessible_description = message;
                    };
                    updateMessage(POWER_ACTION_COUNTDOWN_SECONDS);
                    component.confirmButton.reactive = false;
                    component.confirmButton.accessible_description = 'The countdown has started. Activate Cancel to abort the power action.';
                    const tick = createCountdownTick(POWER_ACTION_COUNTDOWN_SECONDS, updateMessage, () => {
                        const state = this._confirmation;
                        if (!state) return;
                        state.countdownSourceId = 0;
                        state.cleanup();
                        this._run(action.cmd, action.label, action.id.startsWith('custom-'), action.id);
                    });
                    this._confirmation.countdownSourceId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => (tick() ? GLib.SOURCE_CONTINUE : GLib.SOURCE_REMOVE));
                    return true;
                }
                this._runTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 150, () => {
                    this._runTimeoutId = 0;
                    this._run(action.cmd, action.label, action.id.startsWith('custom-'), action.id);
                    return GLib.SOURCE_REMOVE;
                });
            }
        });
    }

    handleDialogKeyPress(sym, _event) {
        if (!this._confirmation || sym !== Clutter.KEY_Escape) return false;
        this._confirmation.cleanup();
        return true;
    }

    _notifyActionFailure(actionLabel, error) {
        logError(error, `material-system-actions: ${actionLabel} failed`);
        const notice = getActionFailureNotice(actionLabel);
        try {
            Main.notify(notice.title, notice.message);
        } catch (notifyError) {
            logError(notifyError, 'material-system-actions: could not display action failure notification');
        }
    }

    _run(cmd, actionLabel = 'Action', auditCustomAction = false, actionId = null) {
        let completion;
        const trackedActionId = auditCustomAction ? actionId : null;
        try {
            completion = spawnCommand(cmd, actionLabel, auditCustomAction, trackedActionId);
        } catch (error) {
            this._notifyActionFailure(actionLabel, error);
            return false;
        }
        if (trackedActionId) runningIndicator.watch(trackedActionId, actionLabel);
        this.dialog.close();
        completion.catch(error => this._notifyActionFailure(actionLabel, error));
        return true;
    }

    makeIcon(iconName, size = 22) {
        return new St.Icon({icon_name: iconName, icon_size: Math.round(size)});
    }
}
