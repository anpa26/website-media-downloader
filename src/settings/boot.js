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


window.siapnoSetupSeksi = function siapnoSetupSeksi() {
    // LIGHT_EXCLUDE_SPEED_TEST_START
    setupSpeedTest();
    // LIGHT_EXCLUDE_SPEED_TEST_END
    setupIndexedDBCacheControls();
    setupSettingsConfigurationControls();
    setupDownloadManagerControls();
    // DEBUG_ONLY_START
    setupDebugLogControls();
    // DEBUG_ONLY_END
    setupManualTsConverter();
};

window.__initSettingsPageAsli = function initializeSettingsPage() {
  if (settingsPageInitPromise) return settingsPageInitPromise;
  settingsPageInitPromise = (async () => {
    await initTheme();

    const WAKTU_TUNGGU_MDUI = 5000;
    await Promise.race([
        Promise.allSettled([
            customElements.whenDefined('mdui-switch'),
            customElements.whenDefined('mdui-segmented-button-group'),
            customElements.whenDefined('mdui-segmented-button')
        ]),
        new Promise((rampung) => setTimeout(rampung, WAKTU_TUNGGU_MDUI))
    ]);
    await initializeSettings();
    setupConfirmationBar();
    siapnoSetupSeksi();
  })();
  settingsPageInitPromise = settingsPageInitPromise.catch((galat) => {
    settingsPageInitPromise = null;
    throw galat;
  });
  return settingsPageInitPromise;
};

window.resetSetelanInit = function resetSetelanInit() {
  if (typeof settingsPageInitPromise !== 'undefined') settingsPageInitPromise = null;
  if (typeof janjiMuatModulPengaturan !== 'undefined') janjiMuatModulPengaturan = null;
};
