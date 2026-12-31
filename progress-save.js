// progress-save.js
(function () {
  'use strict';

  var STORAGE_PREFIX = 'sec1_ae_2027_progress::';
  var GLOBAL_STATE_KEY = 'sec1_ae_2027_state';
  var DEBOUNCE_MS = 400;
  var SCROLL_THROTTLE_MS = 1000;
  var POLL_INTERVAL_MS = 200;
  var POLL_MAX_MS = 20000;
  var PILL_HIDE_MS = 1500;
  var RESTORE_PILL_MS = 2000;

  var debounceTimer = null;
  var pillHideTimer = null;
  var lastScrollSave = 0;
  var restoredOnce = false;
  var isRestoring = false;
  var resetting = false;
  var sessionHasAnswers = false;
  var pillEl = null;
  var pillTextEl = null;
  var resetBtnEl = null;

  function safeCall(fn) {
    try {
      if (typeof fn === 'function') return fn();
    } catch (_) {}
  }

  function getActiveCode() {
    try {
      if (typeof activeCode === 'string' && activeCode.trim()) {
        return activeCode.trim();
      }
    } catch (_) {}
    return '';
  }

  function getStorageKey(code) {
    return STORAGE_PREFIX + code;
  }

  function makeEmptyAnswers() {
    return {
      vocab: {},
      grammar: {},
      exam_r: {},
      exam_p2: {},
      poem1: {},
      poem2: {},
      poem_rhyme: {}
    };
  }

  function hasAnyOtherProgressKey(currentCode) {
    try {
      var currentKey = getStorageKey(currentCode);
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(STORAGE_PREFIX) === 0 && k !== currentKey) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function clearRewriteDomAndFeedback() {
    try {
      var list = document.getElementById('rewrite-list');
      if (!list) return;
      var cards = list.querySelectorAll('div.bg-white');
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var input = card.querySelector('input[type="text"]');
        if (input) {
          input.value = '';
          if (input.dataset) delete input.dataset.psChecked;
        }
        var children = card.children || [];
        for (var j = 0; j < children.length; j++) {
          var ch = children[j];
          if (ch === input) continue;
          if (ch.tagName === 'BUTTON' && (ch.textContent || '').trim() === 'Answer') continue;
          if (ch.dataset && ch.dataset.checked) delete ch.dataset.checked;
          if (/feedback|result|msg/i.test(ch.id || '') || /feedback|result|correct|wrong|green|red/i.test(ch.className || '')) {
            ch.textContent = '';
            ch.className = ch.className.replace(/\b(bg|text|border)-(green|emerald|red|rose)-\S+/g, '').trim();
          }
        }
      }
    } catch (_) {}
  }

  function rerenderCurrentTab() {
    var currentTab = (typeof state === 'object' && state && state.tab) || 'overview';
    var renderMap = {
      overview: typeof renderOverview === 'function' ? renderOverview : null,
      vocab: typeof renderVocab === 'function' ? renderVocab : null,
      grammar: typeof renderGrammar === 'function' ? renderGrammar : null,
      rewrite: typeof renderRewrite === 'function' ? renderRewrite : null,
      hamlet: typeof renderHamlet === 'function' ? renderHamlet : null,
      poetry: typeof renderPoetry === 'function' ? renderPoetry : null,
      exam: typeof renderExam === 'function' ? renderExam : null
    };
    if (renderMap[currentTab]) {
      safeCall(renderMap[currentTab]);
    }
    if (typeof updateGlobalScore === 'function') {
      safeCall(updateGlobalScore);
    }
  }

  function hasAnyAnswers(answersObj) {
    if (!answersObj || typeof answersObj !== 'object') return false;
    var secs = Object.keys(answersObj);
    for (var i = 0; i < secs.length; i++) {
      var bucket = answersObj[secs[i]];
      if (bucket && typeof bucket === 'object' && Object.keys(bucket).length > 0) {
        return true;
      }
    }
    return false;
  }

  function clonePlain(val, fallback) {
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return fallback;
    }
  }

  function mergeAnswersWinning(baseObj, savedObj) {
    var out = clonePlain(baseObj && typeof baseObj === 'object' ? baseObj : {}, {});
    if (!savedObj || typeof savedObj !== 'object') return out;
    var secs = Object.keys(savedObj);
    for (var i = 0; i < secs.length; i++) {
      var sec = secs[i];
      var savedBucket = savedObj[sec];
      if (!savedBucket || typeof savedBucket !== 'object') continue;
      if (!out[sec] || typeof out[sec] !== 'object') out[sec] = {};
      var ids = Object.keys(savedBucket);
      for (var j = 0; j < ids.length; j++) {
        var id = ids[j];
        out[sec][id] = savedBucket[id];
      }
    }
    return out;
  }

  function syncGlobalStateKey(answersObj, doneObj) {
    try {
      localStorage.setItem(
        GLOBAL_STATE_KEY,
        JSON.stringify({
          answers: clonePlain(answersObj || {}, {}),
          done: clonePlain(doneObj || {}, {})
        })
      );
    } catch (_) {}
  }

  function extractItemIdFromCard(card) {
    if (!card) return null;
    var spans = card.querySelectorAll('span');
    for (var i = 0; i < spans.length; i++) {
      var txt = (spans[i].textContent || '').trim();
      var m = txt.match(/^#(\d+)$/);
      if (m) return String(parseInt(m[1], 10));
    }
    var attrId = card.getAttribute('data-id') || card.getAttribute('data-item-id');
    if (attrId && /^\d+$/.test(attrId.trim())) return String(parseInt(attrId.trim(), 10));
    return null;
  }

  function isCardChecked(card, inputEl) {
    if (!card) return false;
    var cls = card.className || '';
    if (/green|emerald|red|rose|correct|wrong|checked|answered/i.test(cls)) {
      return true;
    }
    if (inputEl && inputEl.dataset && inputEl.dataset.psChecked === '1') {
      return true;
    }
    var children = card.children || [];
    for (var i = 0; i < children.length; i++) {
      var el = children[i];
      if (el === inputEl) continue;
      var c = el.className || '';
      var t = (el.textContent || '').trim();
      if (t && (/green|emerald|red|rose|correct|wrong/i.test(c) || el.dataset.checked === '1')) {
        return true;
      }
    }
    return false;
  }

  function readRewriteFromDom() {
    var rewriteMap = {};
    var lastId = null;
    try {
      var list = document.getElementById('rewrite-list');
      if (!list) return { map: rewriteMap, lastId: lastId };
      var cards = list.querySelectorAll('div.bg-white');
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var id = extractItemIdFromCard(card) || String(i + 1);
        var input = card.querySelector('input[type="text"]');
        var draft = input ? input.value : '';
        var checked = isCardChecked(card, input);
        rewriteMap[id] = {
          draft: draft,
          checked: Boolean(checked)
        };
        var numId = parseInt(id, 10);
        if (!isNaN(numId) && (draft || checked)) {
          lastId = numId;
        }
      }
    } catch (_) {}
    return { map: rewriteMap, lastId: lastId };
  }

  function ensurePill() {
    try {
      if (pillEl && document.body && document.body.contains(pillEl)) return pillEl;
      if (!document.body) return null;

      var wrap = document.createElement('div');
      wrap.id = 'progress-save-pill';
      wrap.dir = 'rtl';
      wrap.className = 'fixed bottom-3 left-3 z-50 flex items-center gap-2 pointer-events-none transition-opacity duration-300 opacity-45';
      wrap.style.pointerEvents = 'none';
      wrap.style.opacity = '0.45';

      var badge = document.createElement('div');
      badge.className = 'bg-white border rounded-full text-xs shadow text-slate-600 px-3 py-1.5 flex items-center gap-2';
      badge.style.pointerEvents = 'none';

      var textSpan = document.createElement('span');
      textSpan.textContent = 'محفوظ';

      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.textContent = '↺ ابدأ من جديد';
      resetBtn.className = 'text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer';
      resetBtn.style.pointerEvents = 'auto';
      resetBtn.style.background = 'transparent';
      resetBtn.style.border = 'none';
      resetBtn.style.padding = '0 4px';

      resetBtn.addEventListener('click', function (e) {
        try {
          if (e) {
            e.preventDefault();
            e.stopPropagation();
          }
          handleReset();
        } catch (_) {}
      });

      badge.appendChild(textSpan);
      badge.appendChild(resetBtn);
      wrap.appendChild(badge);
      document.body.appendChild(wrap);

      pillEl = wrap;
      pillTextEl = textSpan;
      resetBtnEl = resetBtn;
      return pillEl;
    } catch (_) {
      return null;
    }
  }

  function showPill(message, durationMs) {
    try {
      var code = getActiveCode();
      if (!code) return;
      var el = ensurePill();
      if (!el || !pillTextEl) return;

      pillTextEl.textContent = message || 'تم الحفظ ✓';
      el.style.opacity = '1';
      el.classList.remove('opacity-45');
      el.classList.add('opacity-100');

      if (pillHideTimer) {
        clearTimeout(pillHideTimer);
        pillHideTimer = null;
      }
      pillHideTimer = setTimeout(function () {
        hidePill();
      }, typeof durationMs === 'number' ? durationMs : PILL_HIDE_MS);
    } catch (_) {}
  }

  function hidePill() {
    try {
      if (!pillEl) return;
      if (pillTextEl) pillTextEl.textContent = 'محفوظ';
      pillEl.style.opacity = '0.45';
      pillEl.classList.remove('opacity-100');
      pillEl.classList.add('opacity-45');
    } catch (_) {}
  }

  function buildPayload(code) {
    var st = (typeof state === 'object' && state) ? state : {};
    var rw = readRewriteFromDom();
    return {
      v: 1,
      ts: Date.now(),
      code: code,
      tab: st.tab || 'overview',
      answers: clonePlain(st.answers || {}, {}),
      done: clonePlain(st.done || {}, {}),
      examPaper: st.examPaper || 'p1',
      rewrite: rw.map,
      lastId: rw.lastId,
      scrollY: typeof window.scrollY === 'number' ? window.scrollY : (window.pageYOffset || 0)
    };
  }

  function saveNow(showIndicator) {
    try {
      if (resetting) return false;
      var code = getActiveCode();
      if (!code) return false;
      var payload = buildPayload(code);
      localStorage.setItem(getStorageKey(code), JSON.stringify(payload));
      if (showIndicator !== false) {
        showPill('تم الحفظ ✓', PILL_HIDE_MS);
      } else {
        ensurePill();
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function scheduleSave(delayMs) {
    try {
      var code = getActiveCode();
      if (!code) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        debounceTimer = null;
        saveNow(true);
      }, typeof delayMs === 'number' ? delayMs : DEBOUNCE_MS);
    } catch (_) {}
  }

  function loadPayload(code) {
    try {
      if (!code) return null;
      var raw = localStorage.getItem(getStorageKey(code));
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.code && parsed.code !== code) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function findAnswerButton(card) {
    if (!card) return null;
    var btns = card.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if ((btns[i].textContent || '').trim() === 'Answer') {
        return btns[i];
      }
    }
    return null;
  }

  function applyRewritePayload(rewriteMap, lastId) {
    try {
      if (!rewriteMap || typeof rewriteMap !== 'object') return;
      var list = document.getElementById('rewrite-list');
      if (!list) return;

      var cards = list.querySelectorAll('div.bg-white');
      var targetCard = null;

      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var id = extractItemIdFromCard(card) || String(i + 1);
        var entry = rewriteMap[id];
        if (!entry) continue;

        var input = card.querySelector('input[type="text"]');
        if (input && typeof entry.draft === 'string') {
          input.value = entry.draft;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (entry.checked) {
          if (input && input.dataset) input.dataset.psChecked = '1';
          var btn = findAnswerButton(card);
          if (btn) {
            btn.click();
          }
        }
        if (lastId !== null && String(lastId) === String(id)) {
          targetCard = card;
        }
      }

      if (targetCard && typeof targetCard.scrollIntoView === 'function') {
        try {
          targetCard.scrollIntoView({ block: 'nearest' });
        } catch (_) {}
      }
    } catch (_) {}
  }

  function restoreForCode(code) {
    if (restoredOnce) return false;
    var saved = loadPayload(code);
    if (!saved) {
      restoredOnce = true;
      isRestoring = true;
      try {
        if (hasAnyOtherProgressKey(code)) {
          if (typeof state === 'object' && state) {
            state.answers = makeEmptyAnswers();
            state.done = {};
            state.rewriteOpen = {};
            syncGlobalStateKey(state.answers, state.done);
          }
          clearRewriteDomAndFeedback();
          rerenderCurrentTab();
          showPill('جاهز للبدء', PILL_HIDE_MS);
        } else {
          if (typeof state === 'object' && state) {
            state.answers = clonePlain(state.answers || {}, {});
            state.done = clonePlain(state.done || {}, {});
          }
          saveNow(false);
        }
      } finally {
        setTimeout(function () {
          isRestoring = false;
        }, 120);
      }
      return true;
    }

    restoredOnce = true;
    isRestoring = true;

    try {
      if (typeof state === 'object' && state) {
        if (saved.answers && typeof saved.answers === 'object') {
          state.answers = mergeAnswersWinning(state.answers, saved.answers);
        }
        if (saved.done && typeof saved.done === 'object') {
          state.done = clonePlain(saved.done, state.done || {});
        }
        if (typeof saved.examPaper === 'string' && saved.examPaper) {
          state.examPaper = saved.examPaper;
        }
        if (typeof saved.tab === 'string' && saved.tab) {
          state.tab = saved.tab;
        }
        syncGlobalStateKey(state.answers, state.done);
      }

      if (typeof updateGlobalScore === 'function') {
        safeCall(updateGlobalScore);
      }

      if (typeof switchTab === 'function' && saved.tab) {
        try {
          switchTab(saved.tab);
        } catch (_) {}
      }

      var rewriteMap = saved.rewrite;
      var lastId = saved.lastId;
      var targetScrollY = typeof saved.scrollY === 'number' ? saved.scrollY : 0;

      var applyAfterRender = function () {
        applyRewritePayload(rewriteMap, lastId);
        if (targetScrollY > 0) {
          try {
            window.scrollTo(0, targetScrollY);
          } catch (_) {}
        }
        showPill('تم استرجاع تقدمك', RESTORE_PILL_MS);
        setTimeout(function () {
          isRestoring = false;
        }, 120);
      };

      setTimeout(applyAfterRender, 80);
      setTimeout(function () {
        var list = document.getElementById('rewrite-list');
        if (list && list.querySelectorAll('div.bg-white').length > 0 && rewriteMap) {
          applyRewritePayload(rewriteMap, lastId);
        }
      }, 450);

      return true;
    } catch (_) {
      isRestoring = false;
      return false;
    }
  }

  function handleReset() {
    try {
      var code = getActiveCode();
      if (!code) return;
      var ok = window.confirm('هل تريد البدء من جديد؟ سيتم مسح إجاباتك المحفوظة على هذا الجهاز.');
      if (!ok) return;

      resetting = true;

      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }

      try {
        localStorage.removeItem(getStorageKey(code));
      } catch (_) {}

      sessionHasAnswers = false;

      if (typeof state === 'object' && state) {
        state.answers = makeEmptyAnswers();
        state.done = {};
        state.rewriteOpen = {};
        syncGlobalStateKey(state.answers, state.done);
      }

      location.reload();
    } catch (_) {}
  }

  function wrapGlobals() {
    try {
      if (typeof window.pickAnswer === 'function' && !window.pickAnswer._psWrapped) {
        var origPick = window.pickAnswer;
        var wrappedPick = function (sec, id, idx) {
          var res = origPick.apply(this, arguments);
          try {
            if (!isRestoring) {
              sessionHasAnswers = true;
              scheduleSave(DEBOUNCE_MS);
            }
          } catch (_) {}
          return res;
        };
        wrappedPick._psWrapped = true;
        window.pickAnswer = wrappedPick;
        try { pickAnswer = wrappedPick; } catch (_) {}
      }
    } catch (_) {}

    try {
      if (typeof window.switchTab === 'function' && !window.switchTab._psWrapped) {
        var origSwitch = window.switchTab;
        var wrappedSwitch = function (tab) {
          var res = origSwitch.apply(this, arguments);
          try {
            if (!isRestoring) {
              scheduleSave(DEBOUNCE_MS);
            }
          } catch (_) {}
          return res;
        };
        wrappedSwitch._psWrapped = true;
        window.switchTab = wrappedSwitch;
        try { switchTab = wrappedSwitch; } catch (_) {}
      }
    } catch (_) {}

    try {
      if (typeof window.setExamPaper === 'function' && !window.setExamPaper._psWrapped) {
        var origExam = window.setExamPaper;
        var wrappedExam = function (ep) {
          var res = origExam.apply(this, arguments);
          try {
            if (!isRestoring) {
              scheduleSave(DEBOUNCE_MS);
            }
          } catch (_) {}
          return res;
        };
        wrappedExam._psWrapped = true;
        window.setExamPaper = wrappedExam;
        try { setExamPaper = wrappedExam; } catch (_) {}
      }
    } catch (_) {}

    try {
      if (typeof window.unlockApp === 'function' && !window.unlockApp._psWrapped) {
        var origUnlock = window.unlockApp;
        var wrappedUnlock = function (label, studentName) {
          var res = origUnlock.apply(this, arguments);
          try {
            var code = getActiveCode();
            if (code && !restoredOnce) {
              restoreForCode(code);
            }
          } catch (_) {}
          return res;
        };
        wrappedUnlock._psWrapped = true;
        window.unlockApp = wrappedUnlock;
        try { unlockApp = wrappedUnlock; } catch (_) {}
      }
    } catch (_) {}
  }

  function bindDomListeners() {
    try {
      document.addEventListener('input', function (e) {
        try {
          if (isRestoring) return;
          var target = e && e.target;
          if (!target) return;
          var list = document.getElementById('rewrite-list');
          if (list && list.contains(target)) {
            sessionHasAnswers = true;
            scheduleSave(DEBOUNCE_MS);
          }
        } catch (_) {}
      }, true);

      document.addEventListener('click', function (e) {
        try {
          if (isRestoring) return;
          var target = e && e.target;
          if (!target) return;
          var list = document.getElementById('rewrite-list');
          if (list && list.contains(target)) {
            var btn = target.closest ? target.closest('button') : null;
            var input = null;
            var card = target.closest ? target.closest('div.bg-white') : null;
            if (btn && card) {
              input = card.querySelector('input[type="text"]');
              if (input && input.dataset) input.dataset.psChecked = '1';
            }
            sessionHasAnswers = true;
            scheduleSave(DEBOUNCE_MS);
          }
        } catch (_) {}
      }, true);

      window.addEventListener('scroll', function () {
        try {
          if (isRestoring) return;
          var code = getActiveCode();
          if (!code) return;
          var now = Date.now();
          if (now - lastScrollSave >= SCROLL_THROTTLE_MS) {
            lastScrollSave = now;
            saveNow(false);
          } else {
            scheduleSave(SCROLL_THROTTLE_MS);
          }
        } catch (_) {}
      }, { passive: true });

      document.addEventListener('visibilitychange', function () {
        try {
          if (document.visibilityState === 'hidden') {
            if (debounceTimer) {
              clearTimeout(debounceTimer);
              debounceTimer = null;
            }
            saveNow(false);
          }
        } catch (_) {}
      });

      window.addEventListener('pagehide', function () {
        try {
          if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
          }
          saveNow(false);
        } catch (_) {}
      });
    } catch (_) {}
  }

  function startCodePolling() {
    var start = Date.now();
    var tryCheck = function () {
      try {
        if (restoredOnce) return true;
        var code = getActiveCode();
        if (code) {
          if (typeof state === 'object' && state && hasAnyAnswers(state.answers)) {
            sessionHasAnswers = true;
          }
          restoreForCode(code);
          return true;
        }
      } catch (_) {}
      return false;
    };

    if (tryCheck()) return;

    var timer = setInterval(function () {
      if (tryCheck() || Date.now() - start >= POLL_MAX_MS) {
        clearInterval(timer);
      }
    }, POLL_INTERVAL_MS);
  }

  wrapGlobals();
  bindDomListeners();
  startCodePolling();
})();
