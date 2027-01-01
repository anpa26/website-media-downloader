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



async function exportSettingsConfiguration() {
    const stored = await browser.storage.local.get(SETTINGS_KEYS);
    const settings = {};
    for (const key of SETTINGS_KEYS) if (Object.prototype.hasOwnProperty.call(stored, key)) settings[key] = stored[key];
    Object.assign(settings, pendingChanges);
    const payload = { format: SETTINGS_EXPORT_FORMAT, version: SETTINGS_EXPORT_VERSION, extensionVersion: browser.runtime.getManifest().version, exportedAt: new Date().toISOString(), settings };
    const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `wmd-settings-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    showSettingsMessage('settingsExportSuccess', 'Settings exported successfully!');
}

async function importSettingsConfiguration(event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
        const payload = JSON.parse(await file.text());
        if (!payload || payload.format !== SETTINGS_EXPORT_FORMAT || payload.version !== SETTINGS_EXPORT_VERSION || !payload.settings || Array.isArray(payload.settings) || typeof payload.settings !== 'object') throw new Error(browser.i18n.getMessage('settingsImportInvalidFormat') || 'Invalid settings file format');
        const imported = {};
        for (const key of SETTINGS_KEYS) if (Object.prototype.hasOwnProperty.call(payload.settings, key)) imported[key] = payload.settings[key];
        if (Object.keys(imported).length === 0) throw new Error(browser.i18n.getMessage('settingsImportNoSettings') || 'The file contains no supported settings');
        await browser.storage.local.set(imported);
        pendingChanges = {};
        const applyBar = document.getElementById('settings-apply-bar');
        if (applyBar) applyBar.style.display = 'none';
        showSettingsMessage('settingsImportSuccess', 'Settings imported successfully!');
        setTimeout(() => window.location.reload(), 700);
    } catch (error) {
        showSettingsMessage('settingsImportError', `Failed to import settings: ${error.message}`, [error.message]);
    }
}

function takonKonfirmasiResetSetelan() {
    return new Promise((rampung) => {
        let wisDiputus = false;
        const putus = (asil) => {
            if (wisDiputus) return;
            wisDiputus = true;
            rampung(asil);
        };
        const dialog = document.createElement('mdui-dialog');
        dialog.headline = browser.i18n.getMessage('settingsResetConfirmTitle') || 'Reset settings?';
        dialog.closeOnOverlayClick = true;
        dialog.closeOnEsc = true;
        const katrangan = document.createElement('div');
        katrangan.setAttribute('slot', 'description');
        katrangan.style.whiteSpace = 'pre-wrap';
        katrangan.textContent = browser.i18n.getMessage('settingsResetConfirmMessage') || 'All settings will return to their defaults. This cannot be undone.';
        dialog.appendChild(katrangan);
        const tombolBatal = document.createElement('mdui-button');
        tombolBatal.variant = 'text';
        tombolBatal.slot = 'action';
        tombolBatal.textContent = browser.i18n.getMessage('confirmCancelButton') || 'Cancel';
        tombolBatal.addEventListener('click', () => {
            putus(false);
            dialog.open = false;
        });
        dialog.appendChild(tombolBatal);
        const tombolReset = document.createElement('mdui-button');
        tombolReset.variant = 'tonal';
        tombolReset.slot = 'action';
        tombolReset.id = 'reset-settings-confirm';
        tombolReset.textContent = browser.i18n.getMessage('resetSettingsButton') || 'Reset to defaults';
        tombolReset.addEventListener('click', () => {
            putus(true);
            dialog.open = false;
        });
        dialog.appendChild(tombolReset);
        dialog.addEventListener('closed', () => {
            putus(false);
            dialog.remove();
        });
        document.body.appendChild(dialog);
        dialog.open = true;
    });
}

async function resetSetelanMenyangBawaan() {
    const wisYakin = await takonKonfirmasiResetSetelan();
    if (!wisYakin) return;
    await browser.storage.local.remove([...SETTINGS_KEYS, 'clean-view']);
    pendingChanges = {};
    const applyBar = document.getElementById('settings-apply-bar');
    if (applyBar) applyBar.style.display = 'none';
    await initializeSettings();
    if (typeof applySettingsLayout === 'function' && typeof bacaTataLetakTersimpen === 'function') {
        const tataLetakBawaan = await bacaTataLetakTersimpen();
        applySettingsLayout(tataLetakBawaan);
        window.tataLetakSetelanAktif = tataLetakBawaan;
    }
    if (typeof initTheme === 'function') await initTheme();
    if (typeof applyHeaderAndBottomBarDesign === 'function') {
        applyHeaderAndBottomBarDesign(NILAI_BAWAAN_PILIHAN['top-header-design'], NILAI_BAWAAN_PILIHAN['bottom-bar-design']);
    }
    document.documentElement.style.zoom = NILAI_BAWAAN_PILIHAN['ui-scale'];
    showSettingsMessage('settingsResetSuccess', 'Settings reset to defaults!');
}

function setupSettingsConfigurationControls() {
    const exportButton = document.getElementById('export-settings');
    const importButton = document.getElementById('import-settings');
    const importInput = document.getElementById('import-settings-input');
    const resetButton = document.getElementById('reset-settings');
    if (!exportButton || !importButton || !importInput || exportButton.dataset.ready === '1') return;
    exportButton.dataset.ready = '1';
    exportButton.addEventListener('click', () => exportSettingsConfiguration().catch(error => showSettingsMessage('settingsExportError', `Failed to export settings: ${error.message}`, [error.message])));
    importButton.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', importSettingsConfiguration);
    if (resetButton) {
        resetButton.addEventListener('click', () => resetSetelanMenyangBawaan().catch(error => showSettingsMessage('settingsResetError', `Failed to reset settings: ${error.message}`, [error.message])));
    }
}
