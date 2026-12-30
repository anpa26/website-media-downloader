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




let sudahMuatListAwal = false;
let setelanStrukturalPalingAnyar = null;
let butuhRefreshSelektifSawiseLoad = false;
const KUNCI_SETELAN_STRUKTURAL = ['group-by-type', 'manual-scan', 'manual-scan-keep-tabs', 'only-video', 'only-audio', 'only-stream', 'only-image', 'only-subtitle', 'only-file', 'hide-segments', 'disable-deduplication', 'min-file-size', 'min-file-size-custom', 'image-min-side', 'image-min-side-custom', 'image-min-file-size', 'image-min-file-size-custom', 'hide-image-without-size', 'media-sort-order', 'limit-media-list', 'limit-media-list-custom', 'optimize-low-end'];

function apakahItemCocokPanelusuran(item, lowerQuery) {
  if (!lowerQuery) return true;
  const { bestRequest } = item;
  const pageTitle = (bestRequest.pageTitle || '').toLowerCase();
  const headline = getFileName(bestRequest.originalUrl, 200).toLowerCase();
  const resolvedName = (item.resolvedFilename || '').toLowerCase();
  const url = (bestRequest.originalUrl || '').toLowerCase();
  const type = (item.type || '').toLowerCase();
  let hostname = '';
  try { hostname = new URL(bestRequest.originalUrl).hostname.toLowerCase(); } catch(e) {}
  return pageTitle.includes(lowerQuery) || headline.includes(lowerQuery) || resolvedName.includes(lowerQuery) || url.includes(lowerQuery) || hostname.includes(lowerQuery) || type.includes(lowerQuery);
}

function sidikJariItemMedia(item) {
  const r = item?.bestRequest || {};
  const ringkesanFormat = Array.isArray(r.ytFormats)
    ? r.ytFormats.map(f => `${f.itag || ''}:${f.width || ''}x${f.height || ''}:${f.label || ''}`).join(',')
    : '';
  const ringkesanSubtitle = Array.isArray(item?.ytSubtitles)
    ? item.ytSubtitles.map(s => `${s.displayName || s.language || ''}:${s.vttUrl || ''}`).join(',')
    : '';
  return [
    parseInt(r.size) || 0,
    item?.resolvedFilename || '',
    item?.type || '',
    Array.isArray(r.ytFormats) ? r.ytFormats.length : 0,
    ringkesanFormat,
    ringkesanSubtitle,
    r.pageTitle || '',
    item?.hasQuality ? 1 : 0,
    r.timeStamp || r.timestamp || 0,
    parseInt(r.imageWidth) || 0,
    parseInt(r.imageHeight) || 0
  ].join('|');
}

function sidikJariItemTampil(item) {
  const r = item?.bestRequest || {};
  return [
    item?.resolvedFilename || '',
    item?.type || '',
    Array.isArray(r.ytFormats) ? r.ytFormats.length : 0,
    item?.downloadId !== undefined ? String(item.downloadId) : ''
  ].join('|');
}

async function sidikJariModelTampil(itemsBaru, unduhanAktif) {
  let hash = 2166136261;
  let wektuKerjaPungkasan = performance.now();
  const ngasoNalikaPerlu = async () => {
    const kini = performance.now();
    if (kini - wektuKerjaPungkasan >= 16) {
      await new Promise(selesai => requestAnimationFrame(selesai));
      wektuKerjaPungkasan = performance.now();
    }
  };
  const campur = (nilai) => { hash = campurSidikJari(nilai, hash); };
  for (const item of itemsBaru || []) {
    await ngasoNalikaPerlu();
    campur(getMediaRenderKey(item?.bestRequest?.originalUrl || item?.bestRequest?.url || '', item?.type || 'file'));
    campur(item?.resolvedFilename || '');
    campur(item?.type || '');
    campur(parseInt(item?.bestRequest?.size) || 0);
    campur(Array.isArray(item?.bestRequest?.ytFormats) ? item.bestRequest.ytFormats.length : 0);
    campur(item?.downloadId !== undefined ? String(item.downloadId) : '');
  }
  campur(Object.keys(unduhanAktif || {}).sort().join(','));
  campur(activeGroup || '');
  campur(document.getElementById('search-bar')?.value.trim() || '');
  return hash;
}

