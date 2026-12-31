(function () {
  'use strict';

  var VIDEO_BASE = 'v/';
  var FILE_MAP = {
    'present_perfect': '423d08937103.mp4',
    'future_forms': '0500e770ee04.mp4',
    'quantifiers': '61206a11649c.mp4',
    'general_patterns': '117189b223ca.mp4',
    'past_cont': '93e69884d64c.mp4',
    'past_perfect': 'eed9de82d242.mp4',
    'modals_deduction': '6f691cf55925.mp4',
    'question_tags': '8b3a166cbcd5.mp4',
    'used_to': '9155881cadcf.mp4',
    'passive': '286503ec25ab.mp4',
    'reported_q': '11f9e3f5a017.mp4',
    'wish': 'de1da90bca60.mp4',
    'negation': '4108212d4126.mp4',
    'conditionals': '2fc0b72e6442.mp4',
    'past_perfect_cont': '5c7f0cfd3b86.mp4',
    'gerunds': '54471d6b6a53.mp4'
  };

  var blobCache = {};
  var activeUrls = [];
  var activeEls = [];
  var clearTimers = [];
  var mounted = false;

  function setStatus(statusEl, msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
  }

  function scheduleClear(statusEl, ms) {
    var i;
    var existing = -1;
    if (!statusEl) return;
    for (i = 0; i < clearTimers.length; i++) {
      if (clearTimers[i].el === statusEl) {
        clearTimeout(clearTimers[i].timer);
        existing = i;
        break;
      }
    }
    var timer = setTimeout(function () {
      if (statusEl) statusEl.textContent = '';
    }, ms);
    if (existing >= 0) {
      clearTimers[existing].timer = timer;
    } else {
      clearTimers.push({ el: statusEl, timer: timer });
    }
  }

  function revokePreviousUrl(videoEl) {
    var i;
    var url = null;
    if (!videoEl) return;
    for (i = 0; i < activeEls.length; i++) {
      if (activeEls[i] === videoEl) {
        url = activeUrls[i];
        activeEls.splice(i, 1);
        activeUrls.splice(i, 1);
        break;
      }
    }
    if (url && window.URL && typeof window.URL.revokeObjectURL === 'function') {
      try {
        window.URL.revokeObjectURL(url);
      } catch (e) {}
    }
  }

  function trackObjectUrl(videoEl, url) {
    revokePreviousUrl(videoEl);
    activeEls.push(videoEl);
    activeUrls.push(url);
  }

  function fallbackPlainUrl(key, url, videoEl, statusEl) {
    revokePreviousUrl(videoEl);
    videoEl.src = url;
    if (!videoEl.poster) {
      videoEl.setAttribute('poster', 'posters/' + key + '_720p.jpg');
    }
    lock(videoEl);
    setStatus(statusEl, 'Video loaded');
    scheduleClear(statusEl, 2000);
    if (typeof videoEl.play === 'function') {
      try {
        videoEl.play();
      } catch (e) {}
    }
  }

  function applyBlob(key, blob, videoEl, statusEl) {
    var objectUrl;
    if (!window.URL || typeof window.URL.createObjectURL !== 'function') {
      fallbackPlainUrl(key, VIDEO_BASE + FILE_MAP[key], videoEl, statusEl);
      return;
    }
    objectUrl = window.URL.createObjectURL(blob);
    trackObjectUrl(videoEl, objectUrl);
    videoEl.src = objectUrl;
    if (!videoEl.poster) {
      videoEl.setAttribute('poster', 'posters/' + key + '_720p.jpg');
    }
    lock(videoEl);
    setStatus(statusEl, 'Video loaded');
    scheduleClear(statusEl, 2000);
    if (typeof videoEl.play === 'function') {
      try {
        videoEl.play();
      } catch (e) {}
    }
  }

  function pruneCache(keepKey) {
    var keys = [];
    var k;
    for (k in blobCache) {
      if (Object.prototype.hasOwnProperty.call(blobCache, k) && k !== keepKey) keys.push(k);
    }
    while (keys.length > 1) {
      delete blobCache[keys.shift()];
    }
  }

  function play(key, videoEl, statusEl) {
    var fileName;
    var url;
    var xhr;

    if (!videoEl) return;
    fileName = FILE_MAP[key];
    if (!fileName) {
      setStatus(statusEl, 'Video not available yet.');
      return;
    }

    url = VIDEO_BASE + fileName;

    if (blobCache[key]) {
      applyBlob(key, blobCache[key], videoEl, statusEl);
      return;
    }

    if (typeof window.XMLHttpRequest === 'undefined') {
      fallbackPlainUrl(key, url, videoEl, statusEl);
      return;
    }

    xhr = new window.XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'blob';

    setStatus(statusEl, 'Loading...');

    xhr.onprogress = function (ev) {
      var percent;
      if (ev && ev.lengthComputable && ev.total > 0) {
        percent = Math.round((ev.loaded / ev.total) * 100);
        if (percent < 0) percent = 0;
        if (percent > 100) percent = 100;
        setStatus(statusEl, 'Loading ' + percent + '%');
      } else {
        setStatus(statusEl, 'Loading...');
      }
    };

    xhr.onload = function () {
      if ((xhr.status === 200 || xhr.status === 0) && xhr.response) {
        blobCache[key] = xhr.response;
        pruneCache(key);
        applyBlob(key, xhr.response, videoEl, statusEl);
      } else {
        fallbackPlainUrl(key, url, videoEl, statusEl);
      }
    };

    xhr.onerror = function () {
      fallbackPlainUrl(key, url, videoEl, statusEl);
    };

    xhr.onabort = function () {
      fallbackPlainUrl(key, url, videoEl, statusEl);
    };

    try {
      xhr.send();
    } catch (e) {
      fallbackPlainUrl(key, url, videoEl, statusEl);
    }
  }

  function lock(videoEl) {
    if (!videoEl) return;
    videoEl.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback');
    videoEl.disablePictureInPicture = true;
    videoEl.disableRemotePlayback = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('controls', '');
    videoEl.oncontextmenu = function () {
      return false;
    };
  }

  function isEditableTarget(target) {
    var el = target;
    while (el && el.nodeType === 1) {
      var tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
      if (el.isContentEditable) return true;
      if (el.getAttribute && el.getAttribute('contenteditable') === 'true') return true;
      el = el.parentNode;
    }
    return false;
  }

  function isVideoTarget(target) {
    var el = target;
    while (el && el.nodeType === 1) {
      if (el.tagName && el.tagName.toUpperCase() === 'VIDEO') return true;
      el = el.parentNode;
    }
    return false;
  }

  function mount() {
    var head;
    var style;

    if (mounted) return;
    mounted = true;

    head = document.head || document.getElementsByTagName('head')[0];
    if (head && !document.getElementById('vg-guard-style')) {
      style = document.createElement('style');
      style.id = 'vg-guard-style';
      style.type = 'text/css';
      style.appendChild(document.createTextNode(
        'video::-webkit-media-controls-download-button, video::-webkit-media-controls-overflow-button, video::-webkit-media-controls-picture-in-picture-button { display: none !important; }\n' +
        'video { -webkit-user-select: none; user-select: none; }\n' +
        '@media print { html, body { display: none !important; } }'
      ));
      head.appendChild(style);
    }

    document.addEventListener('keydown', function (e) {
      var key;
      if (!e) return;
      if (e.ctrlKey || e.metaKey) {
        key = (e.key || '').toLowerCase();
        if (key === 'p' || key === 's' || key === 'u') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          return false;
        }
      }
    }, false);

    document.addEventListener('copy', function (e) {
      if (isEditableTarget(e && e.target)) return;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
    }, false);

    document.addEventListener('cut', function (e) {
      if (isEditableTarget(e && e.target)) return;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
    }, false);

    document.addEventListener('contextmenu', function (e) {
      if (isVideoTarget(e && e.target)) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        return false;
      }
    }, false);
  }

  window.VideoGuard = {
    play: play,
    lock: lock,
    mount: mount
  };
})();

