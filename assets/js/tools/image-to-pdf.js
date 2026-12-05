/**
 * PDF Tools - Image to PDF Tool
 * Converts images to PDF document
 */

(function() {
  'use strict';

  function waitForPDFLib() {
    return new Promise((resolve, reject) => {
      if (window.PDFLib) {
        resolve(window.PDFLib);
        return;
      }
      const checkInterval = setInterval(() => {
        if (window.PDFLib) {
          clearInterval(checkInterval);
          resolve(window.PDFLib);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(checkInterval);
        reject(new Error('PDF-lib failed to load'));
      }, 10000);
    });
  }

  let dropZone = null;
  let convertBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;
  let pageSizeSelect = null;
  let orientationSelect = null;
  let marginInput = null;

  async function init() {
    try {
      await waitForPDFLib();
      setupUI();
    } catch (err) {
      console.error('Failed to initialize image-to-pdf tool:', err);
      showError('No se pudo cargar la librería PDF. Recarga la página.');
    }
  }

  function setupUI() {
    dropZone = window.PDFTools.initDropZone('drop-zone', {
      maxFiles: 50,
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
    pageSizeSelect = document.getElementById('page-size');
    orientationSelect = document.getElementById('orientation');
    marginInput = document.getElementById('margin');

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
        updateUI([]);
      });
    }

    [pageSizeSelect, orientationSelect, marginInput].forEach(el => {
      if (el) el.addEventListener('change', () => updateUI(dropZone.getFiles()));
    });
  }

  function updateUI(files) {
    const hasFiles = files.length > 0;
    if (convertBtn) {
      convertBtn.disabled = !hasFiles;
      convertBtn.textContent = hasFiles
        ? `Crear PDF con ${files.length} imagen${files.length > 1 ? 'es' : ''}`
        : 'Selecciona imágenes para convertir a PDF';
    }
  }

  function getPageDimensions(size, orientation) {
    const sizes = {
      a4: { w: 595.28, h: 841.89 }, // points (1/72 inch)
      letter: { w: 612, h: 792 },
      legal: { w: 612, h: 1008 },
      fit: null // fit to image
    };
    const dim = sizes[size];
    if (!dim) return null; // fit to image

    if (orientation === 'landscape') {
      return { width: dim.h, height: dim.w };
    }
    return { width: dim.w, height: dim.h };
  }

  async function handleConvert() {
    const files = dropZone.getFiles();
    if (files.length === 0) return;

    const pageSize = pageSizeSelect?.value || 'a4';
    const orientation = orientationSelect?.value || 'portrait';
    const margin = marginInput ? parseFloat(marginInput.value) : 0;
    const pageDims = getPageDimensions(pageSize, orientation);

    convertBtn.disabled = true;
    convertBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    try {
      const { PDFDocument } = window.PDFLib;
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        dropZone.updateProgress(i, 0);

        const arrayBuffer = await file.arrayBuffer();
        let image;
        let imgWidth, imgHeight;

        if (file.type === 'image/png') {
          image = await pdfDoc.embedPng(arrayBuffer);
        } else {
          image = await pdfDoc.embedJpg(arrayBuffer);
        }
        imgWidth = image.width;
        imgHeight = image.height;

        let page;
        if (pageDims) {
          page = pdfDoc.addPage([pageDims.width, pageDims.height]);
          const pageWidth = pageDims.width - margin * 2;
          const pageHeight = pageDims.height - margin * 2;

          const imgAspect = imgWidth / imgHeight;
          const pageAspect = pageWidth / pageHeight;

          let drawWidth, drawHeight, x, y;

          if (imgAspect > pageAspect) {
            drawWidth = pageWidth;
            drawHeight = pageWidth / imgAspect;
          } else {
            drawHeight = pageHeight;
            drawWidth = pageHeight * imgAspect;
          }

          x = margin + (pageWidth - drawWidth) / 2;
          y = margin + (pageHeight - drawHeight) / 2;

          page.drawImage(image, { x, y, width: drawWidth, height: drawHeight });
        } else {
          // Fit to image
          page = pdfDoc.addPage([imgWidth + margin * 2, imgHeight + margin * 2]);
          page.drawImage(image, { x: margin, y: margin, width: imgWidth, height: imgHeight });
        }

        dropZone.updateProgress(i, 100);
      }

      dropZone.clearProgress();

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const filename = `images-to-pdf-${Date.now()}.pdf`;

      showResult(url, filename, blob.size, files.length);

    } catch (err) {
      console.error('Image to PDF error:', err);
      showError('Error al crear PDF: ' + err.message);
    } finally {
      convertBtn.disabled = false;
      convertBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResult(url, filename, size, imageCount) {
    const formattedSize = window.PDFTools.formatSize(size);
    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">PDF creado correctamente</h3>
      </div>
      <div class="result-item">
        <div class="result-preview">
          <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 100%; height: 100%; color: var(--color-primary);">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
        </div>
        <div class="result-info">
          <div class="result-name">${escapeHtml(filename)}</div>
          <div class="result-meta">${imageCount} imagen${imageCount > 1 ? 'es' : ''} · ${formattedSize}</div>
        </div>
        <div class="result-download">
          <a href="${url}" download="${filename}" class="btn btn-primary btn-icon" aria-label="Descargar ${escapeHtml(filename)}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
          </a>
        </div>
      </div>
    `;
    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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