function segarnoKatranganKartu(el, item) {
  const r = item?.bestRequest || {};
  if (!el) return;
  if (r.size !== undefined && r.size !== null) el.dataset.size = r.size;
  const katrangan = el.querySelector('.media-description');
  if (!katrangan) return;
  let labelResolusi = '';
  if (Array.isArray(r.ytFormats) && r.ytFormats.length > 0 && r.ytFormats[0].label) labelResolusi = ` • ${r.ytFormats[0].label}`;
  const nilaiWektu = Number(r.timeStamp || r.timestamp) || 0;
  const teksWektu = nilaiWektu > 0 ? new Date(nilaiWektu).toLocaleTimeString() : '';
  katrangan.dataset.mediaResolution = labelResolusi;
  katrangan.dataset.mediaTime = teksWektu;
  katrangan.textContent = [katrangan.dataset.mediaHost || '', getHumanReadableSize(r.size) + labelResolusi, teksWektu].filter(Boolean).join(' • ');
}

function busakKunciRenderSakaUrl(url, type = 'file') {
  if (!url) return;
  renderedMediaUrls.delete(url);
  renderedMediaUrls.delete(getMediaRenderKey(url, type));
  for (const p of ['video', 'stream', 'audio', 'file']) renderedMediaUrls.delete(`${p}:${url}`);
}

function busakKunciRender(el) {
  if (!el) return;
  const urls = [el.dataset?.url, el.dataset?.originalUrl].filter(Boolean);
  for (const u of urls) busakKunciRenderSakaUrl(u, el.dataset?.type || 'file');
}

let generasiModelMedia = 0;
let refreshSelektifKotor = false;
let refreshSelektifMlaku = false;
let sidikJariRefreshMentahPalingAnyar = null;
let sidikJariModelTampilPungkasan = null;
let versiDataMediaPalingAnyar = null;
let sidikSetelanPalingAnyar = null;
let kunciUnduhanAktifPalingAnyar = null;
const KUNCI_SETELAN_CEK_VERSI = ["manual-scan", "manual-scan-keep-tabs", "top-header-design", "bottom-bar-design", "filename-template", "only-video", "only-audio", "only-stream", "only-image", "only-subtitle", "only-file", "hide-segments", "hide-page-components", "media-sort-order", "limit-media-list", "limit-media-list-custom", "min-file-size", "min-file-size-custom", "image-min-side", "image-min-side-custom", "image-min-file-size", "image-min-file-size-custom", "hide-image-without-size", "optimize-low-end", "group-by-type", "group-download-progress", "disable-deduplication", "download-history"];

