# PDF Tools - Design System

## Brand Identity
**Product**: PDF Tools - Free Online PDF & Image Utilities
**Tagline**: "Tus archivos nunca salen de tu dispositivo" / "Your files never leave your device"
**Tone**: Professional, trustworthy, privacy-first, utility-focused

## Color Palette (CSS Variables)

```css
:root {
  /* Primitive Colors */
  --color-blue-600: #2563EB;
  --color-blue-500: #3B82F6;
  --color-orange-500: #EA580C;
  --color-orange-600: #DC2626;
  --color-slate-50: #F8FAFC;
  --color-slate-100: #F1F5F9;
  --color-slate-200: #E2E8F0;
  --color-slate-300: #CBD5E1;
  --color-slate-400: #94A3B8;
  --color-slate-500: #64748B;
  --color-slate-600: #475569;
  --color-slate-700: #334155;
  --color-slate-800: #1E293B;
  --color-slate-900: #0F172A;
  --color-white: #FFFFFF;
  --color-red-600: #DC2626;
  --color-green-600: #059669;

  /* Semantic Colors */
  --color-primary: var(--color-blue-600);
  --color-on-primary: var(--color-white);
  --color-secondary: var(--color-blue-500);
  --color-on-secondary: var(--color-white);
  --color-accent: var(--color-orange-500);
  --color-on-accent: var(--color-white);
  --color-background: var(--color-slate-50);
  --color-foreground: var(--color-slate-900);
  --color-card: var(--color-white);
  --color-card-foreground: var(--color-slate-900);
  --color-muted: var(--color-slate-100);
  --color-muted-foreground: var(--color-slate-500);
  --color-border: var(--color-slate-200);
  --color-destructive: var(--color-red-600);
  --color-on-destructive: var(--color-white);
  --color-ring: var(--color-blue-600);
  --color-success: var(--color-green-600);
  --color-on-success: var(--color-white);
}

[data-theme="dark"] {
  --color-background: var(--color-slate-900);
  --color-foreground: var(--color-slate-50);
  --color-card: var(--color-slate-800);
  --color-card-foreground: var(--color-slate-50);
  --color-muted: var(--color-slate-800);
  --color-muted-foreground: var(--color-slate-400);
  --color-border: var(--color-slate-700);
  --color-on-secondary: var(--color-slate-900);
}
```

## Typography

**Primary Font**: Outfit (headings, UI elements)
**Secondary Font**: Work Sans (body text, long-form content)

```css
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Work+Sans:wght@300;400;500;600;700&display=swap');

:root {
  --font-heading: 'Outfit', system-ui, -apple-system, sans-serif;
  --font-body: 'Work Sans', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  --text-xs: 0.75rem;    /* 12px */
  --text-sm: 0.875rem;   /* 14px */
  --text-base: 1rem;     /* 16px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.25rem;    /* 20px */
  --text-2xl: 1.5rem;    /* 24px */
  --text-3xl: 1.875rem;  /* 30px */
  --text-4xl: 2.25rem;   /* 36px */
  --text-5xl: 3rem;      /* 48px */

  --leading-tight: 1.1;
  --leading-snug: 1.375;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
}
```

## Spacing Scale

```css
:root {
  --space-0: 0;
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  --space-16: 4rem;     /* 64px */
  --space-20: 5rem;     /* 80px */
  --space-24: 6rem;     /* 96px */
}
```

## Border Radius

```css
:root {
  --radius-none: 0;
  --radius-sm: 0.25rem;   /* 4px */
  --radius-md: 0.375rem;  /* 6px */
  --radius-lg: 0.5rem;    /* 8px */
  --radius-xl: 0.75rem;   /* 12px */
  --radius-2xl: 1rem;     /* 16px */
  --radius-full: 9999px;
}
```

## Shadows

```css
:root {
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
}
```

## Breakpoints (Mobile-First)

```css
:root {
  --bp-sm: 640px;
  --bp-md: 768px;
  --bp-lg: 1024px;
  --bp-xl: 1280px;
  --bp-2xl: 1536px;
}
```

## Component Tokens

### Buttons
```css
.btn {
  --btn-height: 2.75rem; /* 44px - touch target */
  --btn-padding-x: 1.5rem;
  --btn-font-size: var(--text-sm);
  --btn-font-weight: 500;
  --btn-radius: var(--radius-lg);
  --btn-transition: all 150ms ease;
}

.btn-primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.btn-primary:hover { background: #1D4ED8; }
.btn-primary:focus-visible { box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.4); }

.btn-secondary {
  background: var(--color-secondary);
  color: var(--color-on-secondary);
}
.btn-accent {
  background: var(--color-accent);
  color: var(--color-on-accent);
}
.btn-accent:hover { background: #C2410C; }

.btn-outline {
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-foreground);
}
.btn-outline:hover { background: var(--color-muted); }

.btn-ghost {
  background: transparent;
  color: var(--color-foreground);
}
.btn-ghost:hover { background: var(--color-muted); }
```

### Cards
```css
.card {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
  transition: box-shadow 200ms ease, border-color 200ms ease;
}
.card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-slate-300);
}
```

### Inputs
```css
.input {
  width: 100%;
  height: var(--btn-height);
  padding: 0 var(--space-4);
  font-size: var(--text-base);
  font-family: var(--font-body);
  color: var(--color-foreground);
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
}
```

## Animation & Motion

```css
:root {
  --duration-fast: 150ms;
  --duration-normal: 200ms;
  --duration-slow: 300ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## AdSense Ad Slots

```css
.ad-slot {
  min-height: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-muted);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  margin: var(--space-6) 0;
  overflow: hidden;
}

.ad-slot--leaderboard { min-height: 90px; }
.ad-slot--rectangle { min-height: 250px; }
.ad-slot--mobile { min-height: 50px; }

.ad-label {
  font-size: var(--text-xs);
  color: var(--color-muted-foreground);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-2);
}
```

## Performance Budgets

- **LCP Target**: < 2.5s
- **CLS Target**: < 0.1
- **FID Target**: < 100ms
- **Total JS (gzipped)**: < 170KB
- **Total CSS (gzipped)**: < 50KB
- **Fonts**: Preload critical, subset, font-display: swap
- **Images**: WebP/AVIF, lazy-loaded, explicit dimensions
- **Third-party**: Only AdSense (async), Google Fonts (preconnect)

## Accessibility Requirements

- [ ] Color contrast ≥ 4.5:1 (AA) for all text
- [ ] Focus visible on all interactive elements
- [ ] Keyboard navigable
- [ ] Semantic HTML5 structure
- [ ] ARIA labels where needed
- [ ] Reduced motion respected
- [ ] Lang attributes on all pages
- [ ] Alt text for all images