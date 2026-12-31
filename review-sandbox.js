// review-sandbox.js
(function () {
  'use strict';

  if (window.__AE_REVIEW_SANDBOX_LOADED__) {
    return;
  }
  window.__AE_REVIEW_SANDBOX_LOADED__ = true;

  var REVIEW_CODE = 'AE-REVIEW-01';
  var observer = null;
  var pollTimer = null;
  var pollDeadline = 0;
  var appliedOnce = false;
  var capturedNames = [];

  function getActiveCode() {
    try {
      if (typeof activeCode === 'string') {
        return activeCode.trim().toUpperCase();
      }
    } catch (_) {}
    try {
      if (typeof window.activeCode === 'string') {
        return window.activeCode.trim().toUpperCase();
      }
    } catch (_) {}
    return '';
  }

  function isReviewAccount() {
    return getActiveCode() === REVIEW_CODE;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function hideEl(el) {
    if (!el) return;
    el.style.display = 'none';
  }

  function harvestLeaderboardNames() {
    try {
      var names = new Set(capturedNames);

      var selectors = ['#lb-podium', '#lb-list', '#lb-me', '#lb-idle', '#sec-board'];
      for (var i = 0; i < selectors.length; i++) {
        var root = document.querySelector(selectors[i]);
        if (!root) continue;
        var nodes = root.querySelectorAll('[data-name], [data-student], .lb-name, .student-name, strong, b, td, li');
        for (var j = 0; j < nodes.length; j++) {
          var txt = (nodes[j].textContent || '').trim();
          if (txt && txt.length > 1 && txt.length < 120) {
            names.add(txt.toLowerCase());
          }
        }
      }

      var data = null;
      try {
        if (typeof lbData !== 'undefined') data = lbData;
      } catch (_) {}
      if (!data && window.lbData) data = window.lbData;

      if (Array.isArray(data)) {
        for (var k = 0; k < data.length; k++) {
          var entry = data[k];
          if (!entry) continue;
          if (typeof entry === 'string') {
            names.add(entry.trim().toLowerCase());
          } else if (typeof entry === 'object') {
            ['name', 'student', 'studentName', 'fullName', 'displayName', 'username'].forEach(function (prop) {
              if (typeof entry[prop] === 'string' && entry[prop].trim()) {
                names.add(entry[prop].trim().toLowerCase());
              }
            });
          }
        }
      }

      capturedNames = Array.from(names).filter(Boolean);
    } catch (_) {}
  }

  function neutralizeGlobals() {
    var noop = function () {};

    try {
      if (typeof stopBoardPoll === 'function') {
        stopBoardPoll();
      }
    } catch (_) {}

    try {
      if (typeof loadBoard === 'function') {
        loadBoard = noop;
      }
    } catch (_) {}
    try {
      window.loadBoard = noop;
    } catch (_) {}

    try {
      if (typeof startBoardPoll === 'function') {
        startBoardPoll = noop;
      }
    } catch (_) {}
    try {
      window.startBoardPoll = noop;
    } catch (_) {}

    try {
      if (typeof renderBoard === 'function') {
        renderBoard = noop;
      }
    } catch (_) {}
    try {
      window.renderBoard = noop;
    } catch (_) {}

    try {
      if (typeof loadMyClass === 'function') {
        loadMyClass = noop;
      }
    } catch (_) {}
    try {
      window.loadMyClass = noop;
    } catch (_) {}

    try {
      if (typeof lbData !== 'undefined') {
        lbData = null;
      }
    } catch (_) {}
    try {
      window.lbData = null;
    } catch (_) {}
  }

  function hideAndEmptyTargets() {
    hideEl(document.getElementById('tab-board'));

    var secBoard = document.getElementById('sec-board');
    hideEl(secBoard);

    var boardClearIds = ['lb-podium', 'lb-list', 'lb-me', 'lb-idle'];
    for (var i = 0; i < boardClearIds.length; i++) {
      clearEl(document.getElementById(boardClearIds[i]));
    }

    var classCard = document.getElementById('ov-class-card');
    hideEl(classCard);
    clearEl(classCard);
  }

  function redirectIfBoardActive() {
    try {
      var currentTab = '';
      if (typeof state !== 'undefined' && state && typeof state.tab === 'string') {
        currentTab = state.tab;
      } else if (window.state && typeof window.state.tab === 'string') {
        currentTab = window.state.tab;
      }

      if (currentTab === 'board') {
        if (typeof switchTab === 'function') {
          switchTab('overview');
        } else if (typeof window.switchTab === 'function') {
          window.switchTab('overview');
        }
      }
    } catch (_) {}
  }

  function scanAndDefendContainers() {
    if (!capturedNames.length) return;

    var containers = [
      document.getElementById('sec-overview'),
      document.getElementById('sec-board')
    ];

    for (var c = 0; c < containers.length; c++) {
      var container = containers[c];
      if (!container) continue;

      var matched = false;
      var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
      var node = walker.nextNode();

      while (node) {
        var val = (node.nodeValue || '').trim().toLowerCase();
        if (val) {
          for (var i = 0; i < capturedNames.length; i++) {
            var name = capturedNames[i];
            if (name && val.indexOf(name) !== -1) {
              matched = true;
              break;
            }
          }
        }
        if (matched) break;
        node = walker.nextNode();
      }

      if (matched) {
        clearEl(container);
      }
    }
  }

  function ensureObserver() {
    if (observer || typeof MutationObserver === 'undefined') return;

    observer = new MutationObserver(function () {
      if (!isReviewAccount()) return;
      applySandbox(false);
    });

    var targets = [
      document.getElementById('ov-class-card'),
      document.getElementById('sec-board')
    ];

    for (var i = 0; i < targets.length; i++) {
      if (targets[i]) {
        observer.observe(targets[i], {
          childList: true,
          subtree: true,
          characterData: true
        });
      }
    }
  }

  function hookFunctions() {
    try {
      if (typeof switchTab === 'function' && !switchTab.__aeSandboxWrapped) {
        var origSwitchTab = switchTab;
        var wrappedSwitchTab = function (tab) {
          if (isReviewAccount() && tab === 'board') {
            hideAndEmptyTargets();
            return origSwitchTab.call(this, 'overview');
          }
          var res = origSwitchTab.apply(this, arguments);
          if (isReviewAccount()) {
            applySandbox(false);
          }
          return res;
        };
        wrappedSwitchTab.__aeSandboxWrapped = true;
        switchTab = wrappedSwitchTab;
        window.switchTab = wrappedSwitchTab;
      }
    } catch (_) {}

    try {
      if (typeof unlockApp === 'function' && !unlockApp.__aeSandboxWrapped) {
        var origUnlockApp = unlockApp;
        var wrappedUnlockApp = function () {
          var res = origUnlockApp.apply(this, arguments);
          if (isReviewAccount()) {
            applySandbox(false);
          }
          return res;
        };
        wrappedUnlockApp.__aeSandboxWrapped = true;
        unlockApp = wrappedUnlockApp;
        window.unlockApp = wrappedUnlockApp;
      }
    } catch (_) {}
  }

  function applySandbox(shouldHook) {
    try {
      if (!isReviewAccount()) return;

      harvestLeaderboardNames();
      neutralizeGlobals();
      hideAndEmptyTargets();
      redirectIfBoardActive();
      scanAndDefendContainers();
      ensureObserver();

      if (shouldHook) {
        hookFunctions();
      }

      appliedOnce = true;
    } catch (_) {}
  }

  function startCodePoll() {
    if (pollTimer !== null) return;
    pollDeadline = Date.now() + 20000;

    pollTimer = window.setInterval(function () {
      try {
        if (isReviewAccount()) {
          applySandbox(true);
          window.clearInterval(pollTimer);
          pollTimer = null;
          return;
        }
        if (Date.now() >= pollDeadline) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      } catch (_) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      }
    }, 250);
  }

  try {
    applySandbox(true);
    startCodePoll();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        if (!appliedOnce || isReviewAccount()) {
          applySandbox(true);
        }
      }, { once: true });
    }
  } catch (_) {}
})();
