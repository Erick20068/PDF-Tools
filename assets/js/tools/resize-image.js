/**
 * PDF Tools - Resize Image Tool
 * Resizes images by dimensions or percentage
 */

(function() {
  'use strict';

  let dropZone = null;
  let resizeBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;
  let widthInput = null;
  let heightInput = null;
  let percentageInput = null;
  let maintainAspectCheckbox = null;
  let formatSelect = null;
  let qualityInput = null;

  let lastWidth = null;
  let lastHeight = null;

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

    resizeBtn = document.getElementById('resize-btn');
    if (resizeBtn) {
      resizeBtn.addEventListener('click', handleResize);
    }

    resultsDiv = document.getElementById('results');
    loadingOverlay = document.getElementById('loading-overlay');
    widthInput = document.getElementById('width');
    heightInput = document.getElementById('height');
    percentageInput = document.getElementById('percentage');
    maintainAspectCheckbox = document.getElementById('maintain-aspect');
    formatSelect = document.getElementById('output-format');
    qualityInput = document.getElementById('quality');

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
        updateUI([]);
        resetDimensionInputs();
      });
    }

    // Dimension inputs sync
    if (widthInput) {
      widthInput.addEventListener('input', () => {
        if (maintainAspectCheckbox?.checked && lastWidth && lastHeight) {
          const ratio = lastHeight / lastWidth;
          heightInput.value = Math.round(parseFloat(widthInput.value) * ratio);
        }
        updateUI(dropZone.getFiles());
      });
    }
    if (heightInput) {
      heightInput.addEventListener('input', () => {
        if (maintainAspectCheckbox?.checked && lastWidth && lastHeight) {
          const ratio = lastWidth / lastHeight;
          widthInput.value = Math.round(parseFloat(heightInput.value) * ratio);
        }
        updateUI(dropZone.getFiles());
      });
    }
    if (percentageInput) {
      percentageInput.addEventListener('input', () => {
        if (lastWidth && lastHeight) {
          const pct = parseFloat(percentageInput.value) / 100;
          widthInput.value = Math.round(lastWidth * pct);
          heightInput.value = Math.round(lastHeight * pct);
        }
        updateUI(dropZone.getFiles());
      });
    }
    if (maintainAspectCheckbox) {
      maintainAspectCheckbox.addEventListener('change', () => updateUI(dropZone.getFiles()));
    }
    if (formatSelect) formatSelect.addEventListener('change', () => updateUI(dropZone.getFiles()));
    if (qualityInput) qualityInput.addEventListener('input', () => updateUI(dropZone.getFiles()));
  }

  function updateUI(files) {
    const hasFiles = files.length > 0;
    const hasDimensions = (widthInput && widthInput.value) || (heightInput && heightInput.value) || (percentageInput && percentageInput.value);

    if (resizeBtn) {
      resizeBtn.disabled = !hasFiles || !hasDimensions;
      if (!hasFiles) {
        resizeBtn.textContent = 'Selecciona imágenes primero';
      } else if (!hasDimensions) {
        resizeBtn.textContent = 'Especifica nuevas dimensiones';
      } else {
        resizeBtn.textContent = `Redimensionar ${files.length} imagen${files.length > 1 ? 'es' : ''}`;
      }
    }
  }

  function resetDimensionInputs() {
    lastWidth = null;
    lastHeight = null;
    if (widthInput) widthInput.value = '';
    if (heightInput) heightInput.value = '';
    if (percentageInput) percentageInput.value = '';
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

  async function handleResize() {
    const files = dropZone.getFiles();
    if (files.length === 0) return;

    let targetWidth = widthInput ? parseInt(widthInput.value, 10) : null;
    let targetHeight = heightInput ? parseInt(heightInput.value, 10) : null;
    const percentage = percentageInput ? parseFloat(percentageInput.value) : null;
    const maintainAspect = maintainAspectCheckbox?.checked !== false;
    const format = formatSelect?.value || 'webp';
    const quality = qualityInput ? parseFloat(qualityInput.value) : 0.9;
    const mimeType = getMimeType(format);
    const extension = getExtension(format);

    // If percentage is set, calculate dimensions from first image
    if (percentage && (!targetWidth || !targetHeight)) {
      try {
        const firstFile = files[0];
        const bitmap = await createImageBitmap(firstFile);
        targetWidth = Math.round(bitmap.width * percentage / 100);
        targetHeight = Math.round(bitmap.height * percentage / 100);
        bitmap.close();
      } catch (err) {
        showError('No se pudo leer la imagen para calcular porcentaje');
        return;
      }
    }

    // If only one dimension provided, calculate the other maintaining aspect
    if ((targetWidth && !targetHeight) || (targetHeight && !targetWidth)) {
      try {
        const firstFile = files[0];
        const bitmap = await createImageBitmap(firstFile);
        if (targetWidth && !targetHeight) {
          targetHeight = Math.round(bitmap.height * targetWidth / bitmap.width);
        } else if (targetHeight && !targetWidth) {
          targetWidth = Math.round(bitmap.width * targetHeight / bitmap.height);
        }
        bitmap.close();
      } catch (err) {
        showError('No se pudo calcular la dimensión faltante');
        return;
      }
    }

    if (!targetWidth || !targetHeight || targetWidth < 1 || targetHeight < 1) {
      showError('Dimensiones inválidas');
      return;
    }

    resizeBtn.disabled = true;
    resizeBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    const results = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        dropZone.updateProgress(i, 0);

        const bitmap = await createImageBitmap(file);
        const originalWidth = bitmap.width;
        const originalHeight = bitmap.height;

        // Store dimensions from first image for percentage calculations
        if (i === 0) {
          lastWidth = originalWidth;
          lastHeight = originalHeight;
        }

        let finalWidth = targetWidth;
        let finalHeight = targetHeight;

        if (maintainAspect) {
          const imgAspect = originalWidth / originalHeight;
          const targetAspect = targetWidth / targetHeight;

          if (imgAspect > targetAspect) {
            finalHeight = Math.round(targetWidth / imgAspect);
            finalWidth = targetWidth;
          } else {
            finalWidth = Math.round(targetHeight * imgAspect);
            finalHeight = targetHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = finalWidth;
        canvas.height = finalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, finalWidth, finalHeight);
        bitmap.close();

        const blob = await new Promise(resolve => {
          canvas.toBlob(resolve, mimeType, quality);
        });

        if (!blob) throw new Error('Redimensionamiento fallido para ' + file.name);

        const originalSize = file.size;
        const resizedSize = blob.size;

        const url = URL.createObjectURL(blob);
        const newName = file.name.replace(/\.[^.]+$/, `-${finalWidth}x${finalHeight}.${extension}`);

        results.push({
          originalName: file.name,
          resizedName: newName,
          originalSize,
          resizedSize,
          originalDimensions: `${originalWidth}×${originalHeight}`,
          newDimensions: `${finalWidth}×${finalHeight}`,
          url,
          blob
        });

        dropZone.updateProgress(i, 100);
      }

      dropZone.clearProgress();
      showResults(results);

    } catch (err) {
      console.error('Resize error:', err);
      showError('Error al redimensionar: ' + err.message);
    } finally {
      resizeBtn.disabled = false;
      resizeBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResults(results) {
    const itemsHtml = results.map((r, i) => `
      <div class="result-item">
        <div class="result-preview">
          <img src="${r.url}" alt="${escapeHtml(r.originalName)}" loading="lazy">
        </div>
        <div class="result-info">
          <div class="result-name">${escapeHtml(r.resizedName)}</div>
          <div class="result-meta">
            ${r.originalDimensions} → ${r.newDimensions} · ${window.PDFTools.formatSize(r.resizedSize)}
          </div>
        </div>
        <div class="result-download">
          <a href="${r.url}" download="${r.resizedName}" class="btn btn-primary btn-sm">
            Descargar
          </a>
        </div>
      </div>
    `).join('');

    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">${results.length} imagen${results.length > 1 ? 'es' : ''} redimensionada${results.length > 1 ? 's' : ''}</h3>
        <div class="results-actions">
          <button type="button" class="btn btn-outline btn-sm" id="download-all">
            Descargar todo (ZIP)
          </button>
        </div>
      </div>
      ${itemsHtml}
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
        zip.file(r.resizedName, arrayBuffer);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resized-images-${Date.now()}.zip`;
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