function campurSidikJari(teks, hash) {
  const untai = String(teks ?? '');
  for (let i = 0; i < untai.length; i++) {
    hash ^= untai.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= 59;
  hash = Math.imul(hash, 16777619);
  return hash >>> 0;
}

function sidikJariTajuk(tajuk) {
  if (!Array.isArray(tajuk)) return '';
  let hasil = '';
  for (const h of tajuk) {
    if (!h) continue;
    hasil += (h.name || '').toLowerCase() + ':' + (h.value || '') + ';';
  }
  return hasil;
}

async function hitungSidikJariRefreshMentah(mediaRequests, settings, tabId, host, itemAktif, unduhanAktif, pageUrl) {
  let hash = 2166136261;
  let wektuKerjaPungkasan = performance.now();
  const ngasoNalikaPerlu = async () => {
    const kini = performance.now();
    if (kini - wektuKerjaPungkasan >= 16) {
      await new Promise(selesai => requestAnimationFrame(selesai));
      wektuKerjaPungkasan = performance.now();
    }
  };
  const campur = (nilai) => { hash = campurSidikJari(nilai, hash); };
  campur(tabId);
  campur(host);
  campur(pageUrl || '');
  const kunciUrl = Object.keys(mediaRequests || {}).sort();
  campur(kunciUrl.length);
  for (const urlMentah of kunciUrl) {
    await ngasoNalikaPerlu();
    campur(urlMentah);
    const daftar = mediaRequests[urlMentah];
    if (!Array.isArray(daftar)) { campur('ora-array'); continue; }
    campur(daftar.length);
    for (const r of daftar) {
      if (!r) continue;
      campur(r.timeStamp ?? r.timestamp ?? 0);
      campur(r.size ?? 0);
      campur(r.tabId ?? -1);
      campur(r.pageTitle || '');
      campur(r.pageUrl || '');
      campur(r.isManual ? 1 : 0);
      campur(r.manualScanned ? 1 : 0);
      campur(r.imageWidth ?? 0);
      campur(r.imageHeight ?? 0);
      if (Array.isArray(r.requestHeaders)) {
        for (const h of r.requestHeaders) {
          const nama = (h?.name || '').toLowerCase();
          if ((nama === 'referer' || nama === 'origin') && h.value) campur(h.value);
        }
      }
      if (Array.isArray(r.ytFormats)) {
        campur(r.ytFormats.length);
        for (const f of r.ytFormats) campur((f?.itag ?? '') + ':' + (f?.width ?? '') + 'x' + (f?.height ?? '') + ':' + (f?.label ?? ''));
      }
    }
    const pungkasan = daftar[daftar.length - 1];
    if (pungkasan) campur(sidikJariTajuk(pungkasan.responseHeaders));
  }
  const kunciSetelan = Object.keys(settings || {}).sort();
  for (const k of kunciSetelan) {
    await ngasoNalikaPerlu();
    campur(k);
    if (k === 'download-history') {
      const riwayat = settings[k];
      if (Array.isArray(riwayat)) {
        campur(riwayat.length);
        const kapisan = riwayat[0];
        if (kapisan) campur((kapisan.url || '') + '|' + (kapisan.timestamp || 0) + '|' + (kapisan.filename || ''));
        const pungkasanRiwayat = riwayat[riwayat.length - 1];
        if (pungkasanRiwayat && pungkasanRiwayat !== kapisan) campur((pungkasanRiwayat.url || '') + '|' + (pungkasanRiwayat.timestamp || 0) + '|' + (pungkasanRiwayat.filename || ''));
      } else {
        campur(String(riwayat ?? ''));
      }
    } else {
      campur(String(settings[k] ?? ''));
    }
  }
  campur(Object.keys(unduhanAktif || {}).sort().join(','));
  campur(itemAktif ? itemAktif.size : 0);
  if (itemAktif) {
    const kunciAktif = [...itemAktif.keys()].sort();
    for (const k of kunciAktif) campur(k);
  }
  if (typeof m3u8VariantsCache !== 'undefined') {
    campur(m3u8VariantsCache.size);
    const kunciVarian = [...m3u8VariantsCache.keys()].sort();
    for (const k of kunciVarian) campur(k + ':' + ((m3u8VariantsCache.get(k) || []).length));
  }
  if (typeof mpdVariantsCache !== 'undefined') {
    campur(mpdVariantsCache.size);
    const kunciVarian = [...mpdVariantsCache.keys()].sort();
    for (const k of kunciVarian) campur(k + ':' + ((mpdVariantsCache.get(k) || []).length));
  }
  campur(document.getElementById('search-bar')?.value.trim() || '');
  campur(isGroupingEnabled ? 1 : 0);
  campur(activeGroup || '');
  return hash;
}

async function takoVersiDataMedia() {
  try {
    const res = await Promise.race([
      browser.runtime.sendMessage({ action: 'getMediaVersion' }),
      new Promise(selesai => setTimeout(() => selesai(null), 1500))
    ]);
    if (res && typeof res.versi === 'number') return res.versi;
    return null;
  } catch (e) {
    return null;
  }
}

function sidikJariSetelan(setelan) {
  let hash = 2166136261;
  const campur = (nilai) => { hash = campurSidikJari(nilai, hash); };
  const kunciSetelan = Object.keys(setelan || {}).sort();
  for (const k of kunciSetelan) {
    campur(k);
    if (k === 'download-history') {
      const riwayat = setelan[k];
      if (Array.isArray(riwayat)) {
        campur(riwayat.length);
        const kapisan = riwayat[0];
        if (kapisan) campur((kapisan.url || '') + '|' + (kapisan.timestamp || 0) + '|' + (kapisan.filename || ''));
        const pungkasanRiwayat = riwayat[riwayat.length - 1];
        if (pungkasanRiwayat && pungkasanRiwayat !== kapisan) campur((pungkasanRiwayat.url || '') + '|' + (pungkasanRiwayat.timestamp || 0) + '|' + (pungkasanRiwayat.filename || ''));
      } else {
        campur(String(riwayat ?? ''));
      }
    } else {
      campur(String(setelan[k] ?? ''));
    }
  }
  return hash;
}

function tandhaniKahananSaiki(versi, setelan, unduhanAktif) {
  if (typeof versi === 'number') versiDataMediaPalingAnyar = versi;
  if (setelan) sidikSetelanPalingAnyar = sidikJariSetelan(setelan);
  if (unduhanAktif) kunciUnduhanAktifPalingAnyar = Object.keys(unduhanAktif).sort().join(',');
}

async function cekKahananMedia() {
  const kahanan = { podo: false, versi: null, setelan: null, unduhanAktif: null };
  if (versiDataMediaPalingAnyar === null || sidikSetelanPalingAnyar === null || kunciUnduhanAktifPalingAnyar === null) return kahanan;
  let versi;
  let setelan;
  let unduhanAktif;
  try {
    [versi, setelan, unduhanAktif] = await Promise.all([
      takoVersiDataMedia(),
      browser.storage.local.get(KUNCI_SETELAN_CEK_VERSI).catch(() => null),
      getActiveDownloadSnapshot().catch(() => null)
    ]);
  } catch (e) {
    return kahanan;
  }
  kahanan.versi = versi;
  kahanan.setelan = setelan;
  kahanan.unduhanAktif = unduhanAktif;
  if (versi === null || !setelan || !unduhanAktif) return kahanan;
  if (versi !== versiDataMediaPalingAnyar) return kahanan;
  if (sidikJariSetelan(setelan) !== sidikSetelanPalingAnyar) return kahanan;
  if (Object.keys(unduhanAktif).sort().join(',') !== kunciUnduhanAktifPalingAnyar) return kahanan;
  kahanan.podo = true;
  return kahanan;
}

async function segarnoSidikJariSawiseMuat(mediaRequests, settings, tabId, host, itemAktif, unduhanAktif, itemsAkhir, pageUrl) {
  try {
    sidikJariRefreshMentahPalingAnyar = await hitungSidikJariRefreshMentah(mediaRequests, settings, tabId, host, itemAktif, unduhanAktif, pageUrl);
    sidikJariModelTampilPungkasan = await sidikJariModelTampil(itemsAkhir, unduhanAktif);
    tandhaniKahananSaiki(null, settings, unduhanAktif);
    takoVersiDataMedia().then(versi => { if (typeof versi === 'number') versiDataMediaPalingAnyar = versi; }).catch(() => {});
  } catch (e) {}
}

async function refreshListMediaSelektif(opsional = {}) {
  if (refreshSelektifMlaku) { refreshSelektifKotor = true; return 'tunda'; }
  if (!sudahMuatListAwal) { await loadMediaList().catch(() => {}); return 'muat-penuh'; }
  if ((!opsional.sakaBalikTab && document.getElementById('navbar')?.value !== 'home') || document.visibilityState !== 'visible') return 'ora-owah';
  if (mediaListLoad) { butuhRefreshSelektifSawiseLoad = true; return 'tunda'; }
  const kahanan = await cekKahananMedia();
  if (kahanan.podo) return 'ora-owah';
  refreshSelektifMlaku = true;
  const generasiSadurunge = generasiModelMedia;
  try {
    const { mediaRequests, settings, currentActiveTabId, currentActiveHost, currentActivePageUrl } = await ambilDataMediaMentah();
    if (setelanStrukturalPalingAnyar && KUNCI_SETELAN_STRUKTURAL.some(k => String(settings[k] ?? '') !== String(setelanStrukturalPalingAnyar[k] ?? ''))) {
      await loadMediaList().catch(() => {});
      return 'muat-penuh';
    }
    let activeDownloads = activeDownloadSnapshot || {};
    const activeDownloadsPromise = getActiveDownloadSnapshot();
    const quickActiveDownloads = await Promise.race([activeDownloadsPromise, new Promise(resolve => setTimeout(() => resolve(null), 100))]);
    if (quickActiveDownloads) activeDownloads = quickActiveDownloads;
    const itemAktif = kumpulkanActiveItems();
    const sidikJariMentah = await hitungSidikJariRefreshMentah(mediaRequests, settings, currentActiveTabId, currentActiveHost, itemAktif, activeDownloads, currentActivePageUrl);
    if (sidikJariMentah === sidikJariRefreshMentahPalingAnyar) {
      tandhaniKahananSaiki(kahanan.versi, settings, activeDownloads);
      return 'ora-owah';
    }
    const { items: itemsBaru, activeCount } = await hitungDaftarMediaBaru(mediaRequests, settings, currentActiveTabId, currentActiveHost, itemAktif, activeDownloads, undefined, 100, undefined, currentActivePageUrl);
    if (generasiModelMedia !== generasiSadurunge || mediaListLoad) {
      if (mediaListLoad) butuhRefreshSelektifSawiseLoad = true;
      return 'tunda';
    }
    const sidikJariModel = await sidikJariModelTampil(itemsBaru, activeDownloads);
    if (sidikJariModel === sidikJariModelTampilPungkasan) {
      sidikJariRefreshMentahPalingAnyar = sidikJariMentah;
      downloadingCount = activeCount;
      updateDownloadingCount(0);
      tandhaniKahananSaiki(kahanan.versi, settings, activeDownloads);
      return 'ora-owah';
    }
    terapnoSelisihKanthiKompensasiScroll(itemsBaru);
    downloadingCount = activeCount;
    updateDownloadingCount(0);
    sidikJariModelTampilPungkasan = sidikJariModel;
    sidikJariRefreshMentahPalingAnyar = sidikJariMentah;
    tandhaniKahananSaiki(kahanan.versi, settings, activeDownloads);
    return 'diff';
  } catch (e) {
    console.warn('[website-media-downloader] Refresh selektif gagal, list lawas dipertahanno:', e);
    return 'ora-owah';
  } finally {
    refreshSelektifMlaku = false;
    if (refreshSelektifKotor) { refreshSelektifKotor = false; refreshListMediaSelektif().catch(() => {}); }
  }
}

function kunciJangkarSakaEl(el) {
  if (!el) return '';
  if (el.classList.contains('media-group-card')) return `grup:${el.dataset.groupType || ''}`;
  return getMediaRenderKey(el.dataset.originalUrl || el.dataset.url || '', el.dataset.type || 'file');
}

function golekElMiturutKunciJangkar(kunci) {
  if (!kunci) return null;
  const wadah = document.getElementById('media-list');
  if (!wadah) return null;
  if (kunci.startsWith('grup:')) {
    return wadah.querySelector(`.media-group-card[data-group-type="${CSS.escape(kunci.slice(5))}"]`);
  }
  const calon = wadah.querySelectorAll('.media-item');
  for (const el of calon) {
    if (kunciJangkarSakaEl(el) === kunci) return el;
  }
  return null;
}

function tambahKartuUnduhanAnyar() {
  if (isGroupingEnabled && activeGroup === null && !document.getElementById('search-bar')?.value.trim()) return false;
  const wadah = document.getElementById('media-list');
  if (!wadah) return false;
  const katon = getActiveRequests();
  const kartuKapingPisan = wadah.querySelector(':scope > .media-item');
  const sentinel = document.getElementById('infinite-scroll-sentinel');
  const endMsg = document.getElementById('end-of-media-list');
  let onoSingDitambah = false;
  for (const item of katon) {
    if (item.downloadId === undefined) continue;
    const url = item?.bestRequest?.originalUrl || item?.bestRequest?.url || '';
    if (!url) continue;
    const kunci = getMediaRenderKey(url, item?.type || 'file');
    if (renderedMediaUrls.has(url) || renderedMediaUrls.has(kunci)) continue;
    if (wadah.querySelector(`.media-item[data-download-id="${CSS.escape(String(item.downloadId))}"]`)) continue;
    let kartuAnyar;
    try {
      kartuAnyar = createMediaItem(item);
    } catch (e) {
      continue;
    }
    kartuAnyar.dataset.downloadId = item.downloadId;
    if (kartuKapingPisan) wadah.insertBefore(kartuAnyar, kartuKapingPisan);
    else if (sentinel) wadah.insertBefore(kartuAnyar, sentinel);
    else if (endMsg) wadah.insertBefore(kartuAnyar, endMsg);
    else wadah.appendChild(kartuAnyar);
    renderedMediaUrls.add(url);
    renderedMediaUrls.add(kunci);
    renderedCount++;
    onoSingDitambah = true;
  }
  if (onoSingDitambah) {
    wadah.querySelector('.no-media-container')?.remove();
    wadah.querySelector('#no-matches-msg')?.remove();
    updateSelectedCount();
    if (typeof restoreActiveDownloadsUI === 'function') restoreActiveDownloadsUI();
  }
  return onoSingDitambah;
}

function terapnoSelisihKanthiKompensasiScroll(itemsBaru) {
  const wadah = document.getElementById('media-list');
  const isHome = () => currentNavigationTab === 'home' && document.getElementById('navbar')?.value === 'home';
  const perluKompensasi = !!wadah && isHome() && window.scrollY !== 0;
  let jangkar = null;
  let jangkarCadangan = null;
  if (perluKompensasi) {
    for (const el of wadah.querySelectorAll('#media-list > .media-item, #media-list > .media-group-card')) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= 0) continue;
      const data = { kunci: kunciJangkarSakaEl(el), top: rect.top };
      if (!jangkar) jangkar = data;
      else if (!jangkarCadangan) { jangkarCadangan = data; break; }
    }
  }
  terapnoSelisihDaftarMedia(itemsBaru);
  tambahKartuUnduhanAnyar();
  if (!perluKompensasi || !jangkar || !isHome()) return;
  const kompensasi = (dataJangkar) => {
    const el = golekElMiturutKunciJangkar(dataJangkar.kunci);
    if (!el) return false;
    const delta = el.getBoundingClientRect().top - dataJangkar.top;
    if (delta !== 0) window.scrollTo(0, window.scrollY + delta);
    return true;
  };
  let jangkarDipake = null;
  if (kompensasi(jangkar)) jangkarDipake = jangkar;
  else if (jangkarCadangan && kompensasi(jangkarCadangan)) jangkarDipake = jangkarCadangan;
  else {
    window.scrollTo(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    return;
  }
  const scrollSawiseKompensasi = window.scrollY;
  requestAnimationFrame(() => {
    if (!isHome()) return;
    if (window.scrollY !== scrollSawiseKompensasi) return;
    const el = golekElMiturutKunciJangkar(jangkarDipake.kunci);
    if (!el) return;
    const deltaSisa = el.getBoundingClientRect().top - jangkarDipake.top;
    if (Math.abs(deltaSisa) > 2) window.scrollTo(0, window.scrollY + deltaSisa);
  });
}

