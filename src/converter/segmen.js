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



function waitForSegmentRetry(delay, checkCancel) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, delay);
    if (!checkCancel) return;
    const interval = setInterval(() => {
      if (!checkCancel()) return;
      clearTimeout(timer);
      clearInterval(interval);
      reject(new Error("Cancelled"));
    }, Math.min(250, delay));
    setTimeout(() => clearInterval(interval), delay + 10);
  });
}

const segmentRetryNotBeforePerStream = new Map();
const segmentFatalErrors = new Map();

function throwIfSegmentFatal(pauseKey) {
  if (!pauseKey) return;
  const fatal = segmentFatalErrors.get(pauseKey);
  if (!fatal) return;
  if (Date.now() - fatal.time > 15000) {
    segmentFatalErrors.delete(pauseKey);
    return;
  }
  throw fatal.error;
}

function rememberSegmentFatal(pauseKey, error, status) {
  if (!pauseKey || !status) return;
  if (status === 408 || status === 425 || status === 429 || status >= 500) return;
  segmentFatalErrors.set(pauseKey, { error, time: Date.now() });
}

function getSegmentRetryDelay(response, attempt) {
  const retryAfter = response?.headers?.get?.("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - Date.now();
    if (Number.isFinite(delay) && delay > 0) return Math.min(60000, delay);
  }
  return Math.min(15000, 750 * (2 ** (attempt - 1))) + Math.floor(Math.random() * 500);
}

async function waitForStreamCooldown(checkCancel, pauseKey) {
  if (!pauseKey) return;
  const delay = (segmentRetryNotBeforePerStream.get(pauseKey) || 0) - Date.now();
  if (delay > 0) await waitForSegmentRetry(delay, checkCancel);
}
function cathetCooldownStream(pauseKey, delay) {
  if (!pauseKey) return;
  const nganti = Date.now() + delay;
  if (nganti > (segmentRetryNotBeforePerStream.get(pauseKey) || 0)) {
    segmentRetryNotBeforePerStream.set(pauseKey, nganti);
  }
}

async function waitForSegmentPause(pauseKey, checkCancel) {
  while (pauseKey && globalThis.activePauses?.has(pauseKey)) {
    if (checkCancel?.()) throw new Error("Cancelled");
    await new Promise(resolve => setTimeout(resolve, 200));
  }
}


function gawePengawasSegmen(signalNjaba, watesMacet = 10000) {
  const pengawas = new AbortController();
  let wektu = null;
  const uripno = () => {
    clearTimeout(wektu);
    wektu = setTimeout(() => pengawas.abort(new Error("Segment download stalled")), watesMacet);
  };
  const terusno = () => pengawas.abort(signalNjaba.reason);
  if (signalNjaba) {
    if (signalNjaba.aborted) terusno();
    else signalNjaba.addEventListener("abort", terusno, { once: true });
  }
  uripno();
  return {
    signal: pengawas.signal,
    onoData: uripno,
    rampung: () => {
      clearTimeout(wektu);
      if (signalNjaba) signalNjaba.removeEventListener("abort", terusno);
    }
  };
}

async function fetchSegmentWithRetry(url, options, checkCancel, pauseKey = null, maxAttempts = 3) {
  throwIfSegmentFatal(pauseKey);
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (checkCancel?.()) throw new Error("Cancelled");
    try {
      await waitForSegmentPause(pauseKey, checkCancel);
      await waitForStreamCooldown(checkCancel, pauseKey);
      const pengawas = gawePengawasSegmen(options?.signal, 15000);
      let response;
      try {
        response = await fetchWithCache(url, { ...options, signal: pengawas.signal });
      } finally {
        pengawas.rampung();
      }
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status} while downloading segment: ${url}`);
      error.status = response.status;
      error.response = response;
      throw error;
    } catch (error) {
      if (error?.message === "Cancelled" || checkCancel?.() || (error?.name === "AbortError" && options?.signal?.aborted)) {
        throw new Error("Cancelled");
      }
      lastError = error;
      const status = Number(error?.status || 0);
      const retryable = status === 0 || status === 408 || status === 425 || status === 429 || status >= 500;
      if (!retryable) rememberSegmentFatal(pauseKey, error, status);
      if (!retryable || attempt === maxAttempts) break;
      const delay = getSegmentRetryDelay(error.response, attempt);
      cathetCooldownStream(pauseKey, delay);
      console.warn(`Segment retry ${attempt}/${maxAttempts - 1} in ${delay}ms: ${url}`, error);
      await waitForSegmentRetry(delay, checkCancel);
    }
  }
  throw lastError || new Error(`Failed to download segment: ${url}`);
}

async function fetchSegmentBufferWithRetry(url, options, checkCancel, pauseKey = null, maxAttempts = 3) {
  throwIfSegmentFatal(pauseKey);
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (checkCancel?.()) throw new Error("Cancelled");
    let pengawas = null;
    try {
      await waitForStreamCooldown(checkCancel, pauseKey);
      pengawas = gawePengawasSegmen(options?.signal, 10000);
      let response;
      try {
        response = await fetchWithCache(url, { ...options, signal: pengawas.signal });
      } catch (galatFetch) {
        pengawas.rampung();
        throw galatFetch;
      }
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} while downloading segment: ${url}`);
        error.status = response.status;
        error.response = response;
        throw error;
      }
      const dikarepno = Number(response.headers.get("content-length")) || 0;
      if (!response.body) {
        try {
          const kabeh = await response.arrayBuffer();
          if (dikarepno > 0 && kabeh.byteLength !== dikarepno) throw new Error(`Segment incomplete: ${kabeh.byteLength} of ${dikarepno} bytes: ${url}`);
          return kabeh;
        } finally {
          pengawas.rampung();
        }
      }
      const reader = response.body.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        await waitForSegmentPause(pauseKey, checkCancel);
        pengawas.onoData();
        const { done, value } = await reader.read();
        if (done) break;
        pengawas.onoData();
        chunks.push(value); total += value.byteLength;
      }
      pengawas.rampung();
      if (dikarepno > 0 && total !== dikarepno) throw new Error(`Segment incomplete: ${total} of ${dikarepno} bytes: ${url}`);
      const result = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
      return result.buffer;
    } catch (error) {
      try { pengawas?.rampung(); } catch (_) {}
      if (error?.message === "Cancelled" || checkCancel?.() || (error?.name === "AbortError" && options?.signal?.aborted)) throw new Error("Cancelled");
      lastError = error;
      const status = Number(error?.status || 0);
      const retryable = status === 0 || status === 408 || status === 425 || status === 429 || status >= 500;
      if (!retryable) rememberSegmentFatal(pauseKey, error, status);
      if (!retryable || attempt === maxAttempts) break;
      const delay = getSegmentRetryDelay(error.response, attempt);
      cathetCooldownStream(pauseKey, delay);
      console.warn(`Segment body retry ${attempt}/${maxAttempts - 1} in ${delay}ms: ${url}`, error);
      await waitForSegmentRetry(delay, checkCancel);
    }
  }
  throw lastError || new Error(`Failed to download segment: ${url}`);
}
