(() => {
  'use strict';

  const STORAGE_KEY = 'ae_theme_mode_v1';
  const MODES = ['system', 'light', 'dark'];
  const MEDIA = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function normalizeMode(raw) {
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'system';
  }

  function readSavedMode() {
    try {
      const val = window.localStorage.getItem(STORAGE_KEY);
      return normalizeMode(val);
    } catch (_) {
      return 'system';
    }
  }

  function writeSavedMode(mode) {
    try {
      window.localStorage.setItem(STORAGE_KEY, normalizeMode(mode));
    } catch (_) {}
  }

  function resolveEffectiveTheme(mode) {
    if (mode === 'dark' || mode === 'light') return mode;
    return MEDIA && MEDIA.matches ? 'dark' : 'light';
  }

  let currentMode = readSavedMode();

  function applyTheme(mode, persist) {
    currentMode = normalizeMode(mode);
    if (persist) writeSavedMode(currentMode);

    const effective = resolveEffectiveTheme(currentMode);
    const root = document.documentElement;
    root.dataset.themeMode = currentMode;
    root.dataset.theme = effective;
    root.classList.toggle('dark', effective === 'dark');
    root.style.colorScheme = effective;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', effective === 'dark' ? '#0b1220' : '#0b1a33');
    }

    syncToggleUI();
  }

  const CSS = `
    :root {
      color-scheme: light;
      --ae-bg: #f8fafc;
      --ae-surface: #ffffff;
      --ae-surface-2: #f1f5f9;
      --ae-surface-3: #e2e8f0;
      --ae-border: #e2e8f0;
      --ae-border-strong: #cbd5e1;
      --ae-text: #0f172a;
      --ae-text-2: #475569;
      --ae-text-3: #64748b;
      --ae-accent: #1d4ed8;
      --ae-accent-hover: #1e40af;
      --ae-accent-soft: #eff6ff;
      --ae-accent-border: #bfdbfe;
      --ae-ok-bg: #f0fdf4;
      --ae-ok-border: #16a34a;
      --ae-ok-text: #14532d;
      --ae-err-bg: #fef2f2;
      --ae-err-border: #dc2626;
      --ae-err-text: #7f1d1d;
      --ae-warn-bg: #fffbeb;
      --ae-warn-border: #fcd34d;
      --ae-warn-text: #92400e;
    }

    html[data-theme="dark"] {
      color-scheme: dark;
      --ae-bg: #0b1220;
      --ae-surface: #111827;
      --ae-surface-2: #1e293b;
      --ae-surface-3: #334155;
      --ae-border: #1f2937;
      --ae-border-strong: #374151;
      --ae-text: #f1f5f9;
      --ae-text-2: #cbd5e1;
      --ae-text-3: #94a3b8;
      --ae-accent: #3b82f6;
      --ae-accent-hover: #2563eb;
      --ae-accent-soft: rgba(59, 130, 246, 0.16);
      --ae-accent-border: rgba(96, 165, 250, 0.42);
      --ae-ok-bg: rgba(22, 163, 74, 0.18);
      --ae-ok-border: #22c55e;
      --ae-ok-text: #86efac;
      --ae-err-bg: rgba(220, 38, 38, 0.20);
      --ae-err-border: #f87171;
      --ae-err-text: #fca5a5;
      --ae-warn-bg: rgba(245, 158, 11, 0.16);
      --ae-warn-border: rgba(251, 191, 36, 0.45);
      --ae-warn-text: #fcd34d;
    }

    /* Toggle widget */
    .ae-theme-toggle {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border-radius: 8px;
      border: 1px solid var(--ae-border);
      background: var(--ae-surface-2);
      font-family: 'Cairo', 'Inter', system-ui, sans-serif;
      font-size: 11px;
      line-height: 1;
      flex-shrink: 0;
    }
    .ae-theme-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 5px 7px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--ae-text-2);
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
    }
    .ae-theme-btn:hover {
      color: var(--ae-text);
    }
    .ae-theme-btn[aria-pressed="true"] {
      background: var(--ae-surface);
      color: var(--ae-text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
    }
    .ae-theme-btn svg {
      width: 13px;
      height: 13px;
      flex-shrink: 0;
    }

    /* Dark mode surface & utility overrides */
    html[data-theme="dark"] body {
      background-color: var(--ae-bg) !important;
      color: var(--ae-text) !important;
    }

    html[data-theme="dark"] #access-gate {
      background-color: var(--ae-bg) !important;
    }

    html[data-theme="dark"] header,
    html[data-theme="dark"] footer,
    html[data-theme="dark"] #access-gate > div,
    html[data-theme="dark"] #sec-board .bg-white,
    html[data-theme="dark"] #sec-overview .bg-white,
    html[data-theme="dark"] #sec-vocab .bg-white,
    html[data-theme="dark"] #sec-grammar .bg-white,
    html[data-theme="dark"] #sec-rewrite .bg-white,
    html[data-theme="dark"] #sec-hamlet .bg-white,
    html[data-theme="dark"] #sec-poetry .bg-white,
    html[data-theme="dark"] #sec-exam .bg-white,
    html[data-theme="dark"] #qbank-panel,
    html[data-theme="dark"] #feedback-panel,
    html[data-theme="dark"] #lb-me,
    html[data-theme="dark"] #lb-list,
    html[data-theme="dark"] #lb-idle,
    html[data-theme="dark"] #lb-loading,
    html[data-theme="dark"] #lb-empty,
    html[data-theme="dark"] .bg-white {
      background-color: var(--ae-surface) !important;
      color: var(--ae-text) !important;
    }

    html[data-theme="dark"] .bg-white\\/70 {
      background-color: rgba(17, 24, 39, 0.72) !important;
      color: var(--ae-text) !important;
    }

    html[data-theme="dark"] .bg-slate-50,
    html[data-theme="dark"] .bg-slate-50\\/50,
    html[data-theme="dark"] .bg-slate-50\\/60,
    html[data-theme="dark"] #lb-idle > div:first-child,
    html[data-theme="dark"] #sec-overview .bg-slate-50 {
      background-color: var(--ae-surface-2) !important;
    }

    html[data-theme="dark"] .bg-slate-100,
    html[data-theme="dark"] #signin-role-tabs,
    html[data-theme="dark"] #login-mode-row {
      background-color: var(--ae-surface-2) !important;
    }

    html[data-theme="dark"] .bg-slate-200 {
      background-color: var(--ae-surface-3) !important;
    }

    html[data-theme="dark"] .hover\\:bg-slate-50:hover,
    html[data-theme="dark"] .hover\\:bg-slate-100:hover {
      background-color: var(--ae-surface-2) !important;
    }
    html[data-theme="dark"] .hover\\:bg-slate-200:hover {
      background-color: #475569 !important;
    }
    html[data-theme="dark"] .hover\\:text-slate-900:hover,
    html[data-theme="dark"] .hover\\:text-slate-700:hover {
      color: var(--ae-text) !important;
    }

    html[data-theme="dark"] .bg-slate-900 {
      background-color: #0f172a !important;
      border-color: var(--ae-border-strong);
    }
    html[data-theme="dark"] .bg-slate-900.text-white,
    html[data-theme="dark"] .bg-slate-900 .text-white {
      color: #f8fafc !important;
    }

    html[data-theme="dark"] #role-student-btn.bg-white,
    html[data-theme="dark"] #role-teacher-btn.bg-white,
    html[data-theme="dark"] #mode-code-btn.bg-white,
    html[data-theme="dark"] #mode-pass-btn.bg-white,
    html[data-theme="dark"] #vocab-mode-quiz.bg-white,
    html[data-theme="dark"] #vocab-mode-study.bg-white,
    html[data-theme="dark"] #grammar-mode-quiz.bg-white,
    html[data-theme="dark"] #grammar-mode-study.bg-white,
    html[data-theme="dark"] #hact-act1.bg-white,
    html[data-theme="dark"] #hact-act2.bg-white,
    html[data-theme="dark"] #hact-act3.bg-white,
    html[data-theme="dark"] #hview-qa.bg-white,
    html[data-theme="dark"] #hview-quotes.bg-white,
    html[data-theme="dark"] #ep-p1.bg-white,
    html[data-theme="dark"] #ep-p2.bg-white,
    html[data-theme="dark"] #acc-uk.bg-white,
    html[data-theme="dark"] #acc-us.bg-white,
    html[data-theme="dark"] #spd-1.bg-white,
    html[data-theme="dark"] #spd-075.bg-white,
    html[data-theme="dark"] .ae-theme-toggle .bg-white {
      background-color: var(--ae-surface-3) !important;
      color: var(--ae-text) !important;
    }

    html[data-theme="dark"] .border-slate-100,
    html[data-theme="dark"] .border-slate-200,
    html[data-theme="dark"] .border-slate-300,
    html[data-theme="dark"] .border-dashed {
      border-color: var(--ae-border) !important;
    }

    html[data-theme="dark"] .divide-slate-100 > :not([hidden]) ~ :not([hidden]),
    html[data-theme="dark"] .divide-slate-200 > :not([hidden]) ~ :not([hidden]) {
      border-color: var(--ae-border) !important;
    }

    html[data-theme="dark"] .text-slate-900,
    html[data-theme="dark"] .text-slate-800 {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .text-slate-700,
    html[data-theme="dark"] .text-slate-600 {
      color: var(--ae-text-2) !important;
    }
    html[data-theme="dark"] .text-slate-500,
    html[data-theme="dark"] .text-slate-400 {
      color: var(--ae-text-3) !important;
    }
    html[data-theme="dark"] .text-slate-300 {
      color: #cbd5e1 !important;
    }
    html[data-theme="dark"] .text-blue-300 {
      color: #93c5fd !important;
    }

    /* Navigation tabs & scroll fade */
    html[data-theme="dark"] .nav-tab {
      color: var(--ae-text-2);
    }
    html[data-theme="dark"] .nav-tab:hover {
      color: var(--ae-text);
    }
    html[data-theme="dark"] .nav-tab.active {
      color: #60a5fa;
      border-bottom-color: #60a5fa;
    }
    html[data-theme="dark"] #tabs-scroll-hint {
      background: linear-gradient(to right, rgba(17, 24, 39, 0), rgba(17, 24, 39, 0.96) 45%, var(--ae-surface));
    }

    /* Inputs, selects, textareas & buttons */
    html[data-theme="dark"] input,
    html[data-theme="dark"] select,
    html[data-theme="dark"] textarea {
      background-color: var(--ae-surface-2) !important;
      color: var(--ae-text) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] input::placeholder,
    html[data-theme="dark"] textarea::placeholder {
      color: var(--ae-text-3) !important;
    }
    html[data-theme="dark"] .ring-brand-600 {
      --tw-ring-color: #60a5fa !important;
    }

    html[data-theme="dark"] .bg-brand-50,
    html[data-theme="dark"] .bg-brand-100,
    html[data-theme="dark"] #preview-eye {
      background-color: var(--ae-accent-soft) !important;
      border-color: var(--ae-accent-border) !important;
      color: #93c5fd !important;
    }
    html[data-theme="dark"] .border-brand-100,
    html[data-theme="dark"] .border-brand-200 {
      border-color: var(--ae-accent-border) !important;
    }
    html[data-theme="dark"] #preview-eye:hover {
      background-color: rgba(59, 130, 246, 0.25) !important;
    }
    html[data-theme="dark"] .text-brand-600,
    html[data-theme="dark"] .text-brand-700 {
      color: #60a5fa !important;
    }
    html[data-theme="dark"] .bg-brand-600 {
      background-color: var(--ae-accent) !important;
    }
    html[data-theme="dark"] .bg-brand-600:hover,
    html[data-theme="dark"] .hover\\:bg-brand-700:hover {
      background-color: var(--ae-accent-hover) !important;
    }

    /* Practice option buttons & green صح / red غلط states */
    html[data-theme="dark"] .opt-btn {
      background-color: var(--ae-surface-2);
      border-color: var(--ae-border-strong);
      color: var(--ae-text);
    }
    html[data-theme="dark"] .opt-btn:hover:not(:disabled) {
      background-color: var(--ae-surface-3) !important;
      border-color: #60a5fa !important;
    }
    html[data-theme="dark"] .opt-correct,
    html[data-theme="dark"] .ans-correct,
    html[data-theme="dark"] .is-correct,
    html[data-theme="dark"] [data-answer-state="correct"] {
      background-color: var(--ae-ok-bg) !important;
      border-color: var(--ae-ok-border) !important;
      color: var(--ae-ok-text) !important;
    }
    html[data-theme="dark"] .opt-wrong,
    html[data-theme="dark"] .ans-wrong,
    html[data-theme="dark"] .is-wrong,
    html[data-theme="dark"] [data-answer-state="wrong"] {
      background-color: var(--ae-err-bg) !important;
      border-color: var(--ae-err-border) !important;
      color: var(--ae-err-text) !important;
    }
    html[data-theme="dark"] .bg-emerald-50 {
      background-color: var(--ae-ok-bg) !important;
    }
    html[data-theme="dark"] .border-emerald-600 {
      border-color: var(--ae-ok-border) !important;
    }
    html[data-theme="dark"] .text-green-700,
    html[data-theme="dark"] .text-emerald-700,
    html[data-theme="dark"] #feedback-done {
      color: #86efac !important;
    }
    html[data-theme="dark"] .text-red-700,
    html[data-theme="dark"] .text-rose-700,
    html[data-theme="dark"] .text-rose-800 {
      color: #fca5a5 !important;
    }

    /* Notices, errors & trap boxes */
    html[data-theme="dark"] #offline-notice,
    html[data-theme="dark"] #lb-error,
    html[data-theme="dark"] .bg-amber-50 {
      background-color: var(--ae-warn-bg) !important;
      border-color: var(--ae-warn-border) !important;
      color: var(--ae-warn-text) !important;
    }
    html[data-theme="dark"] .text-amber-500 {
      color: #fbbf24 !important;
    }
    html[data-theme="dark"] .text-amber-800 {
      color: #fcd34d !important;
    }
    html[data-theme="dark"] #access-error,
    html[data-theme="dark"] #access-name-error,
    html[data-theme="dark"] #preview-error,
    html[data-theme="dark"] #teacher-error,
    html[data-theme="dark"] #fb-error,
    html[data-theme="dark"] .bg-red-50 {
      background-color: var(--ae-err-bg) !important;
      border-color: var(--ae-err-border) !important;
      color: var(--ae-err-text) !important;
    }
    html[data-theme="dark"] .bg-rose-50 {
      background-color: var(--ae-err-bg) !important;
      border-color: var(--ae-err-border) !important;
    }

    /* Progress bars & skeletons */
    html[data-theme="dark"] #ov-bar,
    html[data-theme="dark"] #lb-me-bar {
      background-color: var(--ae-accent) !important;
    }
    html[data-theme="dark"] #lb-loading .bg-slate-100,
    html[data-theme="dark"] #ov-grid .bg-slate-100 {
      background-color: var(--ae-surface-2) !important;
    }

    /* ==================== TEACHER DASHBOARD (teacher.html) ==================== */
    html[data-theme="dark"] #teacher-gate,
    html[data-theme="dark"] .gate {
      background: var(--ae-bg) !important;
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .gate-card {
      background: var(--ae-surface) !important;
      border-color: var(--ae-border) !important;
      color: var(--ae-text) !important;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
    }
    html[data-theme="dark"] .gate-title {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .gate-sub {
      color: var(--ae-text-3) !important;
    }
    html[data-theme="dark"] .gate-divider {
      border-top-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] .field-label {
      color: var(--ae-text-2) !important;
    }
    html[data-theme="dark"] .input,
    html[data-theme="dark"] .input-code,
    html[data-theme="dark"] .search-input {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] .input:focus {
      border-color: #60a5fa !important;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25) !important;
    }
    html[data-theme="dark"] .btn-primary {
      background: var(--ae-accent) !important;
      color: #ffffff !important;
    }
    html[data-theme="dark"] .btn-primary:hover:not(:disabled) {
      background: var(--ae-accent-hover) !important;
    }
    html[data-theme="dark"] .btn-outline {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text-2) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] .btn-outline:hover:not(:disabled) {
      background: var(--ae-surface-3) !important;
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .btn-outline.active {
      background: var(--ae-accent-soft) !important;
      border-color: #60a5fa !important;
      color: #93c5fd !important;
    }
    html[data-theme="dark"] .err-box {
      background: var(--ae-err-bg) !important;
      border-color: var(--ae-err-border) !important;
      color: var(--ae-err-text) !important;
    }

    html[data-theme="dark"] #dash-shell,
    html[data-theme="dark"] #dash-shell header,
    html[data-theme="dark"] #dash-shell .container,
    html[data-theme="dark"] #dash-shell .header-row,
    html[data-theme="dark"] #dash-shell .header-actions,
    html[data-theme="dark"] #dash-shell main {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] #dash-shell header {
      background: var(--ae-surface) !important;
      border-bottom-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] .brand h1 {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .brand p,
    html[data-theme="dark"] .meta-time,
    html[data-theme="dark"] .count-label {
      color: var(--ae-text-3) !important;
    }

    /* Inline-styled header / view-switch controls on teacher.html */
    html[data-theme="dark"] #back-link {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] #view-switch {
      background: linear-gradient(var(--ae-bg) 70%, rgba(11, 18, 32, 0)) !important;
    }
    html[data-theme="dark"] #view-switch button {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] #view-switch button[style*="background:#1D4ED8"],
    html[data-theme="dark"] #view-switch button[style*="background: #1D4ED8"],
    html[data-theme="dark"] #view-switch button[style*="background: rgb(29, 78, 216)"] {
      background: var(--ae-accent) !important;
      color: #ffffff !important;
      border-color: var(--ae-accent) !important;
    }

    /* KPIs & toolbar */
    html[data-theme="dark"] .kpi-grid {
      color: var(--ae-text);
    }
    html[data-theme="dark"] .kpi-card {
      background: var(--ae-surface) !important;
      border-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] .kpi-label {
      color: var(--ae-text-3) !important;
    }
    html[data-theme="dark"] .kpi-value {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .kpi-value.green {
      color: #4ade80 !important;
    }
    html[data-theme="dark"] .toolbar,
    html[data-theme="dark"] .toolbar-left {
      color: var(--ae-text);
    }

    /* Table & rows */
    html[data-theme="dark"] .table-wrap {
      background: var(--ae-surface) !important;
      border-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] table,
    html[data-theme="dark"] thead th,
    html[data-theme="dark"] tbody tr,
    html[data-theme="dark"] tbody td {
      border-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] thead th {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text-2) !important;
    }
    html[data-theme="dark"] tbody tr {
      background: var(--ae-surface) !important;
    }
    html[data-theme="dark"] tbody td {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] tr.row-today {
      background: rgba(22, 163, 74, 0.14) !important;
    }
    html[data-theme="dark"] tr.row-today td:first-child {
      box-shadow: inset 3px 0 0 #22c55e !important;
    }
    html[data-theme="dark"] .code-mono {
      color: var(--ae-text) !important;
    }

    /* Badges */
    html[data-theme="dark"] .badge-today {
      background: rgba(22, 163, 74, 0.22) !important;
      color: #86efac !important;
    }
    html[data-theme="dark"] .badge-live {
      background: #16a34a !important;
      color: #ffffff !important;
    }
    html[data-theme="dark"] .badge-sec {
      background: var(--ae-accent-soft) !important;
      color: #93c5fd !important;
    }
    html[data-theme="dark"] .badge-blocked {
      background: var(--ae-err-bg) !important;
      color: #fca5a5 !important;
    }
    html[data-theme="dark"] .muted {
      color: var(--ae-text-3) !important;
    }

    /* Sessions & expanders */
    html[data-theme="dark"] .sess-latest {
      color: var(--ae-text-2) !important;
    }
    html[data-theme="dark"] .sess-toggle {
      background: var(--ae-surface-2) !important;
      color: var(--ae-text-2) !important;
      border-color: var(--ae-border-strong) !important;
    }
    html[data-theme="dark"] .sess-toggle:hover {
      background: var(--ae-surface-3) !important;
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .sess-detail-row td {
      background: var(--ae-surface-2) !important;
    }
    html[data-theme="dark"] .sess-list {
      color: var(--ae-text-2);
    }
    html[data-theme="dark"] .sess-item {
      background: var(--ae-surface) !important;
      border-color: var(--ae-border) !important;
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] .est-tag {
      background: var(--ae-warn-bg) !important;
      color: var(--ae-warn-text) !important;
    }
    html[data-theme="dark"] .empty-state {
      color: var(--ae-text-3) !important;
    }

    /* Question bank & actions */
    html[data-theme="dark"] #qbank,
    html[data-theme="dark"] #q-form-wrap,
    html[data-theme="dark"] #feedback-view,
    html[data-theme="dark"] #classes-view #cls-panel,
    html[data-theme="dark"] #asks-view {
      background: var(--ae-surface) !important;
      border-color: var(--ae-border) !important;
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] #q-form-wrap {
      background: var(--ae-surface-2) !important;
    }
    html[data-theme="dark"] .q-row {
      border-top-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] .q-actions {
      color: var(--ae-text);
    }
    html[data-theme="dark"] .q-act {
      color: var(--ae-text);
    }
    html[data-theme="dark"] .q-act-edit {
      background: var(--ae-accent-soft) !important;
      border-color: var(--ae-accent-border) !important;
      color: #93c5fd !important;
    }
    html[data-theme="dark"] .q-act-del {
      background: var(--ae-err-bg) !important;
      border-color: rgba(248, 113, 113, 0.45) !important;
      color: #fca5a5 !important;
    }

    /* Inline-styled panels/cards inside teacher views */
    html[data-theme="dark"] #dash-shell [style*="background:#fff"],
    html[data-theme="dark"] #dash-shell [style*="background: #fff"],
    html[data-theme="dark"] #dash-shell [style*="background:#FFF"],
    html[data-theme="dark"] #dash-shell [style*="background:#FFFFFF"],
    html[data-theme="dark"] #dash-shell [style*="background: #FFFFFF"] {
      background-color: var(--ae-surface) !important;
      color: var(--ae-text) !important;
      border-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="background:#F8FAFC"],
    html[data-theme="dark"] #dash-shell [style*="background:#F1F5F9"] {
      background-color: var(--ae-surface-2) !important;
      color: var(--ae-text-2) !important;
      border-color: var(--ae-border) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="background:#FFFBEB"] {
      background-color: var(--ae-warn-bg) !important;
      color: var(--ae-warn-text) !important;
      border-color: var(--ae-warn-border) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="background:#ECFDF5"] {
      background-color: var(--ae-ok-bg) !important;
      color: #86efac !important;
      border-color: rgba(34, 197, 94, 0.45) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#0F172A"] {
      color: var(--ae-text) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#334155"],
    html[data-theme="dark"] #dash-shell [style*="color:#475569"] {
      color: var(--ae-text-2) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#64748B"],
    html[data-theme="dark"] #dash-shell [style*="color:#94A3B8"] {
      color: var(--ae-text-3) !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#B91C1C"] {
      color: #fca5a5 !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#065F46"],
    html[data-theme="dark"] #dash-shell [style*="color:#15803D"] {
      color: #86efac !important;
    }
    html[data-theme="dark"] #dash-shell [style*="color:#92400E"],
    html[data-theme="dark"] #dash-shell [style*="color:#78350F"] {
      color: #fcd34d !important;
    }
  `;

  function injectStyleOnce() {
    if (document.getElementById('ae-theme-styles')) return;
    const style = document.createElement('style');
    style.id = 'ae-theme-styles';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function buildToggleElement() {
    const wrap = document.createElement('div');
    wrap.className = 'ae-theme-toggle';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Theme switcher');
    wrap.dataset.aeThemeToggle = '1';

    const items = [
      {
        mode: 'system',
        label: 'تلقائي',
        title: 'Follow device theme',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>'
      },
      {
        mode: 'light',
        label: 'فاتح',
        title: 'Light theme',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      },
      {
        mode: 'dark',
        label: 'داكن',
        title: 'Dark theme',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>'
      }
    ];

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ae-theme-btn';
      btn.dataset.themeMode = item.mode;
      btn.title = item.title;
      btn.setAttribute('aria-label', item.title);
      btn.setAttribute('aria-pressed', String(currentMode === item.mode));
      btn.innerHTML = `${item.svg}<span>${item.label}</span>`;
      btn.addEventListener('click', () => applyTheme(item.mode, true));
      wrap.appendChild(btn);
    }

    return wrap;
  }

  function syncToggleUI() {
    const buttons = document.querySelectorAll('.ae-theme-btn[data-theme-mode]');
    buttons.forEach((btn) => {
      const active = btn.dataset.themeMode === currentMode;
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function mountToggles() {
    const slots = document.querySelectorAll('[data-theme-slot], #theme-toggle-slot, #theme-slot');
    slots.forEach((slot) => {
      if (slot.querySelector('[data-ae-theme-toggle]')) return;
      slot.innerHTML = '';
      slot.appendChild(buildToggleElement());
    });
    syncToggleUI();
  }

  // Apply immediately before first paint
  injectStyleOnce();
  applyTheme(currentMode, false);

  if (MEDIA) {
    const onSystemChange = () => {
      if (currentMode === 'system') applyTheme('system', false);
    };
    if (typeof MEDIA.addEventListener === 'function') {
      MEDIA.addEventListener('change', onSystemChange);
    } else if (typeof MEDIA.addListener === 'function') {
      MEDIA.addListener(onSystemChange);
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      applyTheme(readSavedMode(), false);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectStyleOnce();
      mountToggles();
      applyTheme(currentMode, false);
    });
  } else {
    mountToggles();
    applyTheme(currentMode, false);
  }

  window.AETheme = {
    setMode: (mode) => applyTheme(mode, true),
    getMode: () => currentMode,
    getEffective: () => resolveEffectiveTheme(currentMode),
    mount: mountToggles
  };
})();