async function jalankanCatchUpHome() {
  if (!sudahMuatListAwal || mediaListLoad) return refreshListMediaSelektif({ sakaBalikTab: true });
  return refreshListMediaSelektif({ sakaBalikTab: true });
}

function kartuLagiDipake(el) {
  if (!el) return false;
  if (el.classList.contains('expanded')) return true;
  if (el.dataset?.url && el.dataset?.originalUrl && el.dataset.url !== el.dataset.originalUrl) return true;
  return false;
}

function selarasnoSeleksi(modelLawas, modelAnyar) {
  if (!selectedUrls || selectedUrls.size === 0) return;
  const kunciLawasKanggoUrl = new Map();
  for (const item of modelLawas || []) {
    const url = item?.bestRequest?.originalUrl || '';
    if (!url || kunciLawasKanggoUrl.has(url)) continue;
    kunciLawasKanggoUrl.set(url, getMediaRenderKey(url, item?.type || 'file'));
  }
  const urlAnyarKanggoKunci = new Map();
  const urlAnyarKabeh = new Set();
  for (const item of modelAnyar || []) {
    const url = item?.bestRequest?.originalUrl || '';
    if (!url) continue;
    urlAnyarKabeh.add(url);
    const kunci = getMediaRenderKey(url, item?.type || 'file');
    if (!urlAnyarKanggoKunci.has(kunci)) urlAnyarKanggoKunci.set(kunci, url);
  }
  for (const url of [...selectedUrls]) {
    if (urlAnyarKabeh.has(url)) continue;
    const kunci = kunciLawasKanggoUrl.get(url);
    selectedUrls.delete(url);
    const urlAnyar = kunci ? urlAnyarKanggoKunci.get(kunci) : undefined;
    if (urlAnyar) selectedUrls.add(urlAnyar);
  }
}

