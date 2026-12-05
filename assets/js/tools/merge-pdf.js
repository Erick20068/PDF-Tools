/**
 * PDF Tools - Merge PDF Tool
 * Combines multiple PDF files into one
 */

(function() {
  'use strict';

  // Wait for PDF-lib to load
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
  let mergeBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;

  async function init() {
    try {
      await waitForPDFLib();
      setupUI();
    } catch (err) {
      console.error('Failed to initialize merge tool:', err);
      showError('No se pudo cargar la librería PDF. Recarga la página.');
    }
  }

  function setupUI() {
    // Initialize drop zone
    dropZone = window.PDFTools.initDropZone('drop-zone', {
      maxFiles: 50,
      acceptedTypes: ['application/pdf', '.pdf'],
      ariaLabel: 'Arrastra archivos PDF aquí o haz clic para seleccionar',
      onFilesChange: updateMergeButton
    });

    // Merge button
    mergeBtn = document.getElementById('merge-btn');
    if (mergeBtn) {
      mergeBtn.addEventListener('click', handleMerge);
    }

    // Results container
    resultsDiv = document.getElementById('results');

    // Loading overlay
    loadingOverlay = document.getElementById('loading-overlay');

    // Clear button
    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
      });
    }
  }

  function updateMergeButton(files) {
    if (mergeBtn) {
      mergeBtn.disabled = files.length < 2;
      mergeBtn.textContent = files.length >= 2
        ? `Unir ${files.length} PDFs`
        : 'Selecciona al menos 2 PDFs';
    }
  }

  async function handleMerge() {
    const files = dropZone.getFiles();
    if (files.length < 2) return;

    mergeBtn.disabled = true;
    mergeBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    try {
      const { PDFDocument } = window.PDFLib;
      const mergedPdf = await PDFDocument.create();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        dropZone.updateProgress(i, 0);

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach(page => mergedPdf.addPage(page));

        dropZone.updateProgress(i, 100);
      }

      dropZone.clearProgress();

      const pdfBytes = await mergedPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const fileCount = dropZone.getFiles().length;
      showResult(url, `merged-${Date.now()}.pdf`, blob.size, fileCount);

    } catch (err) {
      console.error('Merge error:', err);
      showError('Error al unir PDFs: ' + err.message);
    } finally {
      mergeBtn.disabled = false;
      mergeBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResult(url, filename, size, fileCount) {
    const formattedSize = window.PDFTools.formatSize(size);
    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">PDF unido correctamente</h3>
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
          <div class="result-meta">${fileCount} archivos combinados · ${formattedSize}</div>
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

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();