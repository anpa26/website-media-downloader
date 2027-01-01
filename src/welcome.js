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

(function () {
  const KUNCI_PERINGATAN_INSTAL_MANEH = 'wmd_reinstall_warning_shown';
  const peramban = (typeof browser !== 'undefined') ? browser : chrome;

  function isiKatranganInstalManeh(cathetanOwahan) {
    const katrangan = document.getElementById('reinstall-description');
    if (!katrangan) return;
    const basa = peramban.i18n.getUILanguage().split('-')[0];
    const isi = cathetanOwahan[basa] || cathetanOwahan.en;
    katrangan.textContent = isi?.reinstall_description || '';
  }

  function tampilnoPopupInstalManeh() {
    const lapisan = document.getElementById('reinstall-overlay');
    if (!lapisan) return;
    lapisan.style.display = 'flex';
  }

  function tutupPopupInstalManeh() {
    const lapisan = document.getElementById('reinstall-overlay');
    const kertu = document.getElementById('reinstall-card');
    if (!lapisan) return;
    kertu.style.animation = 'wCardZoomOut 0.25s cubic-bezier(0.36,0.07,0.19,0.97) forwards';
    setTimeout(() => {
      lapisan.style.display = 'none';
      kertu.style.animation = '';
    }, 300);
    try {
      const asil = peramban.storage.local.set({ [KUNCI_PERINGATAN_INSTAL_MANEH]: '1' });
      if (asil && typeof asil.catch === 'function') asil.catch(() => {});
    } catch (e) {}
  }

  const tombolAksiInstalManeh = document.getElementById('reinstall-action-btn');
  if (tombolAksiInstalManeh) {
    tombolAksiInstalManeh.addEventListener('click', () => {
      tutupPopupInstalManeh();
      const firefox = navigator.userAgent.includes('Firefox') || (peramban.runtime.getURL && peramban.runtime.getURL('').startsWith('moz-extension://'));
      const alamatToko = firefox
        ? 'https://addons.mozilla.org/en-US/firefox/addon/website-media-downloader'
        : 'https://wmd.devianproject.tech/';
      peramban.tabs.create({ url: alamatToko });
    });
  }

  const tombolLewatiInstalManeh = document.getElementById('reinstall-skip-btn');
  if (tombolLewatiInstalManeh) {
    tombolLewatiInstalManeh.addEventListener('click', tutupPopupInstalManeh);
  }

  const lapisanInstalManeh = document.getElementById('reinstall-overlay');
  if (lapisanInstalManeh) {
    lapisanInstalManeh.addEventListener('click', (e) => {
      if (e.target === lapisanInstalManeh) tutupPopupInstalManeh();
    });
  }

  async function priksaPopupInstalManeh() {
    try {
      const data = await peramban.storage.local.get([KUNCI_PERINGATAN_INSTAL_MANEH, 'wmd_previous_version']);
      if (!data['wmd_previous_version'] || data[KUNCI_PERINGATAN_INSTAL_MANEH]) return;
      const tanggapan = await fetch(peramban.runtime.getURL('changelog.json'));
      const cathetanOwahan = await tanggapan.json();
      isiKatranganInstalManeh(cathetanOwahan);
      if (cathetanOwahan.require_uninstall) setTimeout(tampilnoPopupInstalManeh, 500);
    } catch (e) {}
  }

  priksaPopupInstalManeh();
})();
