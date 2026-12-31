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


const activeJobs = new Map();

const DALAN_IKON = {
    video: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
    audio: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
    gambar: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
    subtitle: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-1 12H5V8h14v8zM7 10h2v2H7v-2zm4 0h6v2h-6v-2z',
    arsip: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V7h2v2zm0-4H8V3h2v2zm4 12h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2zm0-4h-2V3h2v2z',
    berkas: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
    mripat: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
    unduh: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    putar: 'M8 5v14l11-7z',
    mandheg: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    tutup: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'
};

function svgIkon(dalan) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${dalan}"/></svg>`;
}

function ikonTombol(dalan) {
    return `<mdui-icon slot="icon">${svgIkon(dalan)}</mdui-icon>`;
}

function jenisTekoJeneng(jeneng, mime) {
    const jinisMime = String(mime || '');
    if (jinisMime.startsWith('video/')) return 'video';
    if (jinisMime.startsWith('audio/')) return 'audio';
    if (jinisMime.startsWith('image/')) return 'gambar';
    const jenengCilik = String(jeneng || '').toLowerCase();
    if (/\.(mp4|webm|mkv|mov|avi|flv|m4v)$/.test(jenengCilik)) return 'video';
    if (/\.(mp3|wav|ogg|aac|flac|m4a|opus)$/.test(jenengCilik)) return 'audio';
    if (/\.(jpg|jpeg|png|gif|webp|avif|bmp|svg)$/.test(jenengCilik)) return 'gambar';
    if (/\.(srt|vtt|ass|ssa|sub|smi|lrc|sbv|ttml)$/.test(jenengCilik)) return 'subtitle';
    if (/\.(zip|rar|7z|tar|gz)$/.test(jenengCilik)) return 'arsip';
    return 'berkas';
}

function gawePratinjauVideo(urlObjek) {
    const bungkus = document.createElement('div');
    bungkus.className = 'pratinjau-bungkus';
    const video = document.createElement('video');
    video.src = urlObjek;
    video.controls = true;
    video.playsInline = true;
    video.className = 'pratinjau-video';
    const tombolPutar = document.createElement('button');
    tombolPutar.type = 'button';
    tombolPutar.className = 'pratinjau-putar';
    tombolPutar.setAttribute('aria-label', browser.i18n.getMessage('previewMedia') || 'Preview');
    tombolPutar.innerHTML = svgIkon(DALAN_IKON.putar);
    const aturTombol = () => {
        tombolPutar.style.display = video.paused || video.ended ? 'flex' : 'none';
    };
    tombolPutar.onclick = () => {
        video.play().catch(() => {});
    };
    video.addEventListener('play', aturTombol);
    video.addEventListener('pause', aturTombol);
    video.addEventListener('ended', aturTombol);
    bungkus.appendChild(video);
    bungkus.appendChild(tombolPutar);
    video.autoplay = true;
    return bungkus;
}

function gawePratinjauAudio(urlObjek) {
    const bungkus = document.createElement('div');
    bungkus.className = 'pratinjau-audio-bungkus';
    const audio = document.createElement('audio');
    audio.src = urlObjek;
    audio.controls = true;
    audio.className = 'pratinjau-audio';
    bungkus.appendChild(audio);
    audio.autoplay = true;
    return bungkus;
}

