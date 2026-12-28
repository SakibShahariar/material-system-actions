// SPDX-License-Identifier: GPL-2.0-or-later
// Port of BannerWindow:1477 — wallpaper banner + pill + icon row
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

import {BaseStyle} from './base.js';
import {getUptime} from '../actions.js';
import {selectWallpaperUri} from '../wallpaper.js';

export class BannerStyle extends BaseStyle {
    buildUI() {
        const bannerWidth = 360;
        const bannerHeight = 120;
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'sa-panel-flat sa-layout-banner',
            style: `min-width: ${bannerWidth}px; border-radius: 24px; overflow: hidden;`
        });
        const bannerContent = new St.Widget({style: `height: ${bannerHeight}px; background-color: rgba(255,255,255,0.06);`, x_expand: true, layout_manager: new Clutter.FixedLayout()});
        const wallpaperLayer = new St.Widget({x_expand: true, style: `width: ${bannerWidth}px; height: ${bannerHeight}px;`, layout_manager: new Clutter.FixedLayout()});
        wallpaperLayer.set_clip(0, 0, bannerWidth, bannerHeight);
        bannerContent.add_child(wallpaperLayer);
        let wallpaperActor = null;
        const backgroundSettings = new Gio.Settings({schema_id: 'org.gnome.desktop.background'});
        const interfaceSettings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        const placeholder = () => {
            const icon = new St.Icon({icon_name: 'image-x-generic-symbolic', icon_size: 30});
            icon.set_position(155, 45);
            wallpaperLayer.add_child(icon);
            wallpaperActor = icon;
        };
        const refreshWallpaper = () => {
            if (wallpaperActor) {
                wallpaperLayer.remove_child(wallpaperActor);
                wallpaperActor.destroy();
                wallpaperActor = null;
            }
            const uri = selectWallpaperUri(
                backgroundSettings.get_string('picture-uri'),
                backgroundSettings.get_string('picture-uri-dark'),
                interfaceSettings.get_string('color-scheme')
            );
            if (!uri) {
                placeholder();
                return;
            }
            try {
                const file = uri.startsWith('file:') ? Gio.File.new_for_uri(uri) : Gio.File.new_for_path(uri);
                // Avoid blocking the Shell on remote/non-local wallpaper URIs.
                if (!file.get_path() || !file.query_exists(null)) {
                    placeholder();
                    return;
                }
                const paintScale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
                // Scale to fill the banner width, then center-crop vertically so
                // any wallpaper aspect ratio covers the banner without gaps.
                const img = St.TextureCache.get_default().load_file_async(file, bannerWidth, -1, paintScale, 1);
                const imageHeight = img.get_height();
                img.set_position(0, imageHeight > bannerHeight ? Math.round((bannerHeight - imageHeight) / 2) : 0);
                wallpaperLayer.add_child(img);
                wallpaperActor = img;
            } catch (_e) {
                placeholder();
            }
        };
        refreshWallpaper();
        const wallpaperSignalIds = [
            backgroundSettings.connect('changed::picture-uri', refreshWallpaper),
            backgroundSettings.connect('changed::picture-uri-dark', refreshWallpaper),
            interfaceSettings.connect('changed::color-scheme', refreshWallpaper)
        ];
        this.dialog.connect('closed', () => {
            for (const signalId of wallpaperSignalIds) {
                try {
                    if (signalId === wallpaperSignalIds[2]) interfaceSettings.disconnect(signalId);
                    else backgroundSettings.disconnect(signalId);
                } catch (_e) {}
            }
        });

        // badge overlay pinned top-left over the banner
        const badge = new St.BoxLayout({style_class: 'sa-banner-badge', style: 'spacing: 6px; padding: 4px 10px 4px 4px; border-radius: 999px; background-color: rgba(0,0,0,0.4);'});
        badge.add_child(this._buildAvatar(18, 'font-size: 0.65em; text-align: center;'));
        badge.add_child(new St.Label({text: GLib.get_user_name(), y_align: Clutter.ActorAlign.CENTER}));
        this.bindStatusWidget(badge);
        badge.set_position(10, 10);
        bannerContent.add_child(badge);

        box.add_child(bannerContent);

        const footer = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, style: 'spacing: 8px; padding: 8px 14px 14px;'});
        this._uptimeLabel = new St.Label({style_class: 'sa-muted', x_align: Clutter.ActorAlign.START});
        this.bindStatusWidget(this._uptimeLabel);
        footer.add_child(this._uptimeLabel);
        const row = new St.BoxLayout({style: 'spacing: 8px;', x_align: Clutter.ActorAlign.CENTER});
        for (const a of this.actions.all) {
            const tier = this.actionTier(a);
            const btn = new St.Button({style_class: `sa-circle-btn sa-tier-${tier}`, can_focus: true, style: 'width: 36px; height: 36px; border-radius: 999px;'});
            btn.set_child(this.makeIcon(a.icon, 15));
            btn.connect('clicked', () => this.trigger(a));
            this.registerNav(btn, a);
            row.add_child(btn);
        }
        const rowWrap = new St.Bin({x_expand: true});
        rowWrap.set_child(row);
        footer.add_child(rowWrap);
        box.add_child(footer);

        this._tick();
        this.startTicker(() => this._tick());
        return box;
    }

    _tick() {
        this._uptimeLabel.text = `uptime: ${getUptime()}`;
    }
}
