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


const DB_NAME = "MediaCacheDB";
const STORE_NAME = "network-cache";
const CHUNK_STORE_NAME = "download-chunks";

function openCacheDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 3);
        request.onerror = (event) => reject(event.target.error || browser.i18n.getMessage("idbOpenError") || "IDB Open Error");
        request.onblocked = () => {
            console.warn("IndexedDB upgrade blocked by other tabs. Please close them.");
        };
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "url" });
            }
            if (!db.objectStoreNames.contains(CHUNK_STORE_NAME)) {
                db.createObjectStore(CHUNK_STORE_NAME, { keyPath: ["downloadId", "chunkIndex"] });
            }
        };
        request.onsuccess = (event) => resolve(event.target.result);
    });
}

async function storeInCache(url, blob, mime) {
    try {
        const db = await getDB();
        const tx = db.transaction([STORE_NAME], "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const item = {
            url: url,
            mime: mime || (blob && blob.type) || "application/octet-stream",
            data: blob,
            timestamp: Date.now()
        };
        return await new Promise((resolve, reject) => {
            const req = store.put(item);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error("Cache write aborted"));
        });
    } catch (e) {
        console.error("Failed to store in cache:", e);
        throw e;
    }
}

let cachedDB = null;
async function getDB() {
    if (cachedDB) return cachedDB;
    cachedDB = await openCacheDB();
    return cachedDB;
}

async function storeChunkInCache(downloadId, chunkIndex, data) {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([CHUNK_STORE_NAME], "readwrite");
            const store = tx.objectStore(CHUNK_STORE_NAME);

            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(new Error("Transaction aborted"));

            const item = {
                downloadId: downloadId,
                chunkIndex: chunkIndex,
                data: data,
                timestamp: Date.now()
            };
            store.put(item);
        });
    } catch (e) {
        console.error("Failed to store chunks in cache:", e);
        throw e;
    }
}

async function golekWatesKesimpen(downloadId, modeKesimpen) {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction([CHUNK_STORE_NAME], 'readwrite');
        const range = IDBKeyRange.bound([downloadId, 0], [downloadId, Infinity]);
        const request = tx.objectStore(CHUNK_STORE_NAME).openCursor(range);
        let offset = 0, count = 0, mode = modeKesimpen, onoBolong = false;
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            const chunk = cursor.value;
            const size = chunk.data?.size ?? chunk.data?.byteLength ?? chunk.data?.length ?? 0;
            if (!mode && count > 0) mode = chunk.chunkIndex === count && count !== offset ? 'ordinal' : 'bytes';
            const dikarepno = mode === 'ordinal' ? count : offset;
            if (onoBolong || chunk.chunkIndex !== dikarepno || size <= 0) {
                onoBolong = true;
                cursor.delete();
            } else {
                offset += size;
                count++;
            }
            cursor.continue();
        };
        tx.oncomplete = () => resolve({ offset, mode: mode || 'bytes', nextIndex: mode === 'ordinal' ? count : offset });
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Checkpoint transaction aborted'));
    });
}