async function triggerDownload(id, url, filename) {
    const statusText = document.getElementById(`status-text-${id}`);
    const progressContainer = document.getElementById(`progress-container-${id}`);
    const progress = document.getElementById(`progress-${id}`);
    const saveButton = document.getElementById(`save-${id}`);
    const pauseBtn = document.getElementById(`pause-${id}`);
    const resumeBtn = document.getElementById(`resume-${id}`);
    const cancelBtn = document.getElementById(`cancel-${id}`);

    const setStatus = (text) => { if (statusText) statusText.textContent = text; };

    try {
        setStatus(browser.i18n.getMessage("downloadConnectingDB") || "Connecting to Database...");
        const db = await openCacheDB();

        setStatus(browser.i18n.getMessage("downloadFetchingMetadata") || "Fetching Metadata...");
        const tx = db.transaction([STORE_NAME], "readonly");
        const store = tx.objectStore(STORE_NAME);
        const cacheKey = id || url;
        const getRequest = store.get(cacheKey);

        getRequest.onsuccess = async (event) => {
            try {
                const item = event.target.result;
                if (item) {
                    let blob;
                    if (item.data) {
                        blob = item.data;
                    } else {
                        setStatus(browser.i18n.getMessage("downloadReconstructing") || "Reconstructing file from segments...");
                        const chunks = [];
                        const chunkTx = db.transaction([CHUNK_STORE_NAME], "readonly");
                        const chunkStore = chunkTx.objectStore(CHUNK_STORE_NAME);

                        const range = IDBKeyRange.bound([cacheKey, 0], [cacheKey, Infinity]);
                        const cursorRequest = chunkStore.openCursor(range);

                        let lastUpdate = Date.now();
                        await new Promise((resolveChunk, rejectChunk) => {
                            cursorRequest.onsuccess = (e) => {
                                const cursor = e.target.result;
                                if (cursor) {
                                    chunks.push({
                                        index: cursor.value.chunkIndex,
                                        data: cursor.value.data
                                    });

                                    const now = Date.now();
                                    if (now - lastUpdate > 500) {
                                        setStatus((browser.i18n.getMessage("downloadReconstructingSegment") || "Reconstructing segment $1...").replace("$1", chunks.length));
                                        lastUpdate = now;
                                    }
                                    cursor.continue();
                                } else {
                                    resolveChunk();
                                }
                            };
                            cursorRequest.onerror = (e) => rejectChunk(e.target.error);
                        });

                        if (chunks.length === 0) {
                            throw new Error(browser.i18n.getMessage("downloadMetadataNotFound") || "Metadata not found in Database.");
                        }

                        chunks.sort((a, b) => a.index - b.index);
                        setStatus((browser.i18n.getMessage("downloadAssemblingParts") || "Assembling $1 parts...").replace("$1", chunks.length));
                        const blobData = chunks.map(c => c.data);
                        blob = new Blob(blobData, { type: item.mime || "application/octet-stream" });
                    }

                    const mimeType = item.mime || blob.type || "";
                    const originalFilename = filename;
                    filename = ensureFileExtension(filename, mimeType);

                    if (filename !== originalFilename) {
                        const card = document.getElementById(`card-${id}`);
                        if (card) {
                            const nameEl = card.querySelector('.file-name');
                            if (nameEl) {
                                nameEl.textContent = filename;
                            }
                        }
                        activeJobs.set(id, { url, filename });
                        try {
                            const stored = await getStoredDownloads();
                            let updated = false;
                            for (const storedItem of stored) {
                                if (storedItem.id === id) {
                                    storedItem.filename = filename;
                                    updated = true;
                                }
                            }
                            if (updated) {
                                await saveStoredDownloads(stored);
                            }
                        } catch (e) {
                            console.warn("Failed to update stored download filename extension:", e);
                        }
                    }

                    const objectUrl = URL.createObjectURL(blob);

                    setStatus(browser.i18n.getMessage("downloadReadyText") || "Ready to Save");

                    const previewBtn = document.getElementById(`preview-${id}`);
                    const previewContainer = document.getElementById(`preview-container-${id}`);

                    const jenis = jenisTekoJeneng(filename, mimeType);
                    const isVideo = jenis === 'video';
                    const isAudio = jenis === 'audio';
                    const wadhahIkon = document.getElementById(`icon-${id}`);
                    if (wadhahIkon) {
                        wadhahIkon.innerHTML = `<mdui-icon>${svgIkon(DALAN_IKON[jenis])}</mdui-icon>`;
                    }

                    if (previewBtn && previewContainer && (isVideo || isAudio)) {
                        previewBtn.style.display = "inline-block";
                        const labelPratinjau = previewBtn.querySelector('span');
                        previewBtn.onclick = () => {
                            if (previewContainer.style.display === "none") {
                                previewContainer.innerHTML = "";
                                previewContainer.classList.toggle('pratinjau-audio-wadhah', isAudio);
                                previewContainer.appendChild(isVideo ? gawePratinjauVideo(objectUrl) : gawePratinjauAudio(objectUrl));
                                previewContainer.style.display = "block";
                                if (labelPratinjau) labelPratinjau.textContent = browser.i18n.getMessage("closePreview") || "Close Preview";
                            } else {
                                previewContainer.innerHTML = "";
                                previewContainer.style.display = "none";
                                if (labelPratinjau) labelPratinjau.textContent = browser.i18n.getMessage("previewMedia") || "Preview";
                            }
                        };
                    }

                    if (saveButton) {
                        saveButton.style.display = "inline-block";

                        const performDownload = async () => {
                            const a = document.createElement("a");
                            a.href = objectUrl;
                            a.download = filename;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);

                            setStatus(browser.i18n.getMessage("downloadStartedText") || "Download Started");
                            saveButton.disabled = true;
                            saveButton.style.opacity = "0.5";
                            browser.runtime.sendMessage({ action: 'downloadComplete', id: cacheKey, url: url }).catch(() => {});
                            await removeStoredDownload(id);
                        };

                        saveButton.onclick = performDownload;
                    }
                } else {
                    setStatus(browser.i18n.getMessage("downloadMetadataNotFound") || "Metadata not found in Database.");
                }
            } catch (innerError) {
                setStatus((browser.i18n.getMessage("downloadProcessingError") || "Processing Error") + `: ${innerError.message}`);
            }
        };

        getRequest.onerror = () => {
            setStatus(browser.i18n.getMessage("downloadDatabaseErrorText") || "Database retrieval failed.");
        };

    } catch (error) {
        setStatus((browser.i18n.getMessage("downloadUnexpectedError") || "Unexpected Error") + `: ${error.message}`);
    }
}

