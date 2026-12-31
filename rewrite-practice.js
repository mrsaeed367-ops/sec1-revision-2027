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

  // Number words <-> digits (equal in both directions)
  var NUMBER_PAIRS = [
    ['zero', '0'],
    ['one', '1'],
    ['two', '2'],
    ['three', '3'],
    ['four', '4'],
    ['five', '5'],
    ['six', '6'],
    ['seven', '7'],
    ['eight', '8'],
    ['nine', '9'],
    ['ten', '10'],
    ['eleven', '11'],
    ['twelve', '12'],
    ['thirteen', '13'],
    ['fourteen', '14'],
    ['fifteen', '15'],
    ['sixteen', '16'],
    ['seventeen', '17'],
    ['eighteen', '18'],
    ['nineteen', '19'],
    ['twenty', '20'],
    ['thirty', '30'],
    ['forty', '40'],
    ['fifty', '50'],
    ['sixty', '60'],
    ['seventy', '70'],
    ['eighty', '80'],
    ['ninety', '90'],
    ['hundred', '100']
  ];

  // Per-item accepted full sentences (in addition to stored model answer)
  var VARIANTS_BY_ID = {
    1: [
      'Marwa is meeting her lawyer next Monday.',
      'Next Monday, Marwa is meeting her lawyer.',
      'Marwa is meeting her lawyer on Monday.'
    ],
    2: [
      "He needn't have bought any sugar.",
      "He needn't have bought sugar.",
      'He need not have bought any sugar.',
      'He need not have bought sugar.'
    ],
    3: [
      'The engine was fixed by the mechanic yesterday.',
      'The engine was fixed yesterday by the mechanic.',
      'The engine was fixed yesterday.',
      'Yesterday, the engine was fixed by the mechanic.'
    ],
    4: [
      'Several reports have been written by Youssef.',
      'Several reports have been written.'
    ],
    5: [
      'He used to read the newspaper after breakfast.',
      'After breakfast, he used to read the newspaper.'
    ],
    6: [
      'While Mona was painting a picture, I saw her.',
      'I saw her while Mona was painting a picture.',
      'I saw Mona while she was painting a picture.'
    ],
    7: [
      'She sometimes travels abroad.',
      'Sometimes she travels abroad.'
    ],
    8: [
      "Tarek didn't leave the office early yesterday, did he?",
      'Tarek did not leave the office early yesterday, did he?'
    ],
    9: [
      "It's a month since he last visited his grandparents.",
      'It is a month since he last visited his grandparents.',
      "It's one month since he last visited his grandparents.",
      'It has been a month since he last visited his grandparents.',
      "It's been a month since he last visited his grandparents."
    ],
    10: [
      'Omar has been playing tennis for three years.',
      'Omar has been playing tennis for 3 years.'
    ],
    11: [
      'She bought many bottles of juice yesterday.',
      'She bought many glasses of juice yesterday.',
      'She bought many cartons of juice yesterday.',
      'She bought many cans of juice yesterday.',
      'She bought many cups of juice yesterday.',
      'She bought many boxes of juice yesterday.'
    ],
    12: [
      'Rania has been cleaning the house for two hours.',
      'Rania has been cleaning the house for 2 hours.',
      'Rania has been cleaning the house for the last two hours.'
    ],
    13: [
      'Karim sent a nice postcard to me.'
    ],
    14: [
      "My uncle doesn't have three bikes.",
      'My uncle does not have three bikes.',
      "My uncle hasn't got three bikes.",
      'My uncle has not got three bikes.'
    ],
    15: [
      'Dina must be at the bank.',
      'She must be at the bank.'
    ],
    16: [
      'We have been studying for three hours.',
      'We have been studying for 3 hours.',
      'We have been studying since 4 p.m.'
    ],
    17: [
      'Perhaps she will attend the meeting tomorrow.',
      "Perhaps she'll attend the meeting tomorrow.",
      'Tomorrow perhaps she will attend the meeting.'
    ],
    18: [
      'He used to collect old stamps.'
    ],
    19: [
      'Before she made tea, she had washed the dishes.',
      'She had washed the dishes before she made tea.'
    ],
    20: [
      "He won't send the email until he leaves the office.",
      'He will not send the email until he leaves the office.'
    ],
    21: [
      'Adel usually jogs in the park every evening.',
      'Adel usually jogs in the park in the evening.'
    ],
    22: [
      'How many glasses of milk do you want?',
      'How many bottles of milk do you want?',
      'How many cups of milk do you want?',
      'How many cartons of milk do you want?',
      'How many litres of milk do you want?',
      'How many jugs of milk do you want?',
      'How many mugs of milk do you want?',
      'How many boxes of milk do you want?'
    ],
    23: [
      'When the show started, the guests were arriving.',
      'The guests were arriving when the show started.'
    ],
    24: [
      "I haven't seen him for more than a year.",
      'I have not seen him for more than a year.',
      "I haven't seen him for over a year."
    ],
    25: [
      'Our team was capable of winning three trophies last season.',
      'Our team were capable of winning three trophies last season.'
    ],
    26: [
      'He denied breaking the window.',
      'He denied having broken the window.',
      'He denied that he had broken the window.'
    ],
    27: [
      'While her mother was cooking, she walked into the kitchen.',
      'She walked into the kitchen while her mother was cooking.'
    ],
    28: [
      'He asked his teacher for advice.',
      'He asked his teacher for some advice.'
    ],
    29: [
      'He has been to Luxor.',
      "He's been to Luxor."
    ],
    30: [
      "My sister couldn't swim until she was 12.",
      'My sister could not swim until she was twelve.',
      "My sister couldn't swim till she was 12."
    ],
    31: [
      "They were going to take diving lessons, but they didn't.",
      'They were going to take diving lessons but they did not.'
    ],
    32: [
      'Before he called a taxi, he had packed his bag.',
      'He had packed his bag before he called a taxi.'
    ],
    33: [
      'She was eating during the movie.',
      'During the movie, she was eating.',
      'She was eating during the film.'
    ],
    34: [
      'If I drink warm tea, I sleep better.',
      'I sleep better if I drink warm tea.'
    ],
    35: [
      'She needed some bread.'
    ],
    36: [
      "Sara didn't go out until she had finished her assignment.",
      'Sara did not go out until she had finished her assignment.'
    ]
  };

  // Structural rules for container-swap items (checked after rejection guards)
  var STRUCTURAL_RULES = {
    11: function (norm) {
      if (/\bmuch\b/.test(norm)) return false;
      if (/\bmany\s+(?:juice|water|milk|sugar|tea|coffee)\b/.test(norm)) return false;
      return /^she bought many [a-z]+(?: [a-z]+)? of juice(?: yesterday)?$/.test(norm);
    },
    22: function (norm) {
      if (/\bhow much\b/.test(norm)) return false;
      if (/^how many milk do you want$/.test(norm)) return false;
      if (/\bmany\s+(?:milk|water|juice|sugar|tea|coffee)\b/.test(norm)) return false;
      return /^how many [a-z]+(?: [a-z]+)? of milk do you want$/.test(norm);
    }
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

  function normalizeUntilSynonyms(str) {
    return str.replace(/\b(?:till|til|until)\b/g, 'until').replace(/\s+/g, ' ').trim();
  }

  function numbersToWords(str) {
    var s = str;
    for (var i = 0; i < NUMBER_PAIRS.length; i++) {
      var word = NUMBER_PAIRS[i][0];
      var digit = NUMBER_PAIRS[i][1];
      s = s.replace(new RegExp('\\b' + digit + '\\b', 'g'), word);
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function numbersToDigits(str) {
    var s = str;
    for (var i = 0; i < NUMBER_PAIRS.length; i++) {
      var word = NUMBER_PAIRS[i][0];
      var digit = NUMBER_PAIRS[i][1];
      s = s.replace(new RegExp('\\b' + word + '\\b', 'g'), digit);
    }
    return s.replace(/\s+/g, ' ').trim();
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

  function buildCandidateForms(raw) {
    var base = normalizeUntilSynonyms(normalizeText(raw));
    if (!base) return [];

    var seeds = [
      base,
      expandContractions(base),
      contractFullForms(base),
      numbersToWords(base),
      numbersToDigits(base)
    ];

    var extra = [];
    for (var i = 0; i < seeds.length; i++) {
      var s = seeds[i];
      extra.push(s);
      extra.push(expandContractions(s));
      extra.push(contractFullForms(s));
      extra.push(numbersToWords(s));
      extra.push(numbersToDigits(s));
    }

    var out = [];
    var seen = new Set();
    for (var j = 0; j < extra.length; j++) {
      var val = extra[j].replace(/\s+/g, ' ').trim();
      if (!val) continue;
      if (!seen.has(val)) {
        seen.add(val);
        out.push(val);
      }
      var noApos = stripApostrophes(val);
      if (noApos && !seen.has(noApos)) {
        seen.add(noApos);
        out.push(noApos);
      }
    }
    return out;
  }

  function extractOriginalSentence(item) {
    if (!item || !item.sentence) return '';
    var s = String(item.sentence);
    var idx = s.indexOf(':');
    return idx !== -1 ? s.slice(idx + 1).trim() : s.trim();
  }

  function isRejectedWrongAnswer(userInput, item) {
    var norm = normalizeUntilSynonyms(normalizeText(userInput));
    if (!norm) return true;

    var orig = extractOriginalSentence(item);
    if (orig) {
      var origForms = buildCandidateForms(orig);
      var userForms = buildCandidateForms(userInput);
      var origSet = new Set(origForms);
      for (var i = 0; i < userForms.length; i++) {
        if (origSet.has(userForms[i])) return true;
      }
    }

    // Reject "how much" kept with a countable noun
    if (/\bhow much\s+(?:bottles?|glasses?|cartons?|cans?|cups?|boxes?|jugs?|mugs?|books?|apples?|bikes?|cars?|students?|years?|hours?|days?|months?|trophies?|stamps?|postcards?)\b/.test(norm)) {
      return true;
    }

    // Reject "many" directly with uncountable nouns
    if (/\bmany\s+(?:milk|juice|water|sugar|bread|advice|furniture|ink|equipment|tea|coffee|money|time)\b/.test(norm)) {
      return true;
    }

    // Passive requested: reject keeping the original active subject-verb lead
    if (item && item.topic === 'passive') {
      if (item.id === 3 && /^the mechanic fixed\b/.test(norm)) return true;
      if (item.id === 4 && /^youssef has written\b/.test(norm)) return true;
    }

    return false;
  }

  /**
   * Build the set of normalised acceptable strings for a model answer + VARIANTS_BY_ID:
   * - handles optional parenthetical parts like "(by the mechanic)"
   * - handles trailing "by <agent>" being optional
   * - handles contractions <-> full forms, numbers <-> words, till/til/until
   */
  function buildAcceptableSet(modelAnswer, itemId) {
    var seeds = [String(modelAnswer || '')];

    // If model answer contains optional (...) e.g. "The engine was fixed (by the mechanic) yesterday."
    if (/\([^)]+\)/.test(modelAnswer)) {
      seeds.push(modelAnswer.replace(/\([^)]*\)/g, ' '));
      seeds.push(modelAnswer.replace(/[()]/g, ''));
    }

    if (itemId != null && Array.isArray(VARIANTS_BY_ID[itemId])) {
      var extras = VARIANTS_BY_ID[itemId];
      for (var e = 0; e < extras.length; e++) seeds.push(extras[e]);
    }

    var acceptable = new Set();

    function addVariants(raw) {
      var forms = buildCandidateForms(raw);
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

  function isCorrectAnswer(userInput, item) {
    if (!item) return false;
    var userNorm = normalizeUntilSynonyms(normalizeText(userInput));
    if (!userNorm) return false;

    if (isRejectedWrongAnswer(userInput, item)) return false;

    if (item.id != null && typeof STRUCTURAL_RULES[item.id] === 'function') {
      if (STRUCTURAL_RULES[item.id](userNorm)) return true;
    }

    var acceptable = buildAcceptableSet(item.answer, item.id);
    var userCandidates = buildCandidateForms(userInput);

    // Also allow if the student added a trailing "by <agent>" phrase
    var withoutAgent = userNorm.replace(/\s+by\s+(?:the\s+|a\s+|an\s+|his\s+|her\s+|my\s+|our\s+|their\s+|your\s+)?[a-z]+(?:\s+[a-z]+)?$/, '').trim();
    if (withoutAgent && withoutAgent !== userNorm) {
      var agentForms = buildCandidateForms(withoutAgent);
      for (var a = 0; a < agentForms.length; a++) userCandidates.push(agentForms[a]);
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

      var ok = isCorrectAnswer(val, item);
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
