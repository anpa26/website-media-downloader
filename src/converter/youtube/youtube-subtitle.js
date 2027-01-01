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


function wacaDurasiMp4(data) {
    try {
        const tampilan = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const golekKothak = (wiwit, pungkasan, jinis) => {
            let posisi = wiwit;
            while (posisi + 8 <= pungkasan) {
                let ukuran = tampilan.getUint32(posisi);
                const jeneng = String.fromCharCode(tampilan.getUint8(posisi + 4), tampilan.getUint8(posisi + 5), tampilan.getUint8(posisi + 6), tampilan.getUint8(posisi + 7));
                let sirah = 8;
                if (ukuran === 1) {
                    if (posisi + 16 > pungkasan) return null;
                    ukuran = tampilan.getUint32(posisi + 8) * 0x100000000 + tampilan.getUint32(posisi + 12);
                    sirah = 16;
                } else if (ukuran === 0) {
                    ukuran = pungkasan - posisi;
                }
                if (!Number.isSafeInteger(ukuran) || ukuran < sirah || posisi + ukuran > pungkasan) return null;
                if (jeneng === jinis) return { isi: posisi + sirah, pungkasan: posisi + ukuran };
                posisi += ukuran;
            }
            return null;
        };
        const moov = golekKothak(0, data.byteLength, 'moov');
        if (!moov) return 0;
        const mvhd = golekKothak(moov.isi, moov.pungkasan, 'mvhd');
        if (!mvhd) return 0;
        const versi = tampilan.getUint8(mvhd.isi);
        const skala = versi === 1 ? tampilan.getUint32(mvhd.isi + 20) : tampilan.getUint32(mvhd.isi + 12);
        let durasi = versi === 1 ? Number(tampilan.getBigUint64(mvhd.isi + 24)) : tampilan.getUint32(mvhd.isi + 16);
        if (!durasi) {
            const mvex = golekKothak(moov.isi, moov.pungkasan, 'mvex');
            const mehd = mvex ? golekKothak(mvex.isi, mvex.pungkasan, 'mehd') : null;
            if (mehd) durasi = tampilan.getUint8(mehd.isi) === 1 ? Number(tampilan.getBigUint64(mehd.isi + 4)) : tampilan.getUint32(mehd.isi + 4);
        }
        return skala > 0 && durasi > 0 ? durasi / skala : 0;
    } catch (e) {
        return 0;
    }
}

function watesiSubtitleNangDurasi(teks, durasiMaks) {
    const durasiKaweruhan = Number.isFinite(durasiMaks) && durasiMaks > 0;
    const dadiDetik = cap => {
        const bagean = String(cap).trim().split(':').map(Number);
        return bagean.length === 3 ? bagean[0] * 3600 + bagean[1] * 60 + bagean[2] : NaN;
    };
    const dadiCapWektu = detik => {
        const jam = Math.floor(detik / 3600);
        const menit = Math.floor((detik % 3600) / 60);
        const sekon = (detik % 60).toFixed(3).padStart(6, '0');
        return `${String(jam).padStart(2, '0')}:${String(menit).padStart(2, '0')}:${sekon}`;
    };
    const blok = String(teks || '').trim().split(/\n{2,}/);
    const njero = [];
    for (const siji of blok.slice(1)) {
        const baris = siji.split('\n');
        const indeks = baris.findIndex(b => b.includes(' --> '));
        if (indeks === -1) continue;
        const [capWiwit, capPungkasan] = baris[indeks].split(' --> ');
        const detikWiwit = dadiDetik(capWiwit);
        const detikPungkasan = dadiDetik(capPungkasan);
        if (!Number.isFinite(detikWiwit) || !Number.isFinite(detikPungkasan)) continue;
        if (durasiKaweruhan && detikWiwit >= durasiMaks) continue;
        const wates = durasiKaweruhan ? durasiMaks : detikWiwit + 10;
        const pungkasanAnyar = Math.min(detikPungkasan, wates);
        if (pungkasanAnyar <= detikWiwit) continue;
        baris[indeks] = `${dadiCapWektu(detikWiwit)} --> ${dadiCapWektu(pungkasanAnyar)}`;
        njero.push(baris.join('\n'));
    }
    return njero.length ? 'WEBVTT\n\n' + njero.join('\n\n') + '\n' : null;
}