async function addNewDownload(id, url, filename) {
    const emptyState = document.getElementById('empty-state');
    if (emptyState) emptyState.style.display = 'none';

    const list = document.getElementById('downloads-list');

    if (document.getElementById(`card-${id}`)) return;

    const stored = await getStoredDownloads();
    if (!stored.some(item => item.id === id)) {
        stored.push({ id, url, filename });
        await saveStoredDownloads(stored);
    }

    const card = document.createElement('div');
    card.className = 'download-card';
    card.id = `card-${id}`;
    card.dataset.id = id;
    card.innerHTML = `
      <div class="card-content">
        <div class="card-header" style="align-items: center;">
          <mdui-checkbox class="card-select-checkbox" data-id="${id}" style="margin-right: -4px;"></mdui-checkbox>
          <div class="icon-wrapper" id="icon-${id}">
            <mdui-icon>${svgIkon(DALAN_IKON[jenisTekoJeneng(filename)])}</mdui-icon>
          </div>
          <div class="info-wrapper">
            <h4 class="file-name">${escapeHtmlDownload(filename || browser.i18n.getMessage("defaultMediaName"))}</h4>
            <p class="status-text" id="status-text-${id}">${browser.i18n.getMessage("downloadWaiting") || "Preparing..."}</p>
          </div>
        </div>
        <div class="progress-bar-wrapper">
          <mdui-linear-progress id="progress-${id}" value="0" style="display: none;"></mdui-linear-progress>
        </div>
        <div id="preview-container-${id}" class="preview-container" style="display: none;"></div>
        <div class="button-group">
          <mdui-button id="preview-${id}" variant="tonal" style="display: none; color: rgb(var(--mdui-color-primary));">${ikonTombol(DALAN_IKON.mripat)}<span>${browser.i18n.getMessage("previewMedia") || "Preview"}</span></mdui-button>
          <div style="flex-grow: 1;"></div>
          <mdui-button id="save-${id}" variant="filled" style="display: none;">${ikonTombol(DALAN_IKON.unduh)}<span>${browser.i18n.getMessage("saveFileLabel") || "Save"}</span></mdui-button>
          <mdui-button id="pause-${id}" variant="tonal" style="display: none;">${ikonTombol(DALAN_IKON.mandheg)}<span>${browser.i18n.getMessage("pauseButton") || "Pause"}</span></mdui-button>
          <mdui-button id="resume-${id}" variant="filled" style="display: none;">${ikonTombol(DALAN_IKON.putar)}<span>${browser.i18n.getMessage("resumeButton") || "Resume"}</span></mdui-button>
          <mdui-button id="cancel-${id}" variant="outlined" style="display: none;">${ikonTombol(DALAN_IKON.tutup)}<span>${browser.i18n.getMessage("cancelButton") || "Cancel"}</span></mdui-button>
          <mdui-button id="close-${id}" variant="text">${ikonTombol(DALAN_IKON.tutup)}<span>${browser.i18n.getMessage("closeButton") || "Close"}</span></mdui-button>
        </div>
      </div>
    `;
    list.appendChild(card);

    const closeBtn = document.getElementById(`close-${id}`);
    if (closeBtn) {
        closeBtn.onclick = async () => {
            card.remove();
            activeJobs.delete(id);
            await deleteDownloadCacheAndStorage(id, url);

            if (list.children.length === 0 && emptyState) {
                emptyState.style.display = 'flex';
            }
            updateSaveAllZipVisibility();
            updateSelectedCount();
        };
    }

    const cardCheckbox = card.querySelector('.card-select-checkbox');
    if (cardCheckbox) {
        cardCheckbox.addEventListener('change', () => {
            updateSelectedCount();
        });
    }

    const cacheKey = id || url;
    browser.runtime.sendMessage({ action: 'registerDownloadTab', id: cacheKey }).catch(() => {});

    activeJobs.set(id, { url, filename });
    triggerDownload(id, url, filename);

    updateSaveAllZipVisibility();
}

// Receive new downloads from background service worker
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'downloadComplete') {
        const statusText = document.getElementById(`status-text-${message.id}`);
        const saveButton = document.getElementById(`save-${message.id}`);
        if (statusText) statusText.textContent = browser.i18n.getMessage("downloadStartedText") || "Download Started";
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.style.opacity = "0.5";
        }
        removeStoredDownload(message.id).catch(() => {});
        return false;
    }
    if (message.action !== 'startDownload') return false;
    addNewDownload(message.id, message.url, message.filename)
        .then(() => sendResponse({ success: true }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
});
