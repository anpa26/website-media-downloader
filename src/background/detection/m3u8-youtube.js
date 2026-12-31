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

const m3u8VariantsCacheBg = new Map();

async function getM3U8VariantsBg(url) {
    if (m3u8VariantsCacheBg.has(url)) {
        return m3u8VariantsCacheBg.get(url);
    }
    try {
        const response = await fetch(url);
        if (!response.ok) return [];
        const text = await response.text();
        if (!text.includes("#EXT-X-STREAM-INF")) {
            m3u8VariantsCacheBg.set(url, []);
            return [];
        }

        const lines = text.split("\n");
        const baseUrl = url.substring(0, url.lastIndexOf("/") + 1);
        const variants = [];

        for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith("#EXT-X-STREAM-INF")) {
                const bwMatch = lines[i].match(/BANDWIDTH=(\d+)/);
                const resMatch = lines[i].match(/RESOLUTION=(\d+x\d+)/);
                const bandwidth = bwMatch ? parseInt(bwMatch[1]) : 0;
                const resolution = resMatch ? resMatch[1] : "unknown";
                let uri = lines[i + 1];
                if (uri) {
                    uri = uri.trim();
                    variants.push({
                        bandwidth,
                        resolution,
                        uri: uri.startsWith("http") ? uri : baseUrl + uri
                    });
                }
            }
        }
        m3u8VariantsCacheBg.set(url, variants);
        return variants;
    } catch (e) {
        console.warn("Failed to parse variants for", url, e);
        m3u8VariantsCacheBg.set(url, []);
        return [];
    }
}

let clientZipLoadPromise = null;
async function ensureClientZipLoaded() {
    if (typeof downloadZip !== 'undefined') return;
    if (!clientZipLoadPromise) {
        clientZipLoadPromise = Promise.resolve().then(() => {
            importScripts('libraries/client-zip.js');
            if (typeof downloadZip === 'undefined') throw new Error('client-zip.js did not expose downloadZip');
        }).catch(error => {
            clientZipLoadPromise = null;
            throw error;
        });
    }
    return clientZipLoadPromise;
}

if (typeof YoutubeMultiTrack === 'undefined' && typeof importScripts !== 'undefined') {
    try {
        if (typeof window === 'undefined') {
            self.window = self;
        }
        importScripts('libraries/wymd.js');
        if (self.window === self) {
            delete self.window;
        }
    } catch (e) {
        console.error("Failed to import wymd.js:", e);
    }
}

let youtubeExtractor = null;
const simpenanExtractYoutube = new Map();
const extractYoutubeMlaku = new Map();
const jenengClientYt = ['VISIONOS', 'ANDROID_VR', 'WEB', 'ANDROID', 'IOS', 'TVHTML5'];
function getYoutubeExtractor() {
    if (!youtubeExtractor && typeof YoutubeMultiTrack !== 'undefined') {
        youtubeExtractor = new YoutubeMultiTrack({ useCookies: true });
        let rampungnoMuatClient;
        const janjiMuatClient = new Promise(rampung => { rampungnoMuatClient = rampung; });
        try {
            chrome.storage.local.get(['yt-client-kasil'], asil => {
                const jeneng = asil?.['yt-client-kasil'];
                if (jenengClientYt.includes(jeneng) && !youtubeExtractor.clientKasilPungkasan) youtubeExtractor.clientKasilPungkasan = jeneng;
                rampungnoMuatClient();
            });
            setTimeout(rampungnoMuatClient, 500);
        } catch (_) { rampungnoMuatClient(); }
        const extractAsli = youtubeExtractor.extractAllStreams.bind(youtubeExtractor);
        youtubeExtractor.extractAllStreams = async (videoId, segerno = false) => {
            await janjiMuatClient;
            if (segerno) {
                simpenanExtractYoutube.delete(videoId);
                youtubeExtractor.visitorData = null;
                youtubeExtractor.apiKey = null;
                youtubeExtractor.clientKasilPungkasan = null;
                try { chrome.storage.local.remove('yt-client-kasil'); } catch (_) {}
            }
            const kesimpen = simpenanExtractYoutube.get(videoId);
            if (kesimpen && Date.now() - kesimpen.wektu < 300000) return kesimpen.data;
            if (extractYoutubeMlaku.has(videoId)) return extractYoutubeMlaku.get(videoId);
            let timerEntuk;
            const janjiWektu = new Promise((_, tolak) => {
                timerEntuk = setTimeout(() => tolak(new Error('Extract YouTube ora rampung 20 detik')), 20000);
            });
            const janji = Promise.race([extractAsli(videoId), janjiWektu]).then((data) => {
                if (!data || !((data.muxed || []).length || (data.video || []).length || (data.audio || []).length)) {
                    throw new Error('Extract YouTube asile kosong');
                }
                if (youtubeExtractor.clientKasilPungkasan) {
                    try { chrome.storage.local.set({ 'yt-client-kasil': youtubeExtractor.clientKasilPungkasan }); } catch (_) {}
                }
                simpenanExtractYoutube.set(videoId, { wektu: Date.now(), data });
                if (simpenanExtractYoutube.size > 20) simpenanExtractYoutube.delete(simpenanExtractYoutube.keys().next().value);
                return data;
            }).finally(() => {
                clearTimeout(timerEntuk);
                if (extractYoutubeMlaku.get(videoId) === janji) extractYoutubeMlaku.delete(videoId);
            });
            extractYoutubeMlaku.set(videoId, janji);
            return janji;
        };
    }
    return youtubeExtractor;
}