async function embedSubtitlesWithLibAV(videoBlob, subData, containerFormat, filename, downloadMethod, loadingBar, returnBlob = false) {
    console.log("embedSubtitlesWithLibAV: Starting...");
    const statusInfo = loadingBar ? loadingBar.parentNode.querySelector('.download-status-info') : null;
    if (statusInfo) statusInfo.textContent = "Initializing LibAV...";
    if (loadingBar) loadingBar.setAttribute('indeterminate', 'true');

    let libav = null;
    let ffmpegLog = "";
    const origLog = console.log;
    const origErr = console.error;

    try {
        console.log("embedSubtitlesWithLibAV: Selecting LibAV variant...");
        const isMp4 = containerFormat === 'mp4';
        if (!isMp4) throw new Error('Subtitle embedding only supports MP4 container');
        const libavVar = 'LibAV_h264';
        const libavScript = 'libraries/libav.js';

        if (!window[libavVar] || !window[libavVar].LibAV) {
            console.log("embedSubtitlesWithLibAV: Loading script " + libavScript);
            const script = document.createElement('script');
            script.src = browser.runtime.getURL(libavScript);
            document.head.appendChild(script);
            await new Promise(resolve => {
                script.onload = () => {
                    console.log("embedSubtitlesWithLibAV: Script loaded: " + libavScript);
                    resolve();
                };
            });
        }

        console.log = function(...args) {
            ffmpegLog += args.join(" ") + "\n";
            origLog.apply(console, args);
        };
        console.error = function(...args) {
            ffmpegLog += args.join(" ") + "\n";
            origErr.apply(console, args);
        };

        console.log("embedSubtitlesWithLibAV: Initializing LibAV instance...");
        libav = await window[libavVar].LibAV({
            noworker: false,
            base: browser.runtime.getURL('libraries'),
            toImport: browser.runtime.getURL('libraries/libav.js')
        });
        console.log("embedSubtitlesWithLibAV: LibAV instance ready.");

        if (statusInfo) statusInfo.textContent = "Reading video data...";
        const videoBuf = await videoBlob.arrayBuffer();
        const videoData = new Uint8Array(videoBuf);

        const videoFile = 'input_video' + (isMp4 ? '.mp4' : '.mkv');
        const outputFile = 'output' + (isMp4 ? '.mp4' : '.mkv');

        await libav.writeFile(videoFile, videoData);

        const ffmpegArgs = ["-y", "-i", videoFile];

        let durasiMedia = wacaDurasiMp4(videoData);
        if (!durasiMedia && typeof libav.ffprobe === 'function') {
            try {
                const wiwitLog = ffmpegLog.length;
                await libav.ffprobe(['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', videoFile]);
                const ketemu = ffmpegLog.slice(wiwitLog).match(/\d+(?:\.\d+)?/g);
                if (ketemu) durasiMedia = parseFloat(ketemu[ketemu.length - 1]) || 0;
            } catch (e) {}
        }

        const normalizedSubData = (globalThis.mediaCompute?.run
            ? await globalThis.mediaCompute.run('subtitle-normalize', { items: subData })
            : subData.map(item => ({ ...item, text: normalizeVttForMux(item.text) })).filter(item => item.text))
            .map(item => ({ ...item, text: watesiSubtitleNangDurasi(item.text, durasiMedia) }))
            .filter(item => item.text);
        if (!normalizedSubData.length) throw new Error('No valid subtitle cues to embed');

        for (let i = 0; i < normalizedSubData.length; i++) {
            const subFile = `sub_${i}.vtt`;
            const subEncoder = new TextEncoder();
            const subBytes = subEncoder.encode(normalizedSubData[i].text);
            await libav.writeFile(subFile, subBytes);
            ffmpegArgs.push("-i", subFile);
        }

        ffmpegArgs.push("-map", "0");
        for (let i = 0; i < normalizedSubData.length; i++) {
            ffmpegArgs.push("-map", `${i + 1}`);
        }

        ffmpegArgs.push("-c:v", "copy", "-c:a", "copy");
        if (isMp4) {
            ffmpegArgs.push("-c:s", "mov_text");
        } else {
            ffmpegArgs.push("-c:s", "srt");
        }

        for (let i = 0; i < normalizedSubData.length; i++) {
            const name = normalizedSubData[i].displayName || `Subtitle ${i+1}`;
            ffmpegArgs.push(`-metadata:s:s:${i}`, `title=${name}`);
        }

        if (isMp4) ffmpegArgs.push("-movflags", "+faststart");
        ffmpegArgs.push(outputFile);

        if (statusInfo) statusInfo.textContent = "Embedding subtitles with LibAV...";
        const exitCode = await libav.ffmpeg(ffmpegArgs);
        console.log("LibAV ffmpeg exit code:", exitCode);

        let data;
        try {
            data = await libav.readFile(outputFile);
        } catch (readErr) {
            throw new Error("Embedding subtitles failed. Output file not created. Exit code: " + exitCode);
        }

        const mimeType = isMp4 ? 'video/mp4' : 'video/x-matroska';
        const blob = new Blob([data.buffer], { type: mimeType });

        const finalFilename = filename.replace(/\.[^/.]+$/, "") + (isMp4 ? '.mp4' : '.mkv');

        if (returnBlob) return blob;

        if (typeof finalizeDownload === 'function') {
            await finalizeDownload(blob, finalFilename, downloadMethod, loadingBar);
        } else {
            const finalBlobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = finalBlobUrl;
            a.download = finalFilename;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(finalBlobUrl); }, 2000);
        }
    } catch (e) {
        console.error("FFmpeg subtitle embedding failed:", e);
        if (typeof alert === 'function') alert("FFmpeg Error: " + (e.stack || e.message || e) + "\n\nFFmpeg Log:\n" + ffmpegLog);
        throw e;
    } finally {
        console.log = origLog;
        console.error = origErr;
        if (libav) {
            try {
                const terminatePromise = libav.terminate();
                await Promise.race([
                    terminatePromise,
                    new Promise((_, reject) => setTimeout(() => reject(new Error("LibAV terminate timeout")), 2000))
                ]);
                console.log("embedSubtitlesWithLibAV: LibAV instance terminated.");
            } catch (te) {
                console.warn("embedSubtitlesWithLibAV: Failed to terminate LibAV instance:", te);
            }
        }
    }
}
