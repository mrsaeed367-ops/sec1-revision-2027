// tester-links.js - one-time tester links for outside reviewers
(function () {
  'use strict';

  var TESTER_TOKENS = {
    '173fe94426fbe3eabb9cefd3b22cebf8': 'Atef',
    'b887bac395a8f7b3e02e2b1d2467cf6b': 'Suad',
    'ab30223ade69fe0160023d4a773db0cc': 'Ahmed (owner test)'
  };
  var LOCAL_SENTINEL = 'TESTER-LOCAL';
  var BADGE_TEXT = 'TESTER';

  try {
    if (window.__sec1ReviewModeInitialized) return;

    var params = new URLSearchParams(window.location.search || '');
    var providedToken = params.get('tester');
    var testerName = providedToken && Object.prototype.hasOwnProperty.call(TESTER_TOKENS, providedToken) ? TESTER_TOKENS[providedToken] : '';

    // Tester mode turns on ONLY when ?tester= exists AND matches one of the two tokens exactly
    if (!testerName) {
      return;
    }
    BADGE_TEXT = 'TESTER - ' + testerName;
    window.__SEC1_TESTER_NAME = testerName;

    window.__sec1ReviewModeInitialized = true;
    window.__SEC1_REVIEW_MODE = true;

    // Capture the saved tab immediately, before the app's own start-up can overwrite it
    var initialSavedTab = '';
    try { initialSavedTab = savedReviewTab(); } catch (e) {}

    // 1. Real isolation: wrap window.callApi so ONLY action === 'questions' passes through.
    // Every other action resolves immediately with { ok: false } and zero network activity.
    var originalCallApi = typeof window.callApi === 'function' ? window.callApi : null;

    function isQuestionsAction(p) {
      if (!p) return false;
      if (typeof p === 'object') {
        return p.action === 'questions';
      }
      if (typeof p === 'string') {
        try {
          return new URLSearchParams(p).get('action') === 'questions';
        } catch (e) {
          return false;
        }
      }
      return false;
    }

    function createIsolatedCallApi(origFn) {
      var wrapper = function (callParams, timeoutMs) {
        try {
          if (isQuestionsAction(callParams) && typeof origFn === 'function') {
            return origFn.call(this, callParams, timeoutMs);
          }
        } catch (e) {
          // Swallow and fail closed
        }
        return Promise.resolve({ ok: false });
      };
      wrapper.__isReviewIsolationWrapper = true;
      return wrapper;
    }

    window.callApi = createIsolatedCallApi(originalCallApi);

    // 2. Keep activeToken empty; set activeCode to local sentinel ONLY after callApi is blocked
    // so progress-save.js stores locally under sec1_ae_2027_progress::REVIEW-LOCAL.
    try {
      window.activeToken = '';
    } catch (e) {}

    try {
      if (typeof activeToken !== 'undefined') {
        // eslint-disable-next-line no-global-assign
        activeToken = '';
      }
    } catch (e) {}

    try {
      window.activeCode = LOCAL_SENTINEL;
    } catch (e) {}

    try {
      if (typeof activeCode !== 'undefined') {
        // eslint-disable-next-line no-global-assign
        activeCode = LOCAL_SENTINEL;
      }
    } catch (e) {}

    // Helper: hide an element safely
    function hideEl(el) {
      if (!el || !el.style) return;
      el.style.setProperty('display', 'none', 'important');
      el.setAttribute('aria-hidden', 'true');
    }

    // Helper: empty an element safely
    function emptyEl(el) {
      if (!el) return;
      el.innerHTML = '';
    }

    // Helper: apply DOM isolation, bypass gate, hide leaderboard/class, scrub containers
    function applyReviewUI() {
      try {
        // Re-assert callApi isolation in case anything overwrote it
        if (typeof window.callApi !== 'function' || !window.callApi.__isReviewIsolationWrapper) {
          window.callApi = createIsolatedCallApi(window.callApi);
        }

        // Re-assert token empty and local sentinel set
        try { window.activeToken = ''; } catch (e) {}
        try { if (typeof activeToken !== 'undefined') activeToken = ''; } catch (e) {}
        try { window.activeCode = LOCAL_SENTINEL; } catch (e) {}
        try { if (typeof activeCode !== 'undefined') activeCode = LOCAL_SENTINEL; } catch (e) {}

        // 3. Hide access gate and show app shell
        var gateSelectors = [
          '#access-gate',
          '#gate',
          '#login-gate',
          '#auth-gate',
          '.access-gate',
          '.gate-overlay'
        ];
        for (var g = 0; g < gateSelectors.length; g++) {
          var gateNodes = document.querySelectorAll(gateSelectors[g]);
          for (var gi = 0; gi < gateNodes.length; gi++) {
            hideEl(gateNodes[gi]);
          }
        }

        var shellSelectors = [
          '#app-shell',
          '#app',
          '#main-app',
          '.app-shell'
        ];
        for (var s = 0; s < shellSelectors.length; s++) {
          var shellEl = document.querySelector(shellSelectors[s]);
          if (shellEl) {
            shellEl.style.removeProperty('display');
            if (getComputedStyle(shellEl).display === 'none') {
              shellEl.style.display = 'block';
            }
            shellEl.removeAttribute('aria-hidden');
          }
        }

        // Show badge text as 'مراجعة'
        var badgeSelectors = [
          '#code-badge',
          '#student-code-badge',
          '#active-code-badge',
          '#user-code-badge',
          '.student-code-badge',
          '.code-badge'
        ];
        for (var b = 0; b < badgeSelectors.length; b++) {
          var badgeNodes = document.querySelectorAll(badgeSelectors[b]);
          for (var bi = 0; bi < badgeNodes.length; bi++) {
            if (badgeNodes[bi].textContent !== BADGE_TEXT) {
              badgeNodes[bi].textContent = BADGE_TEXT;
            }
          }
        }

        // 4. Hide Leaderboard tab, Leaderboard panel, and class card completely
        hideEl(document.getElementById('tab-board'));
        hideEl(document.getElementById('sec-board'));
        hideEl(document.getElementById('ov-class-card'));

        // 5. Empty any leaderboard containers so nothing pre-fetched or residual is shown
        var lbIds = ['lb-podium', 'lb-list', 'lb-me', 'lb-idle'];
        for (var i = 0; i < lbIds.length; i++) {
          emptyEl(document.getElementById(lbIds[i]));
        }

        // 7. Defensive scrub: if any pupil data/score appears in #sec-board, empty it.
        // For #sec-overview, clear any residual class/pupil text inside #ov-class-card.
        var secBoard = document.getElementById('sec-board');
        if (secBoard && (secBoard.textContent || '').trim().length > 0) {
          emptyEl(secBoard);
        }

        var ovClassCard = document.getElementById('ov-class-card');
        if (ovClassCard && (ovClassCard.textContent || '').trim().length > 0) {
          emptyEl(ovClassCard);
        }

        // Switch to the overview tab if not already active (and not currently on another valid tab)
        var overviewTab = document.getElementById('tab-overview');
        var secOverview = document.getElementById('sec-overview');
        if (secOverview && secBoard && secBoard.classList.contains('active')) {
          secBoard.classList.remove('active');
          if (overviewTab && typeof overviewTab.click === 'function') {
            overviewTab.click();
          } else {
            secOverview.classList.add('active');
            secOverview.style.removeProperty('display');
          }
        }
      } catch (e) {
        // Never throw
      }
    }

    var startTabApplied = false;
    var ALLOWED_TABS = ['overview', 'vocab', 'grammar', 'rewrite', 'hamlet', 'poetry', 'exam'];

    function savedReviewTab() {
      try {
        var raw = localStorage.getItem('sec1_ae_2027_progress::' + LOCAL_SENTINEL);
        if (!raw) return '';
        var parsed = JSON.parse(raw);
        var t = parsed && parsed.tab ? String(parsed.tab) : '';
        return ALLOWED_TABS.indexOf(t) > -1 ? t : '';
      } catch (e) {
        return '';
      }
    }

    function goToTab(tab) {
      try {
        if (typeof window.switchTab === 'function') {
          window.switchTab(tab);
          return;
        }
        var btn = document.getElementById('tab-' + tab);
        if (btn && typeof btn.click === 'function') {
          btn.click();
          return;
        }
        var sec = document.getElementById('sec-' + tab);
        if (sec) {
          sec.style.removeProperty('display');
          sec.classList.add('active');
        }
      } catch (e) {}
    }

    function restoreStartTabOnce() {
      if (startTabApplied) return;
      startTabApplied = true;
      goToTab(initialSavedTab || 'overview');
    }

    function runStartupPass() {
      applyReviewUI();
      restoreStartTabOnce();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runStartupPass);
    } else {
      runStartupPass();
    }

    // Repeat to ensure the app's own startup cannot re-lock the gate or show blocked panels
    setTimeout(runStartupPass, 300);
    setTimeout(runStartupPass, 1000);
    setTimeout(applyReviewUI, 2000);
  } catch (e) {
    // Guarantee this file can never break the site
  }
})();
