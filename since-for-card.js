(function () {
  'use strict';

  var CARD_ID = 'since-for-card';
  var LINK_ATTR = 'data-since-for-link';
  var RING_CLASSES = ['ring-2', 'ring-brand-500', 'ring-offset-2'];

  var TARGET_QUESTIONS = [
    'Omar has written three emails .......... this morning.',
    "I haven't visited my uncle .......... last month.",
    "It's been ages .......... I last ate Koshary.",
    'They have been living in this apartment .......... five years.',
    "It's been a long time .......... I last visited Alexandria.",
    'There .......... a lot of modern furniture on display in the showroom since Monday.'
  ];

  var CARD_HTML = [
    '<div id="since-for-card" class="bg-white rounded-lg p-4 border border-slate-200 space-y-3">',
    '  <div class="flex items-start justify-between gap-2 flex-wrap">',
    '    <div class="flex items-center gap-2">',
    '      <span class="text-xs font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-100">Grammar rule</span>',
    '      <h2 class="text-base font-bold text-slate-900">since / for</h2>',
    '    </div>',
    '    <span class="ar text-xs text-slate-500">قاعدة since و for</span>',
    '  </div>',
    '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">',
    '    <div class="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-1">',
    '      <div class="text-sm font-bold text-slate-900">for + a length of time</div>',
    '      <p class="text-xs text-slate-700 leading-relaxed">A period: how long something lasts.</p>',
    '      <p class="text-xs text-slate-600">for five years · for two hours · for a week · for a long time</p>',
    '      <p class="ar text-[11px] text-slate-600 pt-1">for + مدة زمنية (طول الفترة): for five years / for two hours.</p>',
    '    </div>',
    '    <div class="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-1">',
    '      <div class="text-sm font-bold text-slate-900">since + a starting point</div>',
    '      <p class="text-xs text-slate-700 leading-relaxed">The moment it started: when.</p>',
    '      <p class="text-xs text-slate-600">since Monday · since 2020 · since last month · since I was a child</p>',
    '      <p class="ar text-[11px] text-slate-600 pt-1">since + نقطة البداية (بداية الحدث): since Monday / since 2020.</p>',
    '    </div>',
    '  </div>',
    '  <div class="rounded-md border-l-2 border-brand-600 bg-slate-50 px-3 py-2 space-y-1">',
    '    <div class="text-xs font-semibold text-slate-900">Both go with the perfect tenses</div>',
    '    <p class="text-xs text-slate-700">I <b>haven\'t visited</b> my uncle <b>since</b> last month. &nbsp;·&nbsp; They <b>have been living</b> here <b>for</b> five years.</p>',
    '    <p class="ar text-[11px] text-slate-600">الاثنان يأتيان مع المضارع التام أو المضارع التام المستمر.</p>',
    '  </div>',
    '  <div class="rounded-md border-l-2 border-amber-500 bg-amber-50 px-3 py-2 space-y-1">',
    '    <div class="text-xs font-semibold text-amber-900">since last week ≠ for the last week</div>',
    '    <p class="text-xs text-slate-800"><b>since last week</b> = from last week until now (a starting point). <b>for the last week</b> = a period of seven days up to now.</p>',
    '    <p class="text-xs text-slate-700">Both are correct. The meaning is different.</p>',
    '    <p class="ar text-[11px] text-slate-700">(since last week) من الأسبوع اللي فات لحد دلوقتي — نقطة بداية. (for the last week) مدة أسبوع كامل لحد دلوقتي. الاتنين صح بس المعنى مختلف.</p>',
    '  </div>',
    '  <div class="rounded-md border-l-2 border-emerald-600 bg-emerald-50 px-3 py-2 space-y-1">',
    '    <div class="text-xs font-semibold text-emerald-900">It\'s been … since + past simple</div>',
    '    <p class="text-xs text-slate-800">It\'s been ages <b>since</b> I <b>last ate</b> Koshary. &nbsp;·&nbsp; It\'s 2 years <b>since</b> she <b>last met</b> her grandparents.</p>',
    '    <p class="ar text-[11px] text-slate-700">بعد (It\'s been … since) يأتي فعل في الماضي البسيط.</p>',
    '  </div>',
    '  <div class="rounded-md border border-red-200 bg-red-50 px-3 py-2 space-y-1">',
    '    <div class="text-xs font-semibold text-red-800">Two mistakes to avoid</div>',
    '    <p class="text-xs text-slate-800"><s>since five years</s> &nbsp;→&nbsp; for five years &nbsp;&nbsp;|&nbsp;&nbsp; <s>for last month</s> &nbsp;→&nbsp; since last month</p>',
    '    <p class="ar text-[11px] text-slate-700">ممنوع since + مدة، وممنوع for + نقطة بداية.</p>',
    '  </div>',
    '  <div class="rounded-md border border-slate-200 bg-white p-2.5 space-y-2">',
    '    <div class="flex items-center justify-between gap-2 flex-wrap">',
    '      <div class="text-xs font-semibold text-slate-700">فيديو الشرح — since / for</div>',
    '      <button type="button" class="text-xs px-3 py-1.5 rounded-md bg-brand-600 text-white font-semibold" onclick="VideoGuard.play(\'since_for\', document.getElementById(\'sfc-video\'), document.getElementById(\'sfc-status\'))">Watch</button>',
    '    </div>',
    '    <div class="relative w-full rounded-lg overflow-hidden bg-black" style="aspect-ratio:16/9;">',
    '      <video id="sfc-video" class="absolute inset-0 w-full h-full bg-black" controls playsinline preload="none" controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback poster=""></video>',
    '    </div>',
    '    <div id="sfc-status" class="text-xs font-medium text-slate-500 min-h-[1rem]"></div>',
    '  </div>',
  '  <div class="space-y-1.5 pt-1 border-t border-slate-100">',
    '    <div class="text-xs font-semibold text-slate-500 uppercase tracking-wide">From your own questions</div>',
    '    <ul class="text-xs text-slate-700 space-y-1">',
    '      <li><b>Q-GRA-021</b> — I haven\'t visited my uncle .......... last month. → <b>since</b></li>',
    '      <li><b>Q-GRA-033</b> — They have been living in this apartment .......... five years. → <b>for</b></li>',
    '      <li><b>Q-GRA-026</b> — It\'s been ages .......... I last ate Koshary. → <b>since</b></li>',
    '      <li><b>Q-GRA-004</b> — Omar has written three emails .......... this morning. → <b>since</b></li>',
    '      <li><b>Q-GRA-042</b> — It\'s been a long time .......... I last visited Alexandria. → <b>since</b></li>',
    '      <li><b>Exam rewrite</b> — She hasn\'t met her grandparents for 2 years. → It\'s 2 years <b>since</b> she last met them.</li>',
    '    </ul>',
    '  </div>',
    '</div>'
  ].join('\n');

  var highlightTimer = null;

  function normalizeText(str) {
    return String(str || '').replace(/\s+/g, ' ').trim();
  }

  function scrollToRuleCard() {
    try {
      var card = document.getElementById(CARD_ID);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      card.classList.remove.apply(card.classList, RING_CLASSES);
      card.classList.add.apply(card.classList, RING_CLASSES);
      if (highlightTimer) {
        clearTimeout(highlightTimer);
      }
      highlightTimer = setTimeout(function () {
        try {
          card.classList.remove.apply(card.classList, RING_CLASSES);
        } catch (e) {}
      }, 1200);
    } catch (e) {}
  }

  function ensureRuleCard(listEl) {
    var existing = document.getElementById(CARD_ID);
    if (!existing) {
      var temp = document.createElement('div');
      temp.innerHTML = CARD_HTML.trim();
      existing = temp.firstElementChild;
      if (!existing) return null;
      existing.setAttribute('data-since-for-card', '1');
      listEl.insertBefore(existing, listEl.firstChild);
    } else if (listEl.firstChild !== existing) {
      listEl.insertBefore(existing, listEl.firstChild);
    }
    return existing;
  }

  function createRuleLink() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mt-1 text-[11px] font-semibold text-brand-600 hover:underline';
    btn.setAttribute(LINK_ATTR, '1');
    btn.textContent = 'قاعدة since / for';
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      scrollToRuleCard();
    });
    return btn;
  }

  function matchesTargetQuestion(cardText) {
    for (var i = 0; i < TARGET_QUESTIONS.length; i++) {
      if (cardText.indexOf(TARGET_QUESTIONS[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function findExplanationDiv(card) {
    var candidates = card.querySelectorAll('div.ar');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.closest && el.closest('#' + CARD_ID)) continue;
      if (el.getAttribute(LINK_ATTR) === '1') continue;
      var parent = el.parentElement;
      if (!parent || parent === card) continue;
      if (normalizeText(el.textContent).length > 0) {
        return el;
      }
    }
    return null;
  }

  function ensureExplanationLinks(listEl) {
    var cards = listEl.querySelectorAll('div.bg-white');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.id === CARD_ID) continue;
      var cardText = normalizeText(card.textContent);
      if (!matchesTargetQuestion(cardText)) continue;

      var explDiv = findExplanationDiv(card);
      if (!explDiv) continue;

      var alreadyHasLink = explDiv.querySelector('[' + LINK_ATTR + '="1"]');
      if (alreadyHasLink) continue;

      explDiv.appendChild(createRuleLink());
    }
  }

  var observer = null;
  var isApplying = false;

  function applyAll() {
    if (isApplying) return;
    isApplying = true;
    try {
      var listEl = document.getElementById('grammar-list');
      if (!listEl) return;

      ensureRuleCard(listEl);
      ensureExplanationLinks(listEl);
      attachObserver(listEl);
    } catch (e) {
    } finally {
      isApplying = false;
    }
  }

  function attachObserver(listEl) {
    if (!window.MutationObserver || !listEl) return;
    if (observer) {
      if (observer._target === listEl) return;
      observer.disconnect();
    }
    observer = new MutationObserver(function () {
      applyAll();
    });
    observer._target = listEl;
    observer.observe(listEl, { childList: true, subtree: true });
  }

  function wrapSwitchTab() {
    if (typeof window.switchTab !== 'function') return;
    if (window.switchTab._sinceForWrapped) return;
    var originalSwitchTab = window.switchTab;
    var wrappedSwitchTab = function () {
      var result = originalSwitchTab.apply(this, arguments);
      try {
        applyAll();
      } catch (e) {}
      return result;
    };
    wrappedSwitchTab._sinceForWrapped = true;
    window.switchTab = wrappedSwitchTab;
  }

  function init() {
    try {
      wrapSwitchTab();
      applyAll();
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
