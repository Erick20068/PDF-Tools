/**
 * PDF Tools - Split PDF Tool
 * Extracts pages from a PDF into separate files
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
  let splitBtn = null;
  let resultsDiv = null;
  let loadingOverlay = null;
  let pageRangeInput = null;

  async function init() {
    try {
      await waitForPDFLib();
      setupUI();
    } catch (err) {
      console.error('Failed to initialize split tool:', err);
      showError('No se pudo cargar la librería PDF. Recarga la página.');
    }
  }

  function setupUI() {
    dropZone = window.PDFTools.initDropZone('drop-zone', {
      maxFiles: 1,
      acceptedTypes: ['application/pdf', '.pdf'],
      ariaLabel: 'Arrastra un archivo PDF aquí o haz clic para seleccionar',
      onFilesChange: updateUI
    });

    splitBtn = document.getElementById('split-btn');
    if (splitBtn) {
      splitBtn.addEventListener('click', handleSplit);
    }

    resultsDiv = document.getElementById('results');
    loadingOverlay = document.getElementById('loading-overlay');
    pageRangeInput = document.getElementById('page-range');

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        dropZone.clear();
        if (pageRangeInput) pageRangeInput.value = '';
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'none';
        updateUI([]);
      });
    }

    if (pageRangeInput) {
      pageRangeInput.addEventListener('input', () => updateUI(dropZone.getFiles()));
    }
  }

  function updateUI(files) {
    const hasFile = files.length > 0;
    const hasRange = pageRangeInput && pageRangeInput.value.trim() !== '';

    if (splitBtn) {
      splitBtn.disabled = !hasFile || !hasRange;
      if (!hasFile) {
        splitBtn.textContent = 'Sube un PDF primero';
      } else if (!hasRange) {
        splitBtn.textContent = 'Especifica páginas a extraer';
      } else {
        splitBtn.textContent = 'Dividir PDF';
      }
    }
  }

  function parsePageRange(rangeStr, totalPages) {
    const pages = new Set();
    const parts = rangeStr.split(',').map(p => p.trim());

    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(n => parseInt(n.trim(), 10));
        if (!isNaN(start) && !isNaN(end)) {
          const s = Math.max(1, Math.min(start, totalPages));
          const e = Math.max(1, Math.min(end, totalPages));
          for (let i = s; i <= e; i++) pages.add(i - 1); // 0-indexed
        }
      } else {
        const num = parseInt(part, 10);
        if (!isNaN(num) && num >= 1 && num <= totalPages) {
          pages.add(num - 1);
        }
      }
    }

    return Array.from(pages).sort((a, b) => a - b);
  }

  async function handleSplit() {
    const files = dropZone.getFiles();
    if (files.length === 0) return;

    const rangeStr = pageRangeInput?.value || '';
    if (!rangeStr.trim()) return;

    splitBtn.disabled = true;
    splitBtn.classList.add('btn-loading');
    loadingOverlay.style.display = 'flex';
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';

    try {
      const { PDFDocument } = window.PDFLib;
      const file = files[0];
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const totalPages = pdf.getPageCount();

      const pageIndices = parsePageRange(rangeStr, totalPages);

      if (pageIndices.length === 0) {
        throw new Error('No se encontraron páginas válidas en el rango especificado');
      }

      const zip = new JSZip();
      const baseName = file.name.replace(/\.pdf$/i, '');

      for (let i = 0; i < pageIndices.length; i++) {
        const pageIndex = pageIndices[i];
        const newPdf = await PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdf, [pageIndex]);
        newPdf.addPage(copiedPage);

        const pdfBytes = await newPdf.save();
        zip.file(`${baseName}-page-${pageIndex + 1}.pdf`, pdfBytes);

        dropZone.updateProgress(0, Math.round((i + 1) / pageIndices.length * 100));
      }

      dropZone.clearProgress();

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);

      showResult(url, `${baseName}-split.zip`, zipBlob.size, pageIndices.length);

    } catch (err) {
      console.error('Split error:', err);
      showError('Error al dividir PDF: ' + err.message);
    } finally {
      splitBtn.disabled = false;
      splitBtn.classList.remove('btn-loading');
      loadingOverlay.style.display = 'none';
    }
  }

  function showResult(url, filename, size, pageCount) {
    const formattedSize = window.PDFTools.formatSize(size);
    resultsDiv.innerHTML = `
      <div class="results-header">
        <h3 class="results-title">PDF dividido correctamente</h3>
      </div>
      <div class="result-item">
        <div class="result-preview">
          <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 100%; height: 100%; color: var(--color-primary);">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="9" x2="21" y2="9"></line>
            <line x1="9" y1="21" x2="9" y2="9"></line>
          </svg>
        </div>
        <div class="result-info">
          <div class="result-name">${escapeHtml(filename)}</div>
          <div class="result-meta">${pageCount} páginas extraídas · ${formattedSize} (ZIP)</div>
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