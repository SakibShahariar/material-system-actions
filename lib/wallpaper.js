// SPDX-License-Identifier: GPL-2.0-or-later

/** Select the wallpaper URI matching GNOME's current color scheme. */
export function selectWallpaperUri(pictureUri, darkPictureUri, colorScheme) {
    const light = typeof pictureUri === 'string' ? pictureUri.trim() : '';
    const dark = typeof darkPictureUri === 'string' ? darkPictureUri.trim() : '';
    if (colorScheme === 'prefer-dark' && dark) return dark;
    return light || null;
}
