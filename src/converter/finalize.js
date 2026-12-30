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



async function finalizeDownload(blob, filename, downloadMethod, loadingBar = null) {
    if (blob) {
        filename = ensureFileExtension(filename, blob.type);
    }
    filename = sanitizeFilename(filename);
    if (!blob) {
        return;
    }

    const isAndroid = /Android/i.test(navigator.userAgent);
    if (isAndroid && typeof storeCompletedDownloadBlob === 'function' && typeof browser !== 'undefined' && browser.runtime) {
        try {
            const cacheId = 'processed_' + Date.now() + '_' + Math.random().toString(36).slice(2);
            await storeCompletedDownloadBlob(cacheId, blob, blob.type);
            const tersimpan = await browser.runtime.sendMessage({ action: 'download_cached_blob', cacheId, filename, mime: blob.type, size: blob.size });
            if (tersimpan?.success) {
                if (loadingBar) {
                    loadingBar.value = 100;
                    loadingBar.removeAttribute('indeterminate');
                    const statusInfo = loadingBar.parentNode.querySelector('.download-status-info');
                    if (statusInfo) statusInfo.textContent = browser.i18n.getMessage("downloadComplete") || "Download Complete!";
                }
                return;
            }
        } catch (e) {
            console.warn("Simpan via cache Android gagal, lanjut jalur biasa:", e);
        }
    }

    // Trigger local download first or early to preserve user gesture
    const objectUrl = URL.createObjectURL(blob);
    const triggerLocalDownload = async () => {
        const isFirefoxDesktop = !/Android/i.test(navigator.userAgent) &&
            typeof browser !== 'undefined' &&
            browser.runtime?.getURL?.('').startsWith('moz-extension://');

        // Worker-produced files in Firefox desktop must use the background
        // save queue too. It tries the native download manager first and only
        // opens download.html if that native save fails.
        if (isFirefoxDesktop) {
            const saved = await browser.runtime.sendMessage({
                action: 'download_arraybuffer',
                arrayBuffer: await blob.arrayBuffer(),
                filename,
                mime: blob.type
            });
            if (!saved?.success) {
                throw new Error(saved?.error || 'Unable to save file');
            }
            return true;
        }

        return new Promise((resolve) => {
            const fallbackDownload = () => {
                const a = document.createElement("a");
                a.href = objectUrl;
                a.download = filename;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    if (a.parentNode) document.body.removeChild(a);
                    resolve(true);
                }, 1000);
            };

            if (downloadMethod === "browser" && typeof browser !== 'undefined' && browser.downloads) {
                try {
                    browser.downloads.download({ url: objectUrl, filename: filename, conflictAction: 'uniquify' }, (downloadId) => {
                        if (browser.runtime.lastError) {
                            console.warn("browser.downloads.download failed:", browser.runtime.lastError.message);
                            fallbackDownload();
                        } else {
                            resolve(true);
                        }
                    });
                } catch (e) {
                    console.warn("browser.downloads.download sync failed, falling back to <a> click:", e);
                    fallbackDownload();
                }
            } else {
                fallbackDownload();
            }
        });
    };


    await triggerLocalDownload();
    if (loadingBar) {
        loadingBar.value = 100;
        const statusInfo = loadingBar.parentNode.querySelector('.download-status-info');
        if (statusInfo) {
            statusInfo.textContent = browser.i18n.getMessage("downloadComplete") || "Download Complete!";
        }
    }

    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
}
