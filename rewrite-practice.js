/**
 * rewrite-practice.js
 * Self-contained interactive answer box & checker for the Rewrite tab.
 *
 * Usage: add ONE line before </body> in index.html:
 *   <script src="rewrite-practice.js"></script>
 *
 * Does not modify DATA, API calls, login, leaderboard, scoring, theme.js,
 * or any other tab. Everything stays local on the device.
 */
(function () {
  'use strict';

  var ATTACHED_ATTR = 'data-rp-attached';
  var observer = null;
  var wrapped = false;

  // Per-item in-memory state keyed by item.id:
  // { draft: string, lastChecked: { ok: boolean, value: string } | null }
  var itemStateById = Object.create(null);

  // Contraction <-> full form pairs (both directions accepted)
  var CONTRACTION_PAIRS = [
    ["i'm", 'i am'],
    ["you're", 'you are'],
    ["he's", 'he is'],
    ["she's", 'she is'],
    ["it's", 'it is'],
    ["we're", 'we are'],
    ["they're", 'they are'],
    ["i've", 'i have'],
    ["you've", 'you have'],
    ["we've", 'we have'],
    ["they've", 'they have'],
    ["i'd", 'i would'],
    ["you'd", 'you would'],
    ["he'd", 'he would'],
    ["she'd", 'she would'],
    ["we'd", 'we would'],
    ["they'd", 'they would'],
    ["i'll", 'i will'],
    ["you'll", 'you will'],
    ["he'll", 'he will'],
    ["she'll", 'she will'],
    ["we'll", 'we will'],
    ["they'll", 'they will'],
    ["don't", 'do not'],
    ["doesn't", 'does not'],
    ["didn't", 'did not'],
    ["won't", 'will not'],
    ["wouldn't", 'would not'],
    ["can't", 'cannot'],
    ["cannot", 'can not'],
    ["couldn't", 'could not'],
    ["shouldn't", 'should not'],
    ["mustn't", 'must not'],
    ["needn't", 'need not'],
    ["isn't", 'is not'],
    ["aren't", 'are not'],
    ["wasn't", 'was not'],
    ["weren't", 'were not'],
    ["haven't", 'have not'],
    ["hasn't", 'has not'],
    ["hadn't", 'had not'],
    ["let's", 'let us'],
    ["there's", 'there is'],
    ["that's", 'that is'],
    ["who's", 'who is'],
    ["what's", 'what is']
  ];

  // Alternative acceptable full sentences or key phrasing for specific items
  // when normalising alone isn't enough (keyed by item id).
  var EXTRA_VARIANTS_BY_ID = {
    2: ["he didn't need to buy any sugar", "he did not need to buy any sugar"],
    3: ["the engine was fixed yesterday", "the engine was fixed by the mechanic yesterday"],
    11: [
      "she bought many cartons of juice yesterday",
      "she bought many glasses of juice yesterday",
      "she bought many cans of juice yesterday",
      "she bought many litres of juice yesterday",
      "she bought many liters of juice yesterday",
      "she bought many cups of juice yesterday"
    ]
  };

  function getItemState(itemId) {
    var key = String(itemId);
    if (!itemStateById[key]) {
      itemStateById[key] = { draft: '', lastChecked: null };
    }
    return itemStateById[key];
  }

  function unifyQuotes(str) {
    return String(str || '')
      .replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"');
  }

  function normalizeText(str) {
    return unifyQuotes(str)
      .toLowerCase()
      // Remove punctuation except apostrophes (so contractions match cleanly)
      .replace(/[.,!?;:"()[\]{}\u2026\u2013\u2014\-/\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripApostrophes(str) {
    return str.replace(/'/g, '');
  }

  function expandContractions(normStr) {
    var s = normStr;
    for (var i = 0; i < CONTRACTION_PAIRS.length; i++) {
      var shortForm = CONTRACTION_PAIRS[i][0];
      var fullForm = CONTRACTION_PAIRS[i][1];
      var re = new RegExp('\\b' + shortForm.replace(/'/g, "'") + '\\b', 'g');
      s = s.replace(re, fullForm);
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function contractFullForms(normStr) {
    var s = normStr;
    for (var i = 0; i < CONTRACTION_PAIRS.length; i++) {
      var shortForm = CONTRACTION_PAIRS[i][0];
      var fullForm = CONTRACTION_PAIRS[i][1];
      var re = new RegExp('\\b' + fullForm + '\\b', 'g');
      s = s.replace(re, shortForm);
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  /**
   * Build the set of normalised acceptable strings for a model answer:
   * - handles optional parenthetical parts like "(by the mechanic)"
   * - handles trailing "by <agent>" being optional
   * - handles contractions <-> full forms
   */
  function buildAcceptableSet(modelAnswer, itemId) {
    var seeds = [String(modelAnswer || '')];

    // If model answer contains optional (...) e.g. "The engine was fixed (by the mechanic) yesterday."
    if (/\([^)]+\)/.test(modelAnswer)) {
      seeds.push(modelAnswer.replace(/\([^)]*\)/g, ' '));
      seeds.push(modelAnswer.replace(/[()]/g, ''));
    }

    // Add item-specific wording variants if defined
    if (itemId != null && EXTRA_VARIANTS_BY_ID[itemId]) {
      var extras = EXTRA_VARIANTS_BY_ID[itemId];
      for (var e = 0; e < extras.length; e++) seeds.push(extras[e]);
    }

    var acceptable = new Set();

    function addVariants(raw) {
      var base = normalizeText(raw);
      if (!base) return;

      var forms = [base, expandContractions(base), contractFullForms(base)];
      for (var i = 0; i < forms.length; i++) {
        var f = forms[i];
        acceptable.add(f);
        acceptable.add(stripApostrophes(f));

        // Optional trailing "by <agent>" (1-3 words) e.g. "by the mechanic", "by Youssef"
        var withoutTrailingAgent = f.replace(/\s+by\s+(?:the\s+|a\s+|an\s+|his\s+|her\s+|my\s+|our\s+|their\s+|your\s+)?[a-z]+(?:\s+[a-z]+)?$/, '').trim();
        if (withoutTrailingAgent && withoutTrailingAgent !== f) {
          acceptable.add(withoutTrailingAgent);
          acceptable.add(stripApostrophes(withoutTrailingAgent));
        }
      }
    }

    for (var s = 0; s < seeds.length; s++) {
      addVariants(seeds[s]);
    }

    return acceptable;
  }

  function isCorrectAnswer(userInput, modelAnswer, itemId) {
    var userNorm = normalizeText(userInput);
    if (!userNorm) return false;

    var acceptable = buildAcceptableSet(modelAnswer, itemId);
    var userCandidates = [
      userNorm,
      stripApostrophes(userNorm),
      expandContractions(userNorm),
      stripApostrophes(expandContractions(userNorm)),
      contractFullForms(userNorm),
      stripApostrophes(contractFullForms(userNorm))
    ];

    // Also allow if the student added a trailing "by <agent>" phrase
    var withoutAgent = userNorm.replace(/\s+by\s+(?:the\s+|a\s+|an\s+|his\s+|her\s+|my\s+|our\s+|their\s+|your\s+)?[a-z]+(?:\s+[a-z]+)?$/, '').trim();
    if (withoutAgent && withoutAgent !== userNorm) {
      userCandidates.push(withoutAgent, expandContractions(withoutAgent), contractFullForms(withoutAgent));
    }

    for (var i = 0; i < userCandidates.length; i++) {
      if (acceptable.has(userCandidates[i])) return true;
    }
    return false;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Match a rendered card in #rewrite-list back to its DATA.rewrite item.
   */
  function findRewriteItemForCard(card, rewriteData) {
    if (!Array.isArray(rewriteData)) return null;
    var text = (card.textContent || '').replace(/\s+/g, ' ').trim();

    // First pass: exact sentence substring match (longest first to avoid partial collisions)
    var best = null;
    var bestLen = 0;
    for (var i = 0; i < rewriteData.length; i++) {
      var item = rewriteData[i];
      if (!item || !item.sentence) continue;
      var s = item.sentence.replace(/\s+/g, ' ').trim();
      if (text.indexOf(s) !== -1 && s.length > bestLen) {
        best = item;
        bestLen = s.length;
      }
    }
    return best;
  }

  function renderFeedback(container, isRight, userRaw, item) {
    var enNote = item.en || '';
    var arRule = item.ar || '';
    var modelAns = item.answer || '';

    if (isRight) {
      container.className = 'mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 space-y-1.5 text-left';
      container.innerHTML =
        '<div class="flex items-center gap-1.5 text-xs font-bold text-emerald-800">' +
          '<span aria-hidden="true">&#10003;</span>' +
          '<span>Correct!</span>' +
        '</div>' +
        '<div class="text-sm sm:text-base font-bold text-emerald-950 leading-snug">' + escapeHtml(modelAns) + '</div>' +
        (enNote ? '<div class="text-xs sm:text-sm text-emerald-900 leading-snug">' + escapeHtml(enNote) + '</div>' : '') +
        (arRule ? '<div class="ar text-[11px] text-emerald-800/80 pt-0.5">' + escapeHtml(arRule) + '</div>' : '');
    } else {
      container.className = 'mt-3 rounded-lg border border-red-300 bg-red-50 p-3 space-y-1.5 text-left';
      container.innerHTML =
        '<div class="flex items-center gap-1.5 text-xs font-bold text-red-800">' +
          '<span aria-hidden="true">&#10007;</span>' +
          '<span>Not quite — compare your sentence with the model answer:</span>' +
        '</div>' +
        '<div class="text-xs text-red-900/80">' +
          '<span class="font-semibold">Your answer:</span> ' +
          '<span class="line-through decoration-red-400">' + escapeHtml(userRaw) + '</span>' +
        '</div>' +
        '<div class="text-sm sm:text-base font-bold text-slate-900 leading-snug pt-0.5">' +
          escapeHtml(modelAns) +
        '</div>' +
        (enNote ? '<div class="text-xs sm:text-sm text-slate-800 leading-snug pt-0.5">' + escapeHtml(enNote) + '</div>' : '') +
        (arRule ? '<div class="ar text-[11px] text-slate-600 pt-0.5">' + escapeHtml(arRule) + '</div>' : '');
    }
  }

  function enhanceCard(card, item) {
    if (!card || !item || card.hasAttribute(ATTACHED_ATTR)) return;
    card.setAttribute(ATTACHED_ATTR, '1');

    var state = getItemState(item.id);

    var wrap = document.createElement('div');
    wrap.className = 'rp-box mt-3 pt-3 border-t border-slate-100';

    // Responsive row: cue pill + full-width input + answer button
    // Stacks comfortably on narrow phone screens, inline on sm+
    var row = document.createElement('div');
    row.className = 'flex flex-col sm:flex-row sm:items-center gap-2';

    var cueBadge = document.createElement('span');
    cueBadge.className = 'self-start sm:self-center shrink-0 inline-flex items-center px-2 py-1 rounded-md bg-brand-50 border border-brand-100 text-brand-700 font-semibold text-xs';
    cueBadge.textContent = 'Cue: ' + (item.cue || '');

    var input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = true;
    input.setAttribute('dir', 'ltr');
    input.setAttribute('aria-label', 'Type your rewritten sentence');
    input.placeholder = 'Type your rewrite here...';
    input.className = 'w-full flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 transition';
    input.value = state.draft;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Answer';
    btn.className = 'w-full sm:w-auto shrink-0 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-xs sm:text-sm font-semibold transition cursor-pointer';

    var feedback = document.createElement('div');
    feedback.className = 'hidden';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');

    function applyCheckedState(ok, val) {
      input.classList.remove('border-amber-400', 'border-emerald-500', 'border-red-500', 'border-slate-300');
      input.classList.add(ok ? 'border-emerald-500' : 'border-red-500');
      renderFeedback(feedback, ok, val, item);
    }

    // Restore last checked state on re-render if present
    if (state.lastChecked) {
      applyCheckedState(state.lastChecked.ok, state.lastChecked.value);
    }

    input.addEventListener('input', function () {
      state.draft = input.value;
    });

    function runCheck() {
      var val = input.value.trim();
      state.draft = input.value;
      if (!val) {
        input.focus();
        input.classList.remove('border-emerald-500', 'border-red-500');
        input.classList.add('border-amber-400');
        feedback.className = 'mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800';
        feedback.textContent = 'Type your rewritten sentence first, then press Answer.';
        return;
      }

      var ok = isCorrectAnswer(val, item.answer, item.id);
      state.lastChecked = { ok: ok, value: val };
      applyCheckedState(ok, val);
    }

    btn.addEventListener('click', runCheck);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        runCheck();
      }
    });

    row.appendChild(cueBadge);
    row.appendChild(input);
    row.appendChild(btn);
    wrap.appendChild(row);
    wrap.appendChild(feedback);

    card.appendChild(wrap);
  }

  function attachAll() {
    var list = document.getElementById('rewrite-list');
    if (!list) return;
    if (typeof DATA === 'undefined' || !DATA || !Array.isArray(DATA.rewrite)) return;

    var cards = list.children;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (!card || card.hasAttribute(ATTACHED_ATTR)) continue;
      var item = findRewriteItemForCard(card, DATA.rewrite);
      if (item) {
        enhanceCard(card, item);
      }
    }
  }

  function wrapRenderRewrite() {
    if (wrapped) return;
    if (typeof window.renderRewrite === 'function') {
      var orig = window.renderRewrite;
      window.renderRewrite = function () {
        var res = orig.apply(this, arguments);
        attachAll();
        return res;
      };
      wrapped = true;
    }
  }

  function startObserver() {
    var list = document.getElementById('rewrite-list');
    if (!list || typeof MutationObserver === 'undefined' || observer) return;
    observer = new MutationObserver(function () {
      attachAll();
    });
    observer.observe(list, { childList: true });
  }

  function init() {
    wrapRenderRewrite();
    startObserver();
    attachAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