function terapnoSelisihDaftarMedia(itemsBaru) {
  const mediaContainer = document.getElementById('media-list');
  if (!mediaContainer) return;
  const query = document.getElementById('search-bar')?.value.trim() || '';
  const lowerQuery = query.toLowerCase();
  const isSearching = !!lowerQuery;

  const kunciSakaItem = (item) => {
    const url = item?.bestRequest?.originalUrl || item?.bestRequest?.url || '';
    return url ? getMediaRenderKey(url, item?.type || 'file') : '';
  };

  const lawasMiturutKunci = new Map();
  for (const item of allMediaRequests) {
    if (item.downloadId !== undefined) continue;
    const kunci = kunciSakaItem(item);
    if (kunci) lawasMiturutKunci.set(kunci, item);
  }
  const anyarMiturutKunci = new Map();
  for (const item of itemsBaru) {
    if (item.downloadId !== undefined) continue;
    const kunci = kunciSakaItem(item);
    if (kunci) anyarMiturutKunci.set(kunci, item);
  }

  selarasnoSeleksi(allMediaRequests, itemsBaru);
  allMediaRequests = itemsBaru;
  allFilteredRequests = isSearching
    ? itemsBaru.filter(item => apakahItemCocokPanelusuran(item, lowerQuery))
    : [...itemsBaru];
  generasiModelMedia++;

  if (isGroupingEnabled && activeGroup === null && !isSearching) {
    const hitungan = getGroupCounts([...activeDownloadingElements]);
    const tipeAnyar = Object.keys(hitungan).filter(t => hitungan[t] > 0);
    const kartuGrup = [...mediaContainer.querySelectorAll('.media-group-card[data-group-type]')].map(el => el.dataset.groupType);
    const tipeBerubah = tipeAnyar.length !== kartuGrup.length || tipeAnyar.some(t => !kartuGrup.includes(t));
    if (tipeBerubah) {
      for (const tipe of tipeAnyar) {
        if (!kartuGrup.includes(tipe)) tambahKartuGrup(tipe, hitungan[tipe]);
      }
      for (const tipe of kartuGrup) {
        if (!tipeAnyar.includes(tipe)) busakKartuGrup(tipe);
      }
    }
    segarkanHitunganGrup();
    return;
  }

  const kartuMiturutKunci = new Map();
  mediaContainer.querySelectorAll('.media-item').forEach(el => {
    if (el.querySelector('mdui-linear-progress')) return;
    if (el.dataset.downloadId) return;
    const kunci = getMediaRenderKey(el.dataset.originalUrl || el.dataset.url || '', el.dataset.type || 'file');
    if (kunci) kartuMiturutKunci.set(kunci, el);
  });

  const katon = getActiveRequests().filter(item => item.downloadId === undefined && (!isSearching || apakahItemCocokPanelusuran(item, lowerQuery)));
  const indeksKaton = new Map();
  katon.forEach((item, i) => {
    const kunci = kunciSakaItem(item);
    if (kunci) indeksKaton.set(kunci, i);
  });

  if (renderedCount === 0 && mediaContainer.querySelectorAll('.media-item').length === 0 && katon.length > 0) {
    indeksChunkSabanjure = 0;
    renderedMediaUrls.clear();
    renderNextChunk();
    return;
  }

  function golekAnchorSisipan(indeks) {
    for (let i = indeks + 1; i < katon.length; i++) {
      const el = kartuMiturutKunci.get(kunciSakaItem(katon[i]));
      if (el) return el;
    }
    return null;
  }
  function sisipnoKartuMiturutUrutan(kartu, indeks) {
    const anchor = golekAnchorSisipan(indeks);
    const sentinel = document.getElementById('infinite-scroll-sentinel');
    const endMsg = document.getElementById('end-of-media-list');
    if (anchor) mediaContainer.insertBefore(kartu, anchor);
    else if (sentinel) mediaContainer.insertBefore(kartu, sentinel);
    else if (endMsg) mediaContainer.insertBefore(kartu, endMsg);
    else mediaContainer.appendChild(kartu);
  }

  let jumlahKartuDibusak = 0;
  for (const [kunci, el] of [...kartuMiturutKunci]) {
    if (!anyarMiturutKunci.has(kunci) || !indeksKaton.has(kunci)) {
      el.remove();
      kartuMiturutKunci.delete(kunci);
      busakKunciRender(el);
      if (el.dataset?.url) uiCache.delete(el.dataset.url);
      if (el.dataset?.originalUrl) uiCache.delete(el.dataset.originalUrl);
      renderedCount = Math.max(0, renderedCount - 1);
      indeksChunkSabanjure = Math.max(0, indeksChunkSabanjure - 1);
      jumlahKartuDibusak++;
    }
  }

  for (const [kunci, itemAnyar] of anyarMiturutKunci) {
    const el = kartuMiturutKunci.get(kunci);
    if (!el || !indeksKaton.has(kunci)) continue;
    const itemLawas = lawasMiturutKunci.get(kunci);
    if (itemLawas && sidikJariItemMedia(itemLawas) !== sidikJariItemMedia(itemAnyar)) {
      if (kartuLagiDipake(el)) continue;
      if (sidikJariItemTampil(itemLawas) === sidikJariItemTampil(itemAnyar)) {
        segarnoKatranganKartu(el, itemAnyar);
        continue;
      }
      let kartuAnyar;
      try {
        kartuAnyar = createMediaItem(itemAnyar);
      } catch (e) {
        console.error('[website-media-downloader] Skip item media rusak pas refresh selektif:', itemAnyar?.bestRequest?.originalUrl, e);
        continue;
      }
      el.replaceWith(kartuAnyar);
      kartuMiturutKunci.set(kunci, kartuAnyar);
      sisipnoKartuMiturutUrutan(kartuAnyar, indeksKaton.get(kunci));
    }
  }

  let batasKaton = 0;
  mediaContainer.querySelectorAll('.media-item').forEach(el => {
    const kunci = getMediaRenderKey(el.dataset.originalUrl || el.dataset.url || '', el.dataset.type || 'file');
    if (kunci && indeksKaton.has(kunci)) batasKaton++;
  });
  const pesenKosong = mediaContainer.querySelector('.no-media-container');
  const pesenOraCocok = mediaContainer.querySelector('#no-matches-msg');
  for (const [kunci, itemAnyar] of anyarMiturutKunci) {
    if (kartuMiturutKunci.has(kunci)) continue;
    const indeks = indeksKaton.get(kunci);
    if (indeks === undefined) continue;
    if (indeks >= batasKaton) continue;
    let kartuAnyar;
    try {
      kartuAnyar = createMediaItem(itemAnyar);
    } catch (e) {
      console.error('[website-media-downloader] Skip item media rusak pas refresh selektif:', itemAnyar?.bestRequest?.originalUrl, e);
      continue;
    }
    if (pesenKosong) pesenKosong.remove();
    if (pesenOraCocok) pesenOraCocok.remove();
    sisipnoKartuMiturutUrutan(kartuAnyar, indeks);
    renderedMediaUrls.add(itemAnyar.bestRequest.originalUrl);
    renderedMediaUrls.add(kunci);
    renderedCount++;
    kartuMiturutKunci.set(kunci, kartuAnyar);
  }

  if (mediaContainer.querySelectorAll('.media-item').length === 0 && mediaContainer.querySelectorAll('.media-group-card').length === 0) {
    if (activeDownloadingElements.length > 0) {
      renderInitialList();
      return;
    }
    mediaContainer.innerHTML = isSearching
      ? `<div id="no-matches-msg" style="padding: 60px 20px; text-align: center; opacity: 0.8;">No matches found for "${escapeHtmlPopup(query)}"</div>`
      : getNoMediaDetectedHTML();
    updateSelectedCount();
    return;
  }
  if (jumlahKartuDibusak > 0) renderNextChunk();
  updateSelectedCount();
}
