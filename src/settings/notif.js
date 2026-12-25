/*
    website-media-downloader - A versatile tool to detect and download videos, music, and streams from almost any website.
    Copyright (C) 2026 anpa26

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/



function showSettingsMessage(key, fallback, substitutions = null) {
    if (typeof mdui === 'undefined' || !mdui.snackbar) return;
    const translated = substitutions === null ? browser.i18n.getMessage(key) : browser.i18n.getMessage(key, substitutions);
    tampilnoNotif(translated || fallback);
}
