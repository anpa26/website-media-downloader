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

async function handleFetchDownload(url, filename, originalRequest = null, providedId = null, isResuming = false, isManualResume = false, providedResumeOffset = null, providedMediaType = null, percobaanOtomatis = 0) {
    providedResumeOffset = parseInt(providedResumeOffset) || 0;
    const settings = await browser.storage.local.get(['speed-boost', 'speed-boost-resume', 'connections', 'fetch-notification']);
    const speedBoostEnabled = settings['speed-boost'] === '1';
    const speedBoostResumeEnabled = settings['speed-boost-resume'] === '1';
    const connections = parseInt(settings['connections'] || '4', 10);


    const abortController = new AbortController();
    const downloadId = providedId || ('dl_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9));

    const showNotif = settings['fetch-notification'] !== '0';
    if (showNotif) {
        try {
            browser.notifications.create(downloadId, {
                type: "basic",
                iconUrl: browser.runtime.getURL("icons/icon.png"),
                title: (browser.i18n.getMessage("downloadingTitle") || "Downloading..."),
                message: filename
            });
        } catch (err) {
            console.warn("Notifications API error:", err);
        }
    }

    if (!activeDownloads.has(downloadId)) {
        activeDownloads.set(downloadId, { 
            loaded: providedResumeOffset || 0, 
            total: 0, 
            abortController: abortController, 
            url: url,
            filename: filename,
            originalRequest,
            chunkIndexMode: "bytes",
            isParallel: false,
            isManualResume: isManualResume,
            isPaused: false,
            mediaType: providedMediaType || getMediaType(url, [])
        });
    } else {
        const item = activeDownloads.get(downloadId);
        item.abortController = abortController;
        item.isPaused = false;
        updateActiveDownloadsBadge().catch(() => {});
    }

    let resumeOffset = providedResumeOffset || 0;
    let isByteOffsetMode = resumeOffset > 10000;
    let nextChunkIndex = isByteOffsetMode ? resumeOffset : Math.floor(resumeOffset / (1024 * 1024));

    if (isResuming) {
        const checkpoint = await golekWatesKesimpen(downloadId,
            activeDownloads.get(downloadId)?.chunkIndexMode);
        resumeOffset = checkpoint.offset;
        isByteOffsetMode = checkpoint.mode === 'bytes';
        nextChunkIndex = checkpoint.nextIndex;
        const saved = activeDownloads.get(downloadId);
        if (saved) saved.loaded = resumeOffset;
        if (saved?.total > 0 && resumeOffset === Number(saved.total)) {
            await storeInCache(downloadId, null, 'application/octet-stream');
            pendingSaveQueue.push({ id: downloadId, url, filename });
            processSaveQueue();
            return;
        }
    } else {
        isByteOffsetMode = true;
    }

    try {
        const fetchOptions = {
            method: (originalRequest && originalRequest.method) ? originalRequest.method : 'GET',
            headers: (originalRequest && originalRequest.headers && !Array.isArray(originalRequest.headers)) ? { ...originalRequest.headers } : {},
            credentials: (originalRequest && originalRequest.credentials) ? originalRequest.credentials : 'include',
            signal: abortController.signal
        };

        if (resumeOffset > 0) {
            fetchOptions.headers['Range'] = `bytes=${resumeOffset}-`;
        } else if (speedBoostEnabled && connections > 1) {
            fetchOptions.headers['Range'] = `bytes=0-`;
        }

        if (originalRequest && originalRequest.requestHeaders && Array.isArray(originalRequest.requestHeaders)) {
            originalRequest.requestHeaders.forEach(h => {
                const name = h.name.toLowerCase();

                if (name !== 'cookie' && name !== 'referer' && name !== 'range' && name !== 'host') {
                    fetchOptions.headers[h.name] = h.value;
                }
            });
        }

        const storedHeaders = golekHeaderTersimpen(url, true);
        if (storedHeaders) {
            for (const [name, value] of Object.entries(storedHeaders)) {
                if (name === 'disimpen') continue;
                if (name === 'cookie') {
                    fetchOptions.headers['Cookie'] = value;
                } else if (name === 'referer') {
                    fetchOptions.referrer = value;
                    fetchOptions.headers['Referer'] = value;
                } else if (name !== 'host' && name !== 'content-length') {
                    fetchOptions.headers[name] = value;
                }
            }

            if (storedHeaders.referer && !fetchOptions.headers['Origin']) {
                try {
                    const refUrl = new URL(storedHeaders.referer);
                    if (refUrl.protocol.startsWith('http')) {
                        fetchOptions.headers['Origin'] = refUrl.origin;
                    }
                } catch (e) {}
            }
        }

        const manualReferer = originalRequest?.requestHeaders?.find(h => h.name.toLowerCase() === 'referer')?.value;
        if (manualReferer) {
            fetchOptions.referrer = manualReferer;
            fetchOptions.headers['Referer'] = manualReferer;
            if (!fetchOptions.headers['Origin']) {
                try {
                    const refUrl = new URL(manualReferer);
                    if (refUrl.protocol.startsWith('http')) fetchOptions.headers['Origin'] = refUrl.origin;
                } catch(e) {}
            }
        }

        if (originalRequest && originalRequest.method !== 'GET' && originalRequest.requestBody) {
            if (originalRequest.requestBody.type === 'formData') {
                const formData = new FormData();
                for (const key in originalRequest.requestBody.data) {
                    originalRequest.requestBody.data[key].forEach(val => formData.append(key, val));
                }
                fetchOptions.body = formData;
            } else if (originalRequest.requestBody.type === 'base64') {
                const bin = atob(originalRequest.requestBody.data);
                const u = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                fetchOptions.body = u;
            }
        }

        if (activeDownloads.has(downloadId)) {
            const current = activeDownloads.get(downloadId);
            current.abortController = abortController;
            current.isManualResume = isManualResume;
            current.isPaused = false;
            updateActiveDownloadsBadge().catch(() => {});
        }

        const response = await fetch(url, fetchOptions);

        const itemBeforeProceed = activeDownloads.get(downloadId);
        if (itemBeforeProceed && itemBeforeProceed.isPaused) {
            if (response.body && response.body.cancel) response.body.cancel();
            return;
        }

        if (!response.ok && response.status !== 206) {
            const fetchSt = response.status;
            const skipHttpSetting = await browser.storage.local.get('skip-http-errors');
            if (skipHttpSetting['skip-http-errors'] === '1' && (fetchSt === 403 || fetchSt === 404)) {
                try { browser.notifications.clear(downloadId); } catch (e) {}
                activeDownloads.delete(downloadId);
                removeDownloadState(downloadId);
                await cleanupDownload(downloadId).catch(() => {});
                await removeMediaRequest(url).catch(() => {});
                browser.runtime.sendMessage({ action: 'skipHttpError', id: downloadId, url: url, status: fetchSt }).catch(() => {});
                return;
            }
            throw new Error(browser.i18n.getMessage("serverErrorStatus", [fetchSt.toString()]) || ("Server error: " + fetchSt));
        }

        let currentResumeOffset = resumeOffset;
        let activeChunkIndex = nextChunkIndex;
        let activeByteOffsetMode = isByteOffsetMode;

        if (resumeOffset > 0 && response.status !== 206) {
            console.warn("Server ignored Range header, restarting download from byte 0");
            await cleanupDownload(downloadId);
            currentResumeOffset = 0;
            activeChunkIndex = 0;
            activeByteOffsetMode = true; 
        }

        const contentLength = response.headers.get('content-length');
        let total = (contentLength ? parseInt(contentLength, 10) : 0) + currentResumeOffset;

        const contentRange = response.headers.get('content-range');
        if (currentResumeOffset > 0 && (!contentRange || Number(contentRange.match(/^bytes (\d+)-/)?.[1]) !== currentResumeOffset)) {
            throw new Error('Server returned an unexpected resume range');
        }
        if (contentRange) {
            const match = contentRange.match(/\/(\d+)/);
            if (match) {
                total = parseInt(match[1], 10);
            }
        }

        const acceptRanges = response.headers.get('accept-ranges');
        const supportsRanges = acceptRanges === 'bytes' || response.status === 206;
        const contentType = response.headers.get('content-type');

        const canUseSpeedBoost = speedBoostEnabled && supportsRanges && (currentResumeOffset === 0 || activeByteOffsetMode) && total > 2 * 1024 * 1024 && connections > 1;

        const speedBoostAllowed = isManualResume ? speedBoostResumeEnabled : true;

        if (canUseSpeedBoost && speedBoostAllowed) {
            
            const itemBeforeParallel = activeDownloads.get(downloadId);
            if (itemBeforeParallel && itemBeforeParallel.isPaused) {
                if (response.body && response.body.cancel) response.body.cancel();
                return;
            }

            if (response.body && response.body.cancel) {
                response.body.cancel();
            } else {
                abortController.abort();
            }

            const parallelOptions = { ...fetchOptions };
            delete parallelOptions.signal;

            return handleParallelFetchDownload(url, filename, total, connections, parallelOptions, downloadId, contentType, currentResumeOffset, isManualResume, providedMediaType);
        }

        const cleanOriginalRequest = { ...fetchOptions };
        delete cleanOriginalRequest.signal;

        const existingItem = activeDownloads.get(downloadId);
        if (existingItem) {
            existingItem.loaded = currentResumeOffset;
            existingItem.total = total;
            existingItem.abortController = abortController;
            existingItem.isParallel = false;
            existingItem.isPaused = false;
            updateActiveDownloadsBadge().catch(() => {});
            existingItem.chunkIndex = activeChunkIndex;
            existingItem.chunkIndexMode = activeByteOffsetMode ? 'bytes' : 'ordinal';
        } else {
            activeDownloads.set(downloadId, { 
                loaded: currentResumeOffset, 
                total: total, 
                abortController: abortController, 
                url: url,
                filename: filename,
                originalRequest: cleanOriginalRequest,
                isParallel: false,
                isManualResume: isManualResume,
                isPaused: false,
                chunkIndex: activeChunkIndex,
                chunkIndexMode: activeByteOffsetMode ? 'bytes' : 'ordinal',
                mediaType: providedMediaType || getMediaType(url, contentType)
            });
        }
        await saveDownloadState(downloadId, activeDownloads.get(downloadId));

        const infoBeforeLoop = activeDownloads.get(downloadId);
        const pemeriksaMp4 = currentResumeOffset === 0 && (/\.(mp4|m4v|m4a|mov)(?:$|[?#])/i.test(filename || url) || /video\/mp4|audio\/mp4|video\/quicktime/.test(contentType || '')) ? gawePemeriksaMp4() : null;
        const reader = response.body.getReader();
        let loaded = currentResumeOffset;
        let lastReportTime = 0;

        const writeQueue = [];
        const MAX_WRITE_QUEUE = 10;
        let currentBuffer = [];
        let currentBufferSize = 0;
        const BUFFER_THRESHOLD = 1024 * 1024;

        async function flushBuffer() {
            if (currentBufferSize === 0) return;

            const fullData = new Uint8Array(currentBufferSize);
            let pos = 0;
            for (const b of currentBuffer) {
                fullData.set(b, pos);
                pos += b.length;
            }

            const uploadSize = currentBufferSize;
            currentBuffer = [];
            currentBufferSize = 0;

            const byteOffset = loaded - uploadSize;

            const writePromise = storeChunkInCache(downloadId, activeByteOffsetMode ? byteOffset : activeChunkIndex++, fullData);
            writeQueue.push(writePromise);

            while (writeQueue.length >= MAX_WRITE_QUEUE) {
                await writeQueue.shift();
            }
            saveDownloadState(downloadId, activeDownloads.get(downloadId));
        }

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const currentItem = activeDownloads.get(downloadId);
            if (!currentItem || currentItem.isPaused) {
                reader.cancel();
                break;
            }
            if (pemeriksaMp4) pemeriksaMp4.tambah(value);
            currentBuffer.push(value);
            currentBufferSize += value.length;
            loaded += value.length;
            currentItem.loaded = loaded;

            const now = Date.now();
            if (now - lastReportTime > 100) {
                lastReportTime = now;
                browser.runtime.sendMessage({
                    action: 'downloadProgress',
                    id: downloadId,
                    url: url,
                    loaded: parseInt(loaded) || 0,
                    total: parseInt(total) || 0,
                    isParallel: false,
                    isPaused: false,
                    status: 'downloading'
                }).catch(() => {});
                broadcastAudioJob({
                    action: 'audioJobUpdate',
                    jobId: downloadId,
                    filename: filename || getFileName(url),
                    text: 'Downloading...',
                    percent: total > 0 ? Math.round((loaded / total) * 100) : undefined,
                    loaded: parseInt(loaded) || 0,
                    total: parseInt(total) || 0,
                    indeterminate: !(total > 0)
                });
            }

            if (currentBufferSize >= BUFFER_THRESHOLD) {
                await flushBuffer();
            }
        }


        await flushBuffer();

        await Promise.all(writeQueue);

        const itemSakwiseLoop = activeDownloads.get(downloadId);
        if (!itemSakwiseLoop || itemSakwiseLoop.isPaused) return;

        if (total > 0 && loaded !== total) {
            const galatOraFull = new Error(`Download incomplete: ${loaded} of ${total} bytes`);
            galatOraFull.oraFull = true;
            throw galatOraFull;
        }
        if (pemeriksaMp4 && !pemeriksaMp4.utuh()) {
            const galatOraFull = new Error('Download incomplete: MP4 index is missing or truncated');
            galatOraFull.oraFull = true;
            throw galatOraFull;
        }
        if (total <= 0) total = loaded;


        
        browser.runtime.sendMessage({
            action: 'downloadProgress',
            id: downloadId,
            url: url,
            loaded: parseInt(loaded) || 0,
            total: parseInt(total) || 0,
            isParallel: false,
            percent: 100,
            status: 'downloading'
        }).catch(() => {});
        broadcastAudioJob({
            action: 'audioJobUpdate',
            jobId: downloadId,
            filename: filename || getFileName(url),
            text: 'Done!',
            percent: 100,
            loaded: parseInt(loaded) || 0,
            total: parseInt(total) || 0,
            complete: true,
            success: true
        });

        const currentItem = activeDownloads.get(downloadId);
        if (currentItem) {
            currentItem.status = 'complete';
            currentItem.percent = 100;
        }
        updateActiveDownloadsBadge();

        const finalFilename = filename || getFileName(url);
        const contentTypeToStore = contentType || 'application/octet-stream';

        await storeInCache(downloadId, null, contentTypeToStore);

        pendingSaveQueue.push({ id: downloadId, url, filename: finalFilename });
        processSaveQueue();

        if (showNotif) {
            try {
                browser.notifications.clear(downloadId);
                const completeId = downloadId + '_complete';
                browser.notifications.create(completeId, {
                    type: "basic",
                    iconUrl: browser.runtime.getURL("icons/icon.png"),
                    title: browser.i18n.getMessage("downloadCompleteTitle") || "Download completed",
                    message: finalFilename
                });
                setTimeout(() => {
                    try { browser.notifications.clear(completeId); } catch (e) {}
                }, 5000);
            } catch (err) {
                console.warn("Notifications API error:", err);
            }
        }
    } catch (error) {
        const butirSaiki = activeDownloads.get(downloadId);
        const isoBaleni = percobaanOtomatis < 3 && butirSaiki && !butirSaiki.isPaused && error.message !== 'Cancelled' && (error.oraFull || error.name === 'TypeError' || butirSaiki.gagalKarenaMacet || /Server error: (408|425|429|5\d\d)/.test(error.message || ''));
        if (isoBaleni) {
            butirSaiki.isPaused = true;
            butirSaiki.recoveryState = 'retrying';
            butirSaiki.status = 'retrying';
            await saveDownloadState(downloadId, butirSaiki).catch(() => {});
            browser.runtime.sendMessage({ action: 'downloadProgress', id: downloadId, url: url, loaded: parseInt(butirSaiki.loaded) || 0, total: parseInt(butirSaiki.total) || 0, isParallel: false, isPaused: false, status: 'downloading' }).catch(() => {});
            setTimeout(() => {
                const butir = activeDownloads.get(downloadId);
                if (!butir || !butir.isPaused || butir.recoveryState !== 'retrying') return;
                butir.isPaused = false;
                butir.recoveryState = 'downloading';
                handleFetchDownload(url, filename, originalRequest, downloadId, true, false, 0, providedMediaType, percobaanOtomatis + 1);
            }, 1000 * (percobaanOtomatis + 1));
            return;
        }
        if (showNotif) {
            try {
                browser.notifications.clear(downloadId);
                if (error.name !== 'AbortError' && error.message !== 'Cancelled') {
                    browser.notifications.create(downloadId + '_error', {
                        type: "basic",
                        iconUrl: browser.runtime.getURL("icons/icon.png"),
                        title: "Download failed",
                        message: error.message
                    });
                }
            } catch (err) {
                console.warn("Notifications API error:", err);
            }
        }

        if (error.name === 'AbortError') {
            const item = activeDownloads.get(downloadId);
            if (item && item.isPaused) return; 
            if (item && item.gagalKarenaMacet) {
                const pesanMacet = 'Unduhan macet: server tidak mengirim data (timeout)';
                browser.runtime.sendMessage({ action: 'downloadError', id: downloadId, url: url, error: pesanMacet }).catch(() => {});
                activeDownloads.delete(downloadId);
                removeDownloadState(downloadId);
                return;
            }
            
            broadcastAudioJob({
                action: 'audioJobUpdate',
                jobId: downloadId,
                filename: filename || getFileName(url),
                text: 'Cancelled',
                complete: true,
                success: false
            });
            activeDownloads.delete(downloadId);
            browser.runtime.sendMessage({ action: 'downloadError', id: downloadId, url: url, error: 'USER_CANCELED' }).catch(() => {});
            removeDownloadState(downloadId);
            return;
        }

        console.error("Background fetch download failed:", error);
        broadcastAudioJob({
            action: 'audioJobUpdate',
            jobId: downloadId,
            filename: filename || getFileName(url),
            text: error.message || 'Failed',
            complete: true,
            success: false
        });
        browser.runtime.sendMessage({ action: 'downloadError', id: downloadId, url: url, error: error.message }).catch(() => {});

        activeDownloads.delete(downloadId);
        removeDownloadState(downloadId);
    }
}
