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

    let scanTimeout = null;
    let pendingNodesToScan = new Set();

    async function processPendingNodes() {
        if (manualScanEnabled() || !contentDetectionEnabled() || !documentScanEnabled()) {
            pendingNodesToScan.clear();
            return;
        }
        if (pendingNodesToScan.size === 0) return;
        const nodes = Array.from(pendingNodesToScan);
        pendingNodesToScan.clear();

        const result = await browser.storage.local.get(contentStorageKeys);
        if (manualScanEnabled(result)) return;
        const detectDownloads = result['detect-download-links'] === '1' || result['detect-download-links'] === true;
        const initialSize = detected.size;
        const extraExts = detectDownloads ? downloadExtensions : [];

        for (const node of nodes) {
            if (!contentDetectionEnabled() || !documentScanEnabled()) return;
            if (!node.isConnected) continue;
            await processElement(node, result, detectDownloads, extraExts);
            try {
                const isOpt = result && (result['optimize-low-end'] === '1' || result['optimize-low-end'] === true);
                const selector = (isOpt || !maximalDocumentScanEnabled(result)) ? 'img, video, audio, source, track, a, iframe, object, embed, [data-src], [data-url], [data-href], [data-original], [style*="background"]' : '*';
                const elements = node.querySelectorAll(selector);
                for (const el of elements) {
                    if (!contentDetectionEnabled() || !documentScanEnabled()) break;
                    await processElement(el, result, detectDownloads, extraExts);
                }
            } catch (e) {}
        }

        if (window.mdu_run_surgical_scrapers) {
            const surgicalUrls = window.mdu_run_surgical_scrapers();
            surgicalUrls.forEach(url => {
                const absolute = getAbsoluteUrl(url);
                if (absolute) {
                    const type = getUrlType(absolute) || 'video';
                    if (!isTypeDisabled(type, result)) detected.add(absolute);
                }
            });
        }

        if (maximalDocumentScanEnabled(result)) try {
            const script = document.createElement('script');
            script.textContent = 'if(window.mdu_deep_scan) window.mdu_deep_scan();';
            (document.head || document.documentElement).appendChild(script);
            script.remove();
        } catch (e) {}

        if (detected.size > initialSize || initialSize === 0) {
            if (reportTimeout) clearTimeout(reportTimeout);
            reportTimeout = setTimeout(report, 200);
        }
    }

    function queueNodesForScan(nodes) {
        nodes.forEach(node => pendingNodesToScan.add(node));
        if (scanTimeout) clearTimeout(scanTimeout);
        scanTimeout = setTimeout(processPendingNodes, 100);
    }

    const pamilihMediaEntheng = 'img, video, audio, source, track, a, iframe, object, embed, [data-src], [data-url], [data-href], [data-original]';
    const observer = new MutationObserver((mutations) => {
        if (!contentDetectionEnabled() || !documentScanEnabled()) return;
        const maximal = maximalDocumentScanEnabled();
        const addedElements = [];
        for (const mutation of mutations) {
            if (mutation.type === 'attributes') {
                addedElements.push(mutation.target);
                continue;
            }
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE) continue;
                if (maximal || node.matches?.(pamilihMediaEntheng) || node.querySelector?.(pamilihMediaEntheng)) {
                    addedElements.push(node);
                }
            }
        }
        if (addedElements.length > 0) {
            queueNodesForScan(addedElements);
        }
    });

    let isObserving = false;
    function syncDetectionState() {
        const enabled = contentDetectionEnabled();
        const scanEnabled = documentScanEnabled();
        const maximalScan = maximalDocumentScanEnabled();
        const isOpt = cachedContentSettings['optimize-low-end'] === '1' || cachedContentSettings['optimize-low-end'] === true;
        isGlobalOpt = isOpt;
        document.documentElement?.setAttribute('data-wmd-detection-enabled', enabled ? '1' : '0');
        document.documentElement?.setAttribute('data-wmd-document-scan-enabled', scanEnabled ? '1' : '0');
        window.postMessage({ type: 'MDU_UPDATE_SETTINGS', optimizeLowEnd: isOpt, detectionEnabled: enabled, documentScanEnabled: scanEnabled, documentScanMaximal: maximalScan }, '*');
        const kuduNgamati = enabled && scanEnabled && !!document.body && (maximalScan ? !isOpt : true);
        if (!kuduNgamati && isObserving) {
            observer.disconnect();
            isObserving = false;
            pendingNodesToScan.clear();
        } else if (kuduNgamati && !isObserving) {
            observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-src', 'data-original'] });
            isObserving = true;
        }
    }
