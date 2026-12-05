/**
 * PDF Tools - Convert Image Tool
 * Converts between JPG, PNG, WebP formats
 */

(function() {
  'use strict';

  let dropZone = null;
  let convertBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;
  let formatSelect = null;
  let qualityInput = null;

  async function init() {
    setupUI();
  }

  function setupUI() {
    dropZone = window.PDFTools.initDropZone('drop-zone', {
      maxFiles: 20,
      acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp'],
      ariaLabel: 'Arrastra imágenes aquí o haz clic para seleccionar',
      onFilesChange: updateUI
    });

    convertBtn = document.getElementById('convert-btn');
    if (convertBtn) {
      convertBtn.addEventListener('click', handleConvert);
    }

    resultsDiv = document.getElementById('results');
    loadingOverlay = document.getElementById('loading-overlay');
    formatSelect = document.getElementById('output-format');
    qualityInput = document.getElementById('quality');

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
        updateUI([]);
      });
    }

    if (formatSelect) formatSelect.addEventListener('change', () => updateUI(dropZone.getFiles()));
    if (qualityInput) qualityInput.addEventListener('input', () => updateUI(dropZone.getFiles()));
  }

  function updateUI(files) {
    const hasFiles = files.length > 0;
    if (convertBtn) {
      convertBtn.disabled = !hasFiles;
      convertBtn.textContent = hasFiles
        ? `Convertir ${files.length} imagen${files.length > 1 ? 'es' : ''}`
        : 'Selecciona imágenes para convertir';
    }
  }

  function getMimeType(format) {
    switch (format) {
      case 'jpeg': return 'image/jpeg';
      case 'png': return 'image/png';
      case 'webp': return 'image/webp';
      default: return 'image/webp';
    }
  }

  function getExtension(format) {
    switch (format) {
      case 'jpeg': return 'jpg';
      case 'png': return 'png';
      case 'webp': return 'webp';
      default: return 'webp';
    }
  }

  async function handleConvert() {
    const files = dropZone.getFiles();
    if (files.length === 0) return;

    const format = formatSelect?.value || 'webp';
    const quality = qualityInput ? parseFloat(qualityInput.value) : 0.9;
    const mimeType = getMimeType(format);
    const extension = getExtension(format);

    convertBtn.disabled = true;
    convertBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    const results = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        dropZone.updateProgress(i, 0);

        // Create image bitmap
        const bitmap = await createImageBitmap(file);

        // Draw to canvas
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();

        // Convert to blob
        const blob = await new Promise(resolve => {
          canvas.toBlob(resolve, mimeType, quality);
        });

        if (!blob) throw new Error('Conversion failed for ' + file.name);

        const originalSize = file.size;
        const convertedSize = blob.size;
        const savings = ((originalSize - convertedSize) / originalSize * 100).toFixed(1);

        const url = URL.createObjectURL(blob);
        const newName = file.name.replace(/\.[^.]+$/, '.' + extension);

        results.push({
          originalName: file.name,
          convertedName: newName,
          originalSize,
          convertedSize,
          savings: parseFloat(savings),
          url,
          blob
        });

        dropZone.updateProgress(i, 100);
      }

      dropZone.clearProgress();
      showResults(results, format.toUpperCase());

    } catch (err) {
      console.error('Convert error:', err);
      showError('Error al convertir imágenes: ' + err.message);
    } finally {
      convertBtn.disabled = false;
      convertBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResults(results, format) {
    let totalOriginal = 0;
    let totalConverted = 0;

    const itemsHtml = results.map((r, i) => {
      totalOriginal += r.originalSize;
      totalConverted += r.convertedSize;
      return `
        <div class="result-item">
          <div class="result-preview">
            <img src="${r.url}" alt="${escapeHtml(r.originalName)}" loading="lazy">
          </div>
          <div class="result-info">
            <div class="result-name">${escapeHtml(r.convertedName)}</div>
            <div class="result-meta">
              ${window.PDFTools.formatSize(r.originalSize)} → ${window.PDFTools.formatSize(r.convertedSize)}
              <span style="color: var(--color-success); margin-left: 8px;">${r.savings >= 0 ? '−' : '+'}${Math.abs(r.savings)}%</span>
            </div>
          </div>
          <div class="result-download">
            <a href="${r.url}" download="${r.convertedName}" class="btn btn-primary btn-sm">
              Descargar
            </a>
          </div>
        </div>
      `;
    }).join('');

    const totalSavings = totalOriginal > 0
      ? ((totalOriginal - totalConverted) / totalOriginal * 100).toFixed(1)
      : 0;

    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">${results.length} imagen${results.length > 1 ? 'es' : ''} convertida${results.length > 1 ? 's' : ''} a ${format}</h3>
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
            ${window.PDFTools.formatSize(totalOriginal)} → ${window.PDFTools.formatSize(totalConverted)}
            <span style="color: var(--color-success); margin-left: 8px;">${totalSavings >= 0 ? '−' : '+'}${Math.abs(totalSavings)}%</span>
          </div>
        </div>
      </div>
    `;

    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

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
        zip.file(r.convertedName, arrayBuffer);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `converted-images-${Date.now()}.zip`;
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