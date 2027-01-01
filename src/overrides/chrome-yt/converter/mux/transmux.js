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



async function rapiknoHasilTransmux(blob) {
  if (typeof rapiknoMp4Seek !== 'function') return blob;
  try {
    return await rapiknoMp4Seek(blob) || blob;
  } catch (e) {
    return blob;
  }
}

async function transmuxToMp4(tsBlobs, onProgress = null) {
  console.log("Starting transmuxing with mux.js. Segments count:", tsBlobs.length);
  if (globalThis.mediaCompute?.run) {
    try {
      onProgress?.(0);
      const output = await globalThis.mediaCompute.run('transmux', { inputs: tsBlobs }, [], onProgress);
      if (output) return { blob: await rapiknoHasilTransmux(new Blob([output], { type: 'video/mp4' })), ext: '.mp4' };
    } catch (error) {
      console.warn('Worker transmux failed; using the compatible fallback.', error);
    }
  }

  await ensureMuxJsLoaded();
  if (typeof muxjs === 'undefined') {
    console.error("muxjs is NOT defined! Integration check failed.");
    return { blob: new Blob(tsBlobs, { type: "video/mp2t" }), ext: '.ts' };
  }

  return new Promise(async (resolve) => {
    try {
      await ensureOptionalLibraryLoaded('workers/mp4_duration.js', 'mp4Duration');
      const transmuxer = new muxjs.mp4.Transmuxer();
      let durationFinalizer = null;
      const mp4Chunks = [];
      let initSegment = null;

      transmuxer.on('data', (event) => {

        if (event.initSegment) {
          if (!initSegment) {
            durationFinalizer = mp4Duration.createFinalizer(event.initSegment);
            initSegment = durationFinalizer.initSegment;
            mp4Chunks.push(initSegment);
            console.log("Init segment collected, size:", initSegment.byteLength);
          }
        }

        if (event.data) {
          durationFinalizer.addFragment(event.data);
          mp4Chunks.push(event.data);
        }
      });

      const inputChunkSize = 8 * 1024 * 1024 - ((8 * 1024 * 1024) % 188);
      const totalBytes = tsBlobs.reduce((sum, blob) => sum + Number(blob?.size || blob?.byteLength || 0), 0);
      let processedBytes = 0;
      const flushTransmuxer = () => {
        if (!transmuxer.transmuxPipeline_ || transmuxer.transmuxPipeline_.headOfPipeline) transmuxer.flush();
      };
      onProgress?.(0);
      for (const input of tsBlobs) {
        if (input instanceof Blob && input.size > inputChunkSize) {
          for (let offset = 0; offset < input.size; offset += inputChunkSize) {
            const part = input.slice(offset, Math.min(offset + inputChunkSize, input.size));
            transmuxer.push(new Uint8Array(await part.arrayBuffer()));
            flushTransmuxer();
            processedBytes += part.size;
            onProgress?.(totalBytes > 0 ? Math.min(99, processedBytes / totalBytes * 100) : 0);
            await new Promise(resolve => setTimeout(resolve, 0));
          }
        } else {
          const bytes = input instanceof Blob ? new Uint8Array(await input.arrayBuffer()) : new Uint8Array(input);
          transmuxer.push(bytes);
          flushTransmuxer();
          processedBytes += bytes.byteLength;
          onProgress?.(totalBytes > 0 ? Math.min(99, processedBytes / totalBytes * 100) : 0);
        }
      }
      flushTransmuxer();

      if (mp4Chunks.length === 0) {
        console.warn("Transmuxing produced no data. Returning original TS.");
        resolve({ blob: new Blob(tsBlobs, { type: "video/mp2t" }), ext: '.ts' });
      } else {
        durationFinalizer.finish();
        console.log("Transmuxing complete. Total chunks:", mp4Chunks.length);
        onProgress?.(100);
        resolve({ blob: await rapiknoHasilTransmux(new Blob(mp4Chunks, { type: 'video/mp4' })), ext: '.mp4' });
      }
    } catch (err) {
      console.error("Transmuxing error:", err);
      resolve({ blob: new Blob(tsBlobs, { type: "video/mp2t" }), ext: '.ts' });
    }
  });
}

async function gabungkanVideoAudioKeTs(vBlob, aBlob, extVideo, extAudio) {
  let contoMesin = null;
  const logAsli = console.log;
  const errAsli = console.error;
  let logFfmpeg = "";
  const tebakExt = async (blob, jatuh) => {
    try {
      const awal = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
      if (awal[0] === 0x47) return '.ts';
      const hex = Array.from(awal).map(b => b.toString(16).padStart(2, '0')).join('');
      if (hex.includes('66747970') || hex.includes('73747970')) return '.mp4';
      if (awal[0] === 0xFF && (awal[1] & 0xF6) === 0xF0) return '.aac';
      if (awal[0] === 0xFF && (awal[1] & 0xE0) === 0xE0) return '.mp3';
      if (awal[0] === 0x49 && awal[1] === 0x44 && awal[2] === 0x33) return '.mp3';
    } catch (e) {}
    return jatuh || '.mp4';
  };
  try {
    console.log = function(...args) {
      logFfmpeg += args.join(" ") + "\n";
      logAsli.apply(console, args);
    };
    console.error = function(...args) {
      logFfmpeg += args.join(" ") + "\n";
      errAsli.apply(console, args);
    };
    const jenengVar = 'LibAV_h264';
    if (!window[jenengVar] || !window[jenengVar].LibAV) {
      const skrip = document.createElement('script');
      skrip.src = browser.runtime.getURL('libraries/libav.js');
      document.head.appendChild(skrip);
      await new Promise((tampa, tolak) => {
        skrip.onload = () => tampa();
        skrip.onerror = () => tolak(new Error('Mesin mux ora iso dimuat.'));
      });
    }
    if (!window[jenengVar] || !window[jenengVar].LibAV) throw new Error('Mesin mux ora kasedhiya.');
    contoMesin = await window[jenengVar].LibAV({
      noworker: false,
      base: browser.runtime.getURL('libraries'),
      toImport: browser.runtime.getURL('libraries/libav.js')
    });
    const berkasVideo = 'input_video' + (vBlob ? await tebakExt(vBlob, extVideo) : (extVideo || '.mp4'));
    const berkasAudio = 'input_audio' + (aBlob ? await tebakExt(aBlob, extAudio) : (extAudio || '.mp4'));
    if (vBlob) await contoMesin.writeFile(berkasVideo, new Uint8Array(await vBlob.arrayBuffer()));
    if (aBlob) await contoMesin.writeFile(berkasAudio, new Uint8Array(await aBlob.arrayBuffer()));
    const argumen = ["-y"];
    if (vBlob) argumen.push("-i", berkasVideo);
    if (aBlob) argumen.push("-i", berkasAudio);
    if (vBlob && aBlob) argumen.push("-map", "0:v:0", "-map", "1:a:0");
    else argumen.push("-map", "0");
    argumen.push("-c", "copy", "-muxdelay", "0", "-muxpreload", "0", "output.ts");
    const kodeMetu = await contoMesin.ffmpeg(argumen);
    let dataMetu = null;
    try {
      dataMetu = await contoMesin.readFile("output.ts");
    } catch (e) {}
    if (kodeMetu !== 0 || !dataMetu || dataMetu.byteLength < 188) {
      throw new Error("Muxing menyang TS gagal. Exit code: " + kodeMetu + "\n" + logFfmpeg.substring(logFfmpeg.length - 2000));
    }
    return new Blob([dataMetu.buffer], { type: 'video/mp2t' });
  } finally {
    console.log = logAsli;
    console.error = errAsli;
    if (contoMesin) {
      try { await contoMesin.terminate(); } catch (e) {}
    }
  }
}
