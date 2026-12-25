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

    if (!window.mdu_detector_injected) {

    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'ping') {
            sendResponse({ pong: true });
            return true;
        }
        if (message.action === 'manualScanTab') {
            window.__wmdForceManualScan = true;
            if (window.mdu_scan) window.mdu_scan(true);
            setTimeout(() => { window.__wmdForceManualScan = false; }, 1500);
            sendResponse({ success: true });
            return true;
        }
        if (message.action === 'get_active_downloads') {
            sendResponse(Object.fromEntries(_activeDownloads));
            return true;
        }
        if (message.action === 'audioJobUpdate' || message.action === 'streamJobUpdate' || message.action === 'zipJobUpdate') {
            applyAudioJobUpdate(message);
            sendResponse({ success: true });
            return;
        }
        if (message.action === 'audioFetchProgress') {
            if (message.url === _toastCurrentTaskId) {
                if (message.total > 0) {
                    const percent = (message.loaded / message.total) * 100;
                    updateToastProgress(percent);
                    updateToastStatus(`Downloading: ${Math.round(percent)}%`);
                } else {
                    updateToastStatus(`Downloaded ${(message.loaded / 1048576).toFixed(1)}MB`);
                }
            }
            return;
        }
        if (message.action === 'cancelDownload') {
            const url = message.url;
            if (url) {
                _activeCancellations.add(url);
                _activeDownloads.delete(url);
                hideToast(true);
            }
            sendResponse({ success: true });
            return true;
        }
    });
    }
