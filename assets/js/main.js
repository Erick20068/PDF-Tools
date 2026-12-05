/**
 * PDF Tools - Main JavaScript
 * Shared functionality across all pages
 */

(function() {
  'use strict';

  // ========================================
  // Theme Management
  // ========================================
  const THEME_KEY = 'pdftools-theme';
  const THEME_ATTR = 'data-theme';

  function getPreferredTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute(THEME_ATTR, theme);
    localStorage.setItem(THEME_KEY, theme);
    updateThemeIcons(theme);
  }

  function updateThemeIcons(theme) {
    const toggles = document.querySelectorAll('.theme-toggle');
    toggles.forEach(toggle => {
      const sunIcon = toggle.querySelector('.sun-icon');
      const moonIcon = toggle.querySelector('.moon-icon');
      if (sunIcon && moonIcon) {
        sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
        moonIcon.style.display = theme === 'dark' ? 'none' : 'block';
      }
    });
  }

  function initTheme() {
    const theme = getPreferredTheme();
    applyTheme(theme);

    document.querySelectorAll('.theme-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute(THEME_ATTR);
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    });

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      if (!localStorage.getItem(THEME_KEY)) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }

  // ========================================
  // Check for Selected Files (prevent language change data loss)
  // ========================================
  function checkForSelectedFiles() {
    // Check drop zone file inputs
    const dropZones = document.querySelectorAll('.drop-zone');
    for (const zone of dropZones) {
      const input = zone.querySelector('.drop-zone-input');
      if (input && input.files && input.files.length > 0) {
        return true;
      }
      // Check file list items
      const fileList = zone.querySelector('.file-list');
      if (fileList && fileList.children.length > 0) {
        return true;
      }
    }
    return false;
  }

  // ========================================
  // Language Selector
  // ========================================
  function initLanguageSelector() {
    const selectors = document.querySelectorAll('.lang-selector');
    selectors.forEach(selector => {
      const btn = selector.querySelector('.lang-btn');
      const dropdown = selector.querySelector('.lang-dropdown');

      if (btn && dropdown) {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          dropdown.style.opacity = dropdown.style.opacity === '1' ? '0' : '1';
          dropdown.style.visibility = dropdown.style.visibility === 'visible' ? 'hidden' : 'visible';
          dropdown.style.transform = dropdown.style.transform === 'translateY(0)' ? 'translateY(-8px)' : 'translateY(0)';
        });

        dropdown.querySelectorAll('.lang-option').forEach(option => {
          option.addEventListener('click', () => {
            const lang = option.dataset.lang;
            const currentPath = window.location.pathname;
            let newPath;

            if (lang === 'en') {
              newPath = currentPath.replace(/^\/es\//, '/en/');
              if (!newPath.startsWith('/en/') && !newPath.startsWith('/es/')) {
                newPath = '/en' + currentPath;
              }
            } else {
              newPath = currentPath.replace(/^\/en\//, '/es/');
              if (!newPath.startsWith('/en/') && !newPath.startsWith('/es/')) {
                newPath = '/es' + currentPath;
              }
            }

            // Check if user has files selected (prevent data loss)
            const hasFiles = checkForSelectedFiles();
            if (hasFiles) {
              const confirmMsg = lang === 'en' 
                ? 'You have files selected. Changing language will reload the page and clear your selection. Continue?'
                : 'Tienes archivos seleccionados. Cambiar el idioma recargará la página y perderás tu selección. ¿Continuar?';
              
              if (!confirm(confirmMsg)) {
                return; // User cancelled
              }
            }

            window.location.href = newPath;
          });
        });
      }
    });

    // Close dropdown on outside click
    document.addEventListener('click', () => {
      document.querySelectorAll('.lang-dropdown').forEach(d => {
        d.style.opacity = '0';
        d.style.visibility = 'hidden';
        d.style.transform = 'translateY(-8px)';
      });
    });
  }

  // ========================================
  // Mobile Menu
  // ========================================
  function initMobileMenu() {
    const menuBtn = document.querySelector('.menu-btn');
    const nav = document.querySelector('.nav');

    if (menuBtn && nav) {
      menuBtn.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('nav-open');
        menuBtn.setAttribute('aria-expanded', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });

      // Close on nav link click
      nav.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
          nav.classList.remove('nav-open');
          menuBtn.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        });
      });
    }
  }

  // ========================================
  // File Drop Zone
  // ========================================
  function initDropZone(zoneId, options = {}) {
    const zone = document.getElementById(zoneId);
    if (!zone) return null;

    const input = zone.querySelector('.drop-zone-input');
    const fileList = zone.querySelector('.file-list') || createFileList(zone);
    const maxFiles = options.maxFiles || 10;
    const maxSize = options.maxSize || 100 * 1024 * 1024; // 100MB
    const acceptedTypes = options.acceptedTypes || [];
    const onFilesChange = options.onFilesChange || (() => {});

    let files = [];

    function createFileList(container) {
      const list = document.createElement('div');
      list.className = 'file-list';
      container.appendChild(list);
      return list;
    }

    function formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function validateFile(file) {
      if (acceptedTypes.length > 0) {
        const matched = acceptedTypes.some(type => {
          if (type.endsWith('/*')) {
            return file.type.startsWith(type.slice(0, -1));
          }
          return file.type === type || file.name.toLowerCase().endsWith(type.toLowerCase());
        });
        if (!matched) {
          return { valid: false, error: 'Tipo de archivo no permitido' };
        }
      }
      if (file.size > maxSize) {
        return { valid: false, error: 'Archivo demasiado grande (máx. ' + formatSize(maxSize) + ')' };
      }
      return { valid: true };
    }

    function addFiles(newFiles) {
      const validFiles = [];
      for (const file of newFiles) {
        if (files.length >= maxFiles) break;
        const validation = validateFile(file);
        if (validation.valid) {
          files.push(file);
          validFiles.push(file);
        } else {
          showError(file.name + ': ' + validation.error);
        }
      }
      if (validFiles.length > 0) {
        renderFileList();
        onFilesChange(files);
      }
    }

    function removeFile(index) {
      files.splice(index, 1);
      renderFileList();
      onFilesChange(files);
    }

    function renderFileList() {
      fileList.innerHTML = '';
      files.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.innerHTML = `
          <div class="file-info">
            <div class="file-name">${escapeHtml(file.name)}</div>
            <div class="file-size">${formatSize(file.size)}</div>
            <div class="file-progress" style="display: none;">
              <div class="file-progress-bar"></div>
            </div>
          </div>
          <div class="file-actions">
            <button type="button" class="file-remove" data-index="${index}" aria-label="Eliminar ${escapeHtml(file.name)}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        `;
        fileList.appendChild(item);
      });
    }

    // Event delegation for delete buttons (handles dynamic elements)
    fileList.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('.file-remove');
      if (removeBtn) {
        e.stopPropagation();
        const index = parseInt(removeBtn.dataset.index, 10);
        if (!isNaN(index)) {
          removeFile(index);
        }
      }
    });

    function showError(message) {
      // Simple toast notification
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
      }, 3000);
    }

    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    function updateFileProgress(index, progress) {
      const item = fileList.children[index];
      if (item) {
        const progressBar = item.querySelector('.file-progress-bar');
        const progressContainer = item.querySelector('.file-progress');
        if (progressBar && progressContainer) {
          progressContainer.style.display = 'block';
          progressBar.style.width = progress + '%';
        }
      }
    }

    function clearProgress() {
      fileList.querySelectorAll('.file-progress').forEach(el => {
        el.style.display = 'none';
        el.querySelector('.file-progress-bar').style.width = '0%';
      });
    }

    // Event listeners
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      zone.addEventListener(eventName, preventDefaults, false);
      document.body.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      zone.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      zone.addEventListener(eventName, unhighlight, false);
    });

    zone.addEventListener('drop', handleDrop, false);
    
    // Click handler for file input - must be synchronous for user activation
    zone.addEventListener('click', function(e) {
      // Don't trigger if clicking on file list items or buttons
      if (e.target.closest('.file-item') || e.target.closest('button')) return;
      input.click();
    }, false);
    
    input.addEventListener('change', handleInputChange, false);

    function preventDefaults(e) {
      e.preventDefault();
      e.stopPropagation();
    }

    function highlight() {
      zone.classList.add('drag-active');
    }

    function unhighlight() {
      zone.classList.remove('drag-active');
    }

    function handleDrop(e) {
      const dt = e.dataTransfer;
      const droppedFiles = Array.from(dt.files);
      addFiles(droppedFiles);
    }

    function handleInputChange(e) {
      const selectedFiles = Array.from(e.target.files);
      addFiles(selectedFiles);
      input.value = '';
    }

    // Keyboard support
    zone.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        input.click();
      }
    });

    zone.setAttribute('tabindex', '0');
    zone.setAttribute('role', 'button');
    zone.setAttribute('aria-label', options.ariaLabel || 'Área para subir archivos');

    return {
      getFiles: () => files,
      addFiles,
      removeFile,
      clear: () => { files = []; renderFileList(); onFilesChange(files); },
      updateProgress: updateFileProgress,
      clearProgress,
      maxFiles,
      maxSize
    };
  }

  // ========================================
  // FAQ Accordion
  // ========================================
  function initFAQ() {
    document.querySelectorAll('.faq-item').forEach(item => {
      const question = item.querySelector('.faq-question');
      if (question) {
        question.addEventListener('click', () => {
          const isOpen = item.hasAttribute('open');
          // Close all others (optional - remove for multi-open)
          // document.querySelectorAll('.faq-item').forEach(i => i.removeAttribute('open'));
          if (!isOpen) {
            item.setAttribute('open', '');
          } else {
            item.removeAttribute('open');
          }
        });
      }
    });
  }

  // ========================================
  // Smooth Scroll for Anchor Links
  // ========================================
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
          const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
          window.scrollTo({ top: targetPosition, behavior: 'smooth' });
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  // ========================================
  // Copy to Clipboard
  // ========================================
  async function copyToClipboard(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      const originalText = button.textContent;
      button.textContent = button.dataset.copiedText || 'Copiado';
      button.classList.add('copied');
      setTimeout(() => {
        button.textContent = originalText;
        button.classList.remove('copied');
      }, 2000);
      return true;
    } catch (err) {
      console.error('Failed to copy:', err);
      return false;
    }
  }

  // ========================================
  // AdSense Initialization
  // ========================================
  function initAdSense() {
    // AdSense auto-ads are handled by the script in head
    // This function can be used for manual ad placement if needed
    window.adsbygoogle = window.adsbygoogle || [];
  }

  // ========================================
  // Performance Observer
  // ========================================
  function initPerformanceMonitoring() {
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver(list => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          console.log('LCP:', lastEntry.startTime);
          // Send to analytics if needed
        });
        lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      } catch (e) {
        // Not supported
      }
    }
  }

  // ========================================
  // Initialize All
  // ========================================
  function init() {
    initTheme();
    initLanguageSelector();
    initMobileMenu();
    initFAQ();
    initSmoothScroll();
    initAdSense();
    initPerformanceMonitoring();

    // Add slide animations for toasts
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Export for tool-specific scripts
  window.PDFTools = {
    initDropZone,
    copyToClipboard,
    formatSize: (bytes) => {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }
  };
})();