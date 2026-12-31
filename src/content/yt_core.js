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

let youtubeDetectionEnabled = true;
let youtubeDetectionTimer = null;
let lastVideoId = '';
let debugYtUrip = false;
const extractYtMlaku = new Set();
const cacahGagalYt = new Map();
let timerNyobaManehYt = null;

function cathetYt(...bagean) {
    if (debugYtUrip) console.log('[WMD-YT]', Date.now(), ...bagean);
}

const flagEnabled = (value, fallback = true) => value == null ? fallback : value === '1' || value === true;

function getCodec(mimeType) {
    const codec = mimeType?.match(/codecs="([^"]+)"/)?.[1]?.split('.')[0]?.toUpperCase() || '';
    if (codec.startsWith('VP09') || codec.startsWith('VP9')) return 'VP9';
    if (codec.startsWith('AVC')) return 'H264';
    if (codec.startsWith('HEVC') || codec.startsWith('HVC')) return 'H265';
    if (codec.startsWith('AV01')) return 'AV1';
    return 'unknown';
}

const getLabel = (height, width) => { const sisi = width && height ? Math.min(width, height) : height; return sisi ? (sisi >= 2160 ? '4K' : sisi >= 1440 ? '1440p' : `${sisi}p`) : ''; };

function taggedAudioUrl(audio) {
    let url = audio.url;
    if (!url.includes('.m4a') && !url.includes('.webm')) {
        url += url.includes('mime=audio%2Fwebm') || url.includes('mime=audio/webm') ? '#audio.webm' : '#audio.m4a';
    }
    return url;
}

function bestAudioTracks(audioItems) {
    const tracks = new Map();
    for (const audio of audioItems || []) {
        const key = audio.displayName || audio.language || 'default';
        if (!tracks.has(key) || (audio.bitrate || 0) > (tracks.get(key).bitrate || 0)) tracks.set(key, audio);
    }
    return [...tracks.values()];
}

function mapYoutubeStreams(data) {
    const ytFormats = [];
    const urls = [];
    const addUrl = url => { if (!urls.includes(url)) urls.push(url); };

    for (const item of data.muxed || []) {
        const demuxer = item.mimeType?.includes('webm') ? 'webm' : 'mp4';
        let videoUrl = item.url;
        if (!videoUrl.includes('.mp4') && !videoUrl.includes('.webm')) videoUrl += `#video.${demuxer}`;
        ytFormats.push({ videoUrl, audioUrl: null, width: item.width || 0, height: item.height || 0,
            bitrate: item.bitrate || 0, contentLength: item.contentLength || 0, demuxer,
            codec: getCodec(item.mimeType), label: getLabel(item.height, item.width), hasAudio: true, audioTrack: null });
        addUrl(videoUrl);
    }

    const audioTracks = bestAudioTracks(data.audio);
    for (const video of data.video || []) {
        const demuxer = video.mimeType?.includes('webm') ? 'webm' : 'mp4';
        let videoUrl = video.url;
        if (!videoUrl.includes('.mp4') && !videoUrl.includes('.webm')) videoUrl += `#video.${demuxer}`;
        if (audioTracks.length) {
            for (const audio of audioTracks) {
                ytFormats.push({ videoUrl, audioUrl: taggedAudioUrl(audio), width: video.width || 0,
                    height: video.height || 0, bitrate: (video.bitrate || 0) + (audio.bitrate || 0),
                    contentLength: video.contentLength || 0, demuxer, codec: getCodec(video.mimeType),
                    label: getLabel(video.height, video.width), hasAudio: true,
                    audioTrack: audio.trackId ? { id: audio.trackId, displayName: audio.displayName,
                        display_name: audio.displayName, language: audio.language || 'und', lang: audio.language || 'und',
                        audioIsDefault: audio.isDefault, audio_is_default: audio.isDefault } : null });
            }
        } else {
            ytFormats.push({ videoUrl, audioUrl: null, width: video.width || 0, height: video.height || 0,
                bitrate: video.bitrate || 0, contentLength: video.contentLength || 0, demuxer,
                codec: getCodec(video.mimeType), label: getLabel(video.height, video.width), hasAudio: false, audioTrack: null });
        }
        addUrl(videoUrl);
    }
    for (const audio of data.audio || []) addUrl(taggedAudioUrl(audio));
    return { ytFormats, urls };
}

function getYoutubeVideoId() {
    try {
        const url = new URL(location.href);
        if (url.hostname.includes('youtube.com')) return /^\/(embed|shorts|live)\//.test(url.pathname) ? url.pathname.split('/')[2] : url.searchParams.get('v');
        if (url.hostname.includes('youtu.be')) return url.pathname.slice(1);
    } catch (_) {}
    return null;
}

function reportYoutubeData(data, isManualScan = false) {
    if (!youtubeDetectionEnabled || !data?.videoDetails) return;
    const title = data.videoDetails.title || document.title;
    const { ytFormats, urls } = mapYoutubeStreams(data);
    if (ytFormats.length) chrome.runtime.sendMessage({ action: 'reportDetectedMedia', urls, pageTitle: title,
        pageUrl: location.href, is_youtube: true, ytFormats, ytSubtitles: data.subtitles || null, isManualScan: !!isManualScan });
    for (const audio of bestAudioTracks(data.audio)) chrome.runtime.sendMessage({ action: 'reportDetectedMedia',
        urls: [taggedAudioUrl(audio)], pageTitle: `${title} - ${audio.displayName}`, pageUrl: location.href, is_youtube: false, isManualScan: !!isManualScan });
    for (const subtitle of data.subtitles || []) chrome.runtime.sendMessage({ action: 'reportDetectedMedia',
        urls: [`${subtitle.vttUrl}#subtitle.vtt`], pageTitle: `${title} - ${subtitle.displayName}`,
        pageUrl: location.href, is_youtube: false, isManualScan: !!isManualScan });
}

function onoFormatYt(data) {
    return !!(data && ((data.muxed || []).length || (data.video || []).length || (data.audio || []).length));
}

function jadwalNyobaManehYt(videoId) {
    const cacah = cacahGagalYt.get(videoId) || 0;
    if (cacah > 6 || timerNyobaManehYt) return;
    const jeda = Math.min(800 * Math.pow(2, Math.max(0, cacah - 1)), 8000);
    cathetYt('jadwal nyoba maneh', videoId, cacah, jeda);
    timerNyobaManehYt = setTimeout(() => {
        timerNyobaManehYt = null;
        if (youtubeDetectionEnabled && getYoutubeVideoId() === videoId && lastVideoId !== videoId) checkForVideoChange(false);
    }, jeda);
}

function checkForVideoChange(forceManual = false) {
    if (!youtubeDetectionEnabled) return;
    const videoId = getYoutubeVideoId();
    if (!videoId || (!forceManual && videoId === lastVideoId)) return;
    if (extractYtMlaku.has(videoId)) { cathetYt('extract isih mlaku', videoId); return; }
    const videoIdDicoba = videoId;
    const segerno = (cacahGagalYt.get(videoId) || 0) > 0;
    extractYtMlaku.add(videoId);
    cathetYt('extract diwiwiti', videoId, segerno ? 'segerno' : 'biasa');
    let wisDiwangsuli = false;
    const timerEntuk = setTimeout(() => {
        if (wisDiwangsuli) return;
        extractYtMlaku.delete(videoIdDicoba);
        cacahGagalYt.set(videoIdDicoba, (cacahGagalYt.get(videoIdDicoba) || 0) + 1);
        cathetYt('extract ora diwangsuli 15 detik', videoIdDicoba);
        jadwalNyobaManehYt(videoIdDicoba);
    }, 15000);
    chrome.runtime.sendMessage({ action: 'extract', videoId, segerno }, response => {
        wisDiwangsuli = true;
        clearTimeout(timerEntuk);
        extractYtMlaku.delete(videoIdDicoba);
        void chrome.runtime.lastError;
        if (!youtubeDetectionEnabled) return;
        if (response?.success && onoFormatYt(response.data)) {
            cacahGagalYt.delete(videoIdDicoba);
            if (getYoutubeVideoId() === videoIdDicoba) {
                if (forceManual || lastVideoId !== videoIdDicoba) reportYoutubeData(response.data, forceManual);
                lastVideoId = videoIdDicoba;
                cathetYt('kedeteksi', videoIdDicoba);
            } else {
                cathetYt('asil kanggo video lawas, disimpen cache background', videoIdDicoba);
                checkForVideoChange(false);
            }
        } else if (response?.disabled) {
            cathetYt('deteksi dipateni', videoIdDicoba);
        } else {
            cacahGagalYt.set(videoIdDicoba, (cacahGagalYt.get(videoIdDicoba) || 0) + 1);
            cathetYt('extract gagal utawa kosong', videoIdDicoba, response?.error || 'asil kosong');
            if (getYoutubeVideoId() === videoIdDicoba) jadwalNyobaManehYt(videoIdDicoba);
            else checkForVideoChange(false);
        }
    });
}

function syncYoutubeDetection(ytValue) {
    if (ytValue !== undefined) youtubeDetectionEnabled = flagEnabled(ytValue);
    if (!youtubeDetectionEnabled) {
        if (youtubeDetectionTimer) clearInterval(youtubeDetectionTimer);
        if (timerNyobaManehYt) clearTimeout(timerNyobaManehYt);
        youtubeDetectionTimer = null;
        timerNyobaManehYt = null;
        extractYtMlaku.clear();
        lastVideoId = '';
        return;
    }
    if (!youtubeDetectionTimer) youtubeDetectionTimer = setInterval(() => checkForVideoChange(false), 1000);
    checkForVideoChange(false);
}

for (const jenengAcara of ['yt-navigate-finish', 'yt-page-data-updated']) {
    document.addEventListener(jenengAcara, () => checkForVideoChange(false), true);
}
document.addEventListener('yt-navigate-start', acara => {
    if (!youtubeDetectionEnabled) return;
    cathetYt('yt-navigate-start');
    let videoId = null;
    try {
        const pungkasan = acara.detail?.endpoint || acara.detail?.[0]?.endpoint;
        videoId = pungkasan?.watchEndpoint?.videoId || pungkasan?.reelWatchEndpoint?.videoId;
    } catch (_) {}
    if (videoId && videoId !== lastVideoId) chrome.runtime.sendMessage({ action: 'extract', videoId }, () => void chrome.runtime.lastError);
    setTimeout(() => checkForVideoChange(false), 300);
    setTimeout(() => checkForVideoChange(false), 900);
}, true);
window.addEventListener('popstate', () => checkForVideoChange(false));
window.addEventListener('hashchange', () => checkForVideoChange(false));
window.addEventListener('focus', () => checkForVideoChange(false));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForVideoChange(false); });

chrome.storage.local.get(['youtube-detection', 'yt-debug'], result => {
    debugYtUrip = flagEnabled(result['yt-debug'], false);
    syncYoutubeDetection(result['youtube-detection']);
});
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes['yt-debug']) debugYtUrip = flagEnabled(changes['yt-debug'].newValue, false);
    if (changes['youtube-detection']) syncYoutubeDetection(changes['youtube-detection'].newValue);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.action === 'manualScanTab') {
        checkForVideoChange(true);
        if (sendResponse) sendResponse({ success: true });
    }
});
