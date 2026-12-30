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

let antreanSimpenDimuat = false;
let lagiProsesAntrean = false;

async function simpenAntreanSimpen() {
    try {
        await browser.storage.session.set({
            wmd_antrean_simpen: {
                wektu: Date.now(),
                jembatan: activeBridgeTabId,
                item: pendingSaveQueue.map((item) => ({ id: item.id, url: item.url, filename: item.filename }))
            }
        });
    } catch (_) {}
}

async function muatAntreanSimpen() {
    if (antreanSimpenDimuat) return;
    antreanSimpenDimuat = true;
    try {
        const asil = await browser.storage.session.get('wmd_antrean_simpen');
        const data = asil && asil.wmd_antrean_simpen;
        if (!data || Date.now() - (data.wektu || 0) > 30 * 60 * 1000) return;
        if (activeBridgeTabId === null && typeof data.jembatan === 'number') {
            activeBridgeTabId = data.jembatan;
        }
        const wisOno = new Set(pendingSaveQueue.map((item) => item.id));
        for (const item of data.item || []) {
            if (item && item.id && !wisOno.has(item.id)) pendingSaveQueue.push(item);
        }
    } catch (_) {}
}

function ngenteniWates(janji, wates) {
    return Promise.race([
        janji,
        new Promise((_, tolak) => setTimeout(() => tolak(new Error('timeout')), wates))
    ]);
}

async function jembatanIsihUrip() {
    if (activeBridgeTabId === null) return false;
    try {
        const tab = await ngenteniWates(browser.tabs.get(activeBridgeTabId), 2000);
        if (!tab || tab.discarded) return false;
        const urlPengelola = browser.runtime.getURL('pages/download.html');
        if (tab.url && !tab.url.startsWith(urlPengelola)) return false;
        return true;
    } catch (_) {
        return false;
    }
}

function kabariGagalBukakPengelola(item, galat) {
    try {
        const judhul = browser.i18n.getMessage('downloadManagerTitle') || 'Download Manager';
        browser.notifications.create('wmd-pengelola-gagal-' + item.id, {
            type: 'basic',
            iconUrl: browser.runtime.getURL('icons/icon.png'),
            title: judhul,
            message: (item.filename || item.id) + ': ' + (galat && galat.message ? galat.message : String(galat))
        }).catch(() => {});
    } catch (_) {}
}

async function prosesAntreanSimpen() {
    await muatAntreanSimpen();
    if (pendingSaveQueue.length === 0) return;

    const isAndroid = /Android/i.test(navigator.userAgent);
    const item = pendingSaveQueue[0];

    if (activeBridgeTabId !== null && isAndroid) {
        if (await jembatanIsihUrip()) {
            try {
                await ngenteniWates(browser.tabs.sendMessage(activeBridgeTabId, {
                    action: 'startDownload',
                    id: item.id,
                    url: item.url,
                    filename: item.filename
                }), 3000);
                pendingSaveQueue.shift();
                await simpenAntreanSimpen();
                setTimeout(processSaveQueue, 100);
            } catch (galat) {
                item.cobaJembatan = (item.cobaJembatan || 0) + 1;
                if (item.cobaJembatan < 3 && await jembatanIsihUrip()) {
                    setTimeout(processSaveQueue, 700);
                } else {
                    item.cobaJembatan = 0;
                    activeBridgeTabId = null;
                    await simpenAntreanSimpen();
                    setTimeout(processSaveQueue, 500);
                }
            }
            return;
        }
        activeBridgeTabId = null;
        await simpenAntreanSimpen();
    }

    const { id, url, filename } = item;

    const hiddenSuccess = await triggerHiddenDownload(id, filename);
    if (hiddenSuccess) {
        pendingSaveQueue.shift();
        await simpenAntreanSimpen();
        activeDownloads.delete(id);
        removeDownloadState(id);
        removeMediaRequest(url);
        browser.runtime.sendMessage({ action: 'downloadComplete', id: id, url: url }).catch(() => {});

        setTimeout(processSaveQueue, 1000);
        return;
    }

    try {
        const tab = await browser.tabs.create({
            url: browser.runtime.getURL(`pages/download.html?id=${id}&url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`),
            active: isAndroid
        });
        pendingSaveQueue.shift();
        activeBridgeTabId = tab.id;
        await simpenAntreanSimpen();
        if (isAndroid && /Firefox/i.test(navigator.userAgent)) {
            browser.runtime.sendMessage({ action: 'tutupPopupPengelola' }).catch(() => {});
        }
        if (pendingSaveQueue.length > 0) setTimeout(processSaveQueue, 2000);
    } catch (galat) {
        item.cobaBukak = (item.cobaBukak || 0) + 1;
        await simpenAntreanSimpen();
        if (item.cobaBukak < 5) {
            setTimeout(processSaveQueue, 500 * item.cobaBukak);
        } else {
            item.cobaBukak = 0;
            kabariGagalBukakPengelola(item, galat);
        }
    }
}

async function processSaveQueue() {
    if (lagiProsesAntrean) {
        setTimeout(processSaveQueue, 300);
        return;
    }
    lagiProsesAntrean = true;
    try {
        await prosesAntreanSimpen();
    } catch (_) {
    } finally {
        lagiProsesAntrean = false;
    }
}

browser.tabs.onRemoved.addListener((tabId) => {
    if (downloadTabs.has(tabId)) {
        const dlIds = downloadTabs.get(tabId);
        if (dlIds instanceof Set) {
            for (const dlId of dlIds) {
                cleanupDownload(dlId);
            }
        } else if (dlIds) {
            cleanupDownload(dlIds);
        }
        downloadTabs.delete(tabId);
    }

    if (tabId === activeBridgeTabId) {
        activeBridgeTabId = null;
        simpenAntreanSimpen();
        setTimeout(processSaveQueue, 1000);
    }
});
