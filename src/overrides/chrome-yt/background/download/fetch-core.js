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


const pendingSaveQueue = [];
let activeBridgeTabId = null;
const downloadTabs = new Map(); // tabId -> downloadId

function gawePemeriksaMp4() {
    let sisaKothak = 0;
    let sirah = new Uint8Array(0);
    let onoMoov = false;
    let onoMdat = false;
    let rusak = false;
    return {
        tambah(data) {
            let pos = 0;
            while (pos < data.length && !rusak) {
                if (sisaKothak > 0) {
                    const jupuk = Math.min(sisaKothak, data.length - pos);
                    sisaKothak -= jupuk;
                    pos += jupuk;
                    continue;
                }
                const butuh = sirah.length < 8 ? 8 : 16;
                const jupuk = Math.min(butuh - sirah.length, data.length - pos);
                const gabung = new Uint8Array(sirah.length + jupuk);
                gabung.set(sirah);
                gabung.set(data.subarray(pos, pos + jupuk), sirah.length);
                sirah = gabung;
                pos += jupuk;
                if (sirah.length < 8) break;
                let ukuran = new DataView(sirah.buffer).getUint32(0);
                const jinis = String.fromCharCode(sirah[4], sirah[5], sirah[6], sirah[7]);
                if (ukuran === 1) {
                    if (sirah.length < 16) break;
                    ukuran = Number(new DataView(sirah.buffer).getBigUint64(8));
                }
                if (ukuran === 0) {
                    sisaKothak = Infinity;
                } else if (ukuran < sirah.length) {
                    rusak = true;
                    return;
                } else {
                    sisaKothak = ukuran - sirah.length;
                }
                if (jinis === 'moov') onoMoov = true;
                if (jinis === 'mdat') onoMdat = true;
                sirah = new Uint8Array(0);
            }
        },
        utuh() {
            return !rusak && onoMoov && onoMdat && sirah.length === 0 && (sisaKothak === 0 || sisaKothak === Infinity);
        }
    };
}


function mp4Katon(filename, url, contentType) {
    return /\.(mp4|m4v|m4a|mov)(?:$|[?#])/i.test(filename || '')
        || /\.(mp4|m4v|m4a|mov)(?:$|[?#])/i.test(url || '')
        || /video\/mp4|audio\/mp4|video\/quicktime/.test(contentType || '');
}

async function mp4KesimpenUtuh(downloadId, filename, url, contentType) {
    try {
        const db = await getDB();
        const kunciChunk = await new Promise((resolve, reject) => {
            const tx = db.transaction([CHUNK_STORE_NAME], 'readonly');
            const range = IDBKeyRange.bound([downloadId, 0], [downloadId, Infinity]);
            const request = tx.objectStore(CHUNK_STORE_NAME).getAllKeys(range);
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
        let katon = mp4Katon(filename, url, contentType);
        const pemeriksa = gawePemeriksaMp4();
        for (const kunci of kunciChunk) {
            const chunk = await new Promise((resolve, reject) => {
                const tx = db.transaction([CHUNK_STORE_NAME], 'readonly');
                const request = tx.objectStore(CHUNK_STORE_NAME).get(kunci);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
            let data = chunk?.data;
            if (data && !(data instanceof Uint8Array)) {
                data = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(await data.arrayBuffer());
            }
            if (!katon) {
                if (!data || data.length < 8) return true;
                const jinisWiwitan = String.fromCharCode(data[4], data[5], data[6], data[7]);
                if (jinisWiwitan !== 'ftyp' && jinisWiwitan !== 'styp') return true;
                katon = true;
            }
            if (data) pemeriksa.tambah(data);
        }
        return !katon || pemeriksa.utuh();
    } catch (_) {
        return false;
    }
}

async function cleanupDownload(id) {
    if (!id) return;
    try {
        const db = await getDB();
        const delTx = db.transaction([STORE_NAME, CHUNK_STORE_NAME], "readwrite");
        delTx.objectStore(STORE_NAME).delete(id);
        const chunkRange = IDBKeyRange.bound([id, 0], [id, Infinity]);
        delTx.objectStore(CHUNK_STORE_NAME).delete(chunkRange);
    } catch (e) { console.warn("Cleanup failed:", e); }
}

async function triggerHiddenDownload(id, filename) {
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isFirefox = typeof browser.runtime.getBrowserInfo === 'function' || !browser.offscreen;

    if (isAndroid) {
        return false;
    }

    if (isFirefox && typeof URL !== 'undefined' && URL.createObjectURL) {
        try {
            const db = await getDB();

            const item = await new Promise((resolve, reject) => {
                const tx = db.transaction([STORE_NAME], "readonly");
                const store = tx.objectStore(STORE_NAME);
                const req = store.get(id);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });

            const chunks = [];
            await new Promise((resolve, reject) => {
                const tx = db.transaction([CHUNK_STORE_NAME], "readonly");
                const store = tx.objectStore(CHUNK_STORE_NAME);
                const range = IDBKeyRange.bound([id, 0], [id, Infinity]);
                const request = store.openCursor(range);
                request.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) { chunks.push(cursor.value.data); cursor.continue(); }
                    else resolve();
                };
                request.onerror = () => reject(request.error);
            });

            if (chunks.length === 0 && (!item || !item.data)) return false;

            let blobType = (item && item.mime) || "application/octet-stream";
            if (filename.toLowerCase().endsWith('.m4a') && blobType.includes('mp4')) {
                blobType = "application/octet-stream";
            }
            const finalBlob = chunks.length > 0
                ? new Blob(chunks, { type: blobType })
                : item.data;

            const blobUrl = URL.createObjectURL(finalBlob);
            const finalDownloadFilename = ensureFileExtension(filename, blobType);

            try {
                await browser.downloads.download({
                    url: blobUrl,
                    filename: sanitizeFilename(finalDownloadFilename),
                    saveAs: false,
                    conflictAction: 'uniquify'
                });

                setTimeout(() => {
                    URL.revokeObjectURL(blobUrl);
                    cleanupDownload(id);
                }, 30000);
                return true;
            } catch (e) {
                URL.revokeObjectURL(blobUrl);
                throw e;
            }
        } catch (e) {
            console.error("Direct background download failed:", e);
        }
    }

    if (typeof browser.offscreen !== 'undefined') {
        try {
            await pestheknoDokumenOffscreen();

            const response = await browser.runtime.sendMessage({
                action: 'triggerOffscreenDownload',
                data: { id, filename }
            }).catch(e => ({ error: e.message }));

            if (response && response.success && response.url) {
                await browser.downloads.download({
                    url: response.url,
                    filename: sanitizeFilename(response.filename || filename),
                    saveAs: false,
                    conflictAction: 'uniquify'
                });

                setTimeout(() => {
                    cleanupDownload(id);
                }, 10000);
                return true;
            } else if (response && response.error) {
                console.error("Offscreen download returned error:", response.error);
            }
        } catch (e) {
            console.error("Offscreen download failed:", e);
        }
    }

    return false;
}


