/**
 * PDF Tools - Compress Image Tool
 * Compresses images using browser-image-compression
 */

(function() {
  'use strict';

  function waitForImageCompression() {
    return new Promise((resolve, reject) => {
      if (window.imageCompression) {
        resolve(window.imageCompression);
        return;
      }
      const checkInterval = setInterval(() => {
        if (window.imageCompression) {
          clearInterval(checkInterval);
          resolve(window.imageCompression);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(checkInterval);
        reject(new Error('browser-image-compression failed to load'));
      }, 10000);
    });
  }

  let dropZone = null;
  let compressBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;
  let qualityInput = null;
  let maxSizeInput = null;

  async function init() {
    try {
      await waitForImageCompression();
      setupUI();
    } catch (err) {
      console.error('Failed to initialize compress tool:', err);
      showError('No se pudo cargar la librería de compresión. Recarga la página.');
    }
  }

  function setupUI() {
    dropZone = window.PDFTools.initDropZone('drop-zone', {
      maxFiles: 20,
      acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp'],
      ariaLabel: 'Arrastra imágenes aquí o haz clic para seleccionar',
      onFilesChange: updateUI
    });

    compressBtn = document.getElementById('compress-btn');
    if (compressBtn) {
      compressBtn.addEventListener('click', handleCompress);
    }

    resultsDiv = document.getElementById('results');
    loadingOverlay = document.getElementById('loading-overlay');
    qualityInput = document.getElementById('quality');
    maxSizeInput = document.getElementById('max-size');

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
        updateUI([]);
      });
    }

    if (qualityInput) {
      qualityInput.addEventListener('input', () => updateUI(dropZone.getFiles()));
    }
    if (maxSizeInput) {
      maxSizeInput.addEventListener('input', () => updateUI(dropZone.getFiles()));
    }
  }

  function updateUI(files) {
    const hasFiles = files.length > 0;
    if (compressBtn) {
      compressBtn.disabled = !hasFiles;
      compressBtn.textContent = hasFiles
        ? `Comprimir ${files.length} imagen${files.length > 1 ? 'es' : ''}`
        : 'Selecciona imágenes para comprimir';
    }
  }

  async function handleCompress() {
    const files = dropZone.getFiles();
    if (files.length === 0) return;

    const quality = qualityInput ? parseFloat(qualityInput.value) : 0.8;
    const maxSizeMB = maxSizeInput ? parseFloat(maxSizeInput.value) : null;

    compressBtn.disabled = true;
    compressBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    const results = [];
    const options = {
      maxSizeMB: maxSizeMB || undefined,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: 'image/webp',
      initialQuality: quality
    };

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        dropZone.updateProgress(i, 0);

        const compressedFile = await window.imageCompression(file, {
          ...options,
          onProgress: (progress) => {
            dropZone.updateProgress(i, Math.round(progress * 100));
          }
        });

        const originalSize = file.size;
        const compressedSize = compressedFile.size;
        const savings = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);

        const url = URL.createObjectURL(compressedFile);
        results.push({
          originalName: file.name,
          compressedName: file.name.replace(/\.[^.]+$/, '.webp'),
          originalSize,
          compressedSize,
          savings: parseFloat(savings),
          url,
          blob: compressedFile
        });

        dropZone.updateProgress(i, 100);
      }

      dropZone.clearProgress();
      showResults(results);

    } catch (err) {
      console.error('Compress error:', err);
      showError('Error al comprimir imágenes: ' + err.message);
    } finally {
      compressBtn.disabled = false;
      compressBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResults(results) {
    let totalOriginal = 0;
    let totalCompressed = 0;

    const itemsHtml = results.map((r, i) => {
      totalOriginal += r.originalSize;
      totalCompressed += r.compressedSize;
      return `
        <div class="result-item">
          <div class="result-preview">
            <img src="${r.url}" alt="${escapeHtml(r.originalName)}" loading="lazy">
          </div>
          <div class="result-info">
            <div class="result-name">${escapeHtml(r.compressedName)}</div>
            <div class="result-meta">
              ${window.PDFTools.formatSize(r.originalSize)} → ${window.PDFTools.formatSize(r.compressedSize)}
              <span style="color: var(--color-success); margin-left: 8px;">−${r.savings}%</span>
            </div>
          </div>
          <div class="result-download">
            <a href="${r.url}" download="${r.compressedName}" class="btn btn-primary btn-sm">
              Descargar
            </a>
          </div>
        </div>
      `;
    }).join('');

    const totalSavings = totalOriginal > 0
      ? ((totalOriginal - totalCompressed) / totalOriginal * 100).toFixed(1)
      : 0;

    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">${results.length} imagen${results.length > 1 ? 'es' : ''} comprimida${results.length > 1 ? 's' : ''}</h3>
        <div class="results-actions">
          <button type="button" class="btn btn-outline btn-sm" id="download-all">
            Descargar todo (ZIP)
          </button>
        </div>
      </div>
      ${itemsHtml}
      <div class="result-item" style="background: var(--color-muted); border-color: var(--color-primary);">
        <div class="result-info" style="flex: 1;">
          <div class="result-name" style="font-weight: 600;">Total</div>
          <div class="result-meta">
            ${window.PDFTools.formatSize(totalOriginal)} → ${window.PDFTools.formatSize(totalCompressed)}
            <span style="color: var(--color-success); margin-left: 8px;">−${totalSavings}%</span>
          </div>
        </div>
      </div>
    `;

    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    // Download all as ZIP
    const downloadAllBtn = document.getElementById('download-all');
    if (downloadAllBtn) {
      downloadAllBtn.addEventListener('click', () => downloadAllAsZip(results));
    }
  }

  async function downloadAllAsZip(results) {
    try {
      const zip = new JSZip();
      for (const r of results) {
        const arrayBuffer = await r.blob.arrayBuffer();
        zip.file(r.compressedName, arrayBuffer);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compressed-images-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('ZIP error:', err);
      showError('Error al crear ZIP: ' + err.message);
    }
  }

  function showError(message) {
    const toast = document.createElement('div');
    toast.className = 'toast toast-error';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 1000;
      background: var(--color-destructive); color: var(--color-on-destructive);
      padding: 12px 20px; border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg); animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();