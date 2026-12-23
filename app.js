/*
 * pickle-th-wallet — UI layer
 * Offline-first Thai Baht cash wallet PWA. No frameworks, no external resources.
 */
(function () {
  'use strict';

  var Core = window.WalletCore;
  if (!Core) {
    if (window.console) console.error('pickle-th-wallet: WalletCore missing');
    return;
  }

  // ---------------------------------------------------------------- helpers

  function $(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function fmt(n) {
    var num = Math.round(Number(n) || 0);
    return num.toLocaleString('en-US');
  }
  function fmtTHB(n) { return fmt(n) + '฿'; }
  function fmtKrw(thb, rate) {
    return '≈ ' + Math.round((Number(thb) || 0) * (Number(rate) || 0)).toLocaleString('ko-KR') + '원';
  }
  function fmtRate(r) {
    var n = Math.round((Number(r) || 0) * 100) / 100;
    return String(n);
  }

  function fmtShortDateTime(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtLongDateTime(ts) {
    var d = new Date(ts);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ') ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function toLocalDatetimeValue(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fileStamp() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }

  // ------------------------------------------------------------------ icons

  var ICON_PATHS = {
    wallet: '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H18a2 2 0 0 1 2 2v1"/><path d="M3 8.5V17a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3"/><path d="M20 10h-4.5a2.5 2.5 0 0 0 0 5H21v-5z"/><circle cx="16.2" cy="12.5" r=".6" fill="currentColor" stroke="none"/>',
    receipt: '<path d="M6 3h12v18l-2.4-1.6L13.2 21 12 19.8 10.8 21l-2.4-1.6L6 21z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    settings: '<path d="M4 7h8M17 7h3M4 12h3M12 12h8M4 17h10M19 17h1"/><circle cx="14.5" cy="7" r="2.2"/><circle cx="9.5" cy="12" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    pencil: '<path d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17z"/><path d="m13.5 6.5 3 3"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/><path d="M10 11v6M14 11v6"/>',
    camera: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.6L20 16"/><path d="M20 20v-4h-4"/>',
    download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    upload: '<path d="M12 16V5"/><path d="m7 10 5-5 5 5"/><path d="M5 20h14"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 5-5 4 4 2-2 5 4"/>',
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    share: '<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    deposit: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'
  };

  function icon(name, cls) {
    var body = ICON_PATHS[name] || '';
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  // -------------------------------------------------------------- app state

  var state = null;
  var ui = {
    tab: 'wallet',
    filter: 'all',
    rateLoading: false,
    offline: (typeof navigator !== 'undefined' && navigator.onLine === false),
    deferredInstall: null,
    swReloading: false
  };
  var modalStack = [];
  var confirmAction = null;
  var expenseDraft = null;
  var incomeDraft = null;
  var tripDraft = null;
  var lightboxState = null;
  var globalPhotoTargetId = null;
  var pendingImport = null;

  // -------------------------------------------------------- IndexedDB photos

  var PhotoDB = (function () {
    var DB_NAME = 'pickle-th-wallet-media';
    var STORE = 'photos';
    var dbPromise = null;

    function open() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise(function (resolve, reject) {
        if (!('indexedDB' in window)) { reject(new Error('IndexedDB unavailable')); return; }
        var req;
        try { req = window.indexedDB.open(DB_NAME, 1); } catch (err) { reject(err); return; }
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = function () {
          var db = req.result;
          db.onversionchange = function () { try { db.close(); } catch (e) {} dbPromise = null; };
          resolve(db);
        };
        req.onerror = function () { reject(req.error || new Error('IndexedDB open failed')); };
        req.onblocked = function () { reject(new Error('IndexedDB blocked')); };
      });
      dbPromise.catch(function () { dbPromise = null; });
      return dbPromise;
    }

    function request(mode, fn) {
      return open().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx;
          try { tx = db.transaction(STORE, mode); } catch (err) { reject(err); return; }
          var store = tx.objectStore(STORE);
          var req;
          try { req = fn(store); } catch (err) { reject(err); return; }
          tx.oncomplete = function () {
            if (req && typeof req === 'object' && 'result' in req) resolve(req.result);
            else resolve(undefined);
          };
          tx.onerror = function () { reject(tx.error || new Error('IndexedDB error')); };
          tx.onabort = function () { reject(tx.error || new Error('IndexedDB abort')); };
        });
      });
    }

    return {
      put: function (id, blob) { return request('readwrite', function (s) { return s.put(blob, id); }); },
      get: function (id) { return request('readonly', function (s) { return s.get(id); }); },
      del: function (id) { return request('readwrite', function (s) { return s.delete(id); }); },
      clear: function () { return request('readwrite', function (s) { return s.clear(); }); },
      getAll: function () {
        return open().then(function (db) {
          return new Promise(function (resolve, reject) {
            var out = {};
            var tx = db.transaction(STORE, 'readonly');
            var req = tx.objectStore(STORE).openCursor();
            req.onsuccess = function () {
              var cur = req.result;
              if (cur) { out[String(cur.key)] = cur.value; cur.continue(); }
            };
            tx.oncomplete = function () { resolve(out); };
            tx.onerror = function () { reject(tx.error || new Error('IndexedDB error')); };
          });
        });
      }
    };
  })();

  var photoUrls = new Map();
  var photoMiss = new Set();

  function invalidatePhoto(id) {
    if (photoUrls.has(id)) {
      try { URL.revokeObjectURL(photoUrls.get(id)); } catch (e) {}
      photoUrls.delete(id);
    }
    photoMiss.delete(id);
  }
  function invalidateAllPhotos() {
    photoUrls.forEach(function (url) { try { URL.revokeObjectURL(url); } catch (e) {} });
    photoUrls.clear();
    photoMiss.clear();
  }
  function getPhotoUrl(id) {
    if (photoUrls.has(id)) return Promise.resolve(photoUrls.get(id));
    if (photoMiss.has(id)) return Promise.resolve(null);
    return PhotoDB.get(id).then(function (blob) {
      if (!blob) { photoMiss.add(id); return null; }
      var url = URL.createObjectURL(blob);
      photoUrls.set(id, url);
      return url;
    }).catch(function () { photoMiss.add(id); return null; });
  }

  function compressImage(file) {
    if (!file || !/^image\//.test(file.type || '')) return Promise.reject(new Error('이미지 파일이 아니에요'));
    var MAX = 1200;
    var load = (typeof createImageBitmap === 'function')
      ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return loadImageEl(file); })
      : loadImageEl(file);
    return load.then(function (source) {
      var sw = source.width || source.naturalWidth || 0;
      var sh = source.height || source.naturalHeight || 0;
      if (!sw || !sh) throw new Error('이미지를 읽지 못했어요');
      var scale = Math.min(1, MAX / Math.max(sw, sh));
      var w = Math.max(1, Math.round(sw * scale));
      var h = Math.max(1, Math.round(sh * scale));
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      if (source && typeof source.close === 'function') { try { source.close(); } catch (e) {} }
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob); else reject(new Error('사진 변환 실패'));
        }, 'image/jpeg', 0.72);
      });
    });
  }
  function loadImageEl(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 불러오지 못했어요')); };
      img.src = url;
    });
  }
  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsDataURL(blob);
    });
  }
  function dataUrlToBlob(dataUrl) {
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(dataUrl);
    if (!m) return null;
    var mime = m[1] || 'application/octet-stream';
    var data;
    try { data = m[2] ? atob(m[3]) : decodeURIComponent(m[3]); } catch (e) { return null; }
    var arr = new Uint8Array(data.length);
    for (var i = 0; i < data.length; i++) arr[i] = data.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  // ------------------------------------------------------------ state & save

  function loadState() {
    try {
      var raw = localStorage.getItem(Core.STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var res = Core.importData({ app: 'pickle-th-wallet', version: 1, state: parsed });
        if (res.ok) return res.state;
      }
    } catch (e) { /* ignore corrupted storage */ }
    return Core.createState();
  }
  function saveState() {
    try { localStorage.setItem(Core.STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { toast('기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); }
  }
  function currentTrip() { return Core.getActiveTrip(state); }
  function replaceTrip(trip) {
    state = {
      version: state.version,
      activeTripId: state.activeTripId,
      settings: state.settings,
      trips: state.trips.map(function (t) { return t.id === trip.id ? trip : t; })
    };
    saveState();
  }

  // ------------------------------------------------------------------ toast

  function toast(msg, ms) {
    var root = $('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    var life = typeof ms === 'number' ? ms : 2600;
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
    }, life);
  }

  function showUpdateToast() {
    var root = $('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast toast-update show';
    el.innerHTML = '<span>새 버전이 준비됐어요</span><button type="button" class="toast-btn" data-action="reload-app">새로고침</button>';
    root.appendChild(el);
  }

  // ----------------------------------------------------------- modal layers

  function pushLayer(html, onClose) {
    var root = $('modal-root');
    var layer = document.createElement('div');
    layer.className = 'modal-layer';
    layer.innerHTML = html;
    layer._onClose = onClose || null;
    root.appendChild(layer);
    modalStack.push(layer);
    document.documentElement.classList.add('modal-open');
    requestAnimationFrame(function () { layer.classList.add('show'); });
    return layer;
  }
  function popLayer() {
    var layer = modalStack.pop();
    if (!layer) return;
    if (typeof layer._onClose === 'function') { try { layer._onClose(); } catch (e) {} }
    if (layer.parentNode) layer.parentNode.removeChild(layer);
    if (!modalStack.length && !lightboxState) document.documentElement.classList.remove('modal-open');
  }
  function popAllLayers() { while (modalStack.length) popLayer(); }
  function topLayer() { return modalStack[modalStack.length - 1] || null; }

  function showFormError(id, msg) {
    var el = $(id);
    if (!el) { toast(msg || '확인해 주세요.'); return; }
    el.textContent = msg || '';
    el.hidden = false;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
  }
  function hideFormError(id) {
    var el = $(id);
    if (el) { el.hidden = true; el.textContent = ''; }
  }

  function openConfirm(opts) {
    confirmAction = opts.onConfirm || null;
    var btnClass = opts.danger ? 'danger' : 'primary';
    var html = '<div class="modal-backdrop">' +
      '<div class="modal-card" role="alertdialog" aria-modal="true">' +
        '<h3 class="modal-title">' + esc(opts.title || '') + '</h3>' +
        '<p class="modal-msg">' + esc(opts.message || '').replace(/\n/g, '<br>') + '</p>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn ghost" data-action="confirm-cancel">' + esc(opts.cancelText || '취소') + '</button>' +
          '<button type="button" class="btn ' + btnClass + '" data-action="confirm-ok">' + esc(opts.confirmText || '확인') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
  }
  function showAlert(title, message, confirmText) {
    var html = '<div class="modal-backdrop">' +
      '<div class="modal-card" role="alertdialog" aria-modal="true">' +
        '<h3 class="modal-title">' + esc(title || '') + '</h3>' +
        '<p class="modal-msg">' + esc(message || '').replace(/\n/g, '<br>') + '</p>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn primary" data-action="modal-ok">' + esc(confirmText || '확인') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
  }

  // ---------------------------------------------------------------- render

  function categoryLabel(id) {
    for (var i = 0; i < Core.CATEGORIES.length; i++) {
      if (Core.CATEGORIES[i].id === id) return Core.CATEGORIES[i].label;
    }
    return '기타';
  }

  function rateSourceLabel(rr) {
    if (rr.source === 'trip') return '여행 지정 환율';
    if (rr.source === 'custom') return '직접 지정 환율';
    if (rr.source === 'live') return '실시간 환율' + (rr.fetchedAt ? ' · ' + fmtShortDateTime(rr.fetchedAt) + ' 기준' : '');
    return '기본 환율';
  }
  function rateSourceDetail(rr) {
    if (rr.source === 'trip') return '이 여행에 지정한 환율을 쓰고 있어요.';
    if (rr.source === 'custom') return '직접 지정한 환율을 쓰고 있어요.';
    if (rr.source === 'live') return '실시간 환율 · ' + (rr.fetchedAt ? fmtLongDateTime(rr.fetchedAt) : '방금') + ' 기준';
    return '기본값 (1฿ = ' + fmtRate(Core.DEFAULT_RATE) + '원) — 아직 실시간 환율을 불러오지 않았어요.';
  }

  function incomeBreakdown(inc) {
    var parts = [];
    for (var i = 0; i < Core.DENOMS.length; i++) {
      var d = Core.DENOMS[i];
      var c = (inc.bills && inc.bills[d]) || 0;
      if (c > 0) parts.push(d + '฿×' + c);
    }
    if (inc.misc > 0) parts.push('기타 잔돈 ' + fmtTHB(inc.misc));
    return parts.join(' · ');
  }
  function incomeTotal(inc) { return Core.billsValue(inc.bills) + (inc.misc || 0); }

  function billsUsedSummary(billsUsed) {
    var parts = [];
    for (var i = 0; i < Core.DENOMS.length; i++) {
      var d = Core.DENOMS[i];
      var c = (billsUsed && billsUsed[d]) || 0;
      if (c > 0) parts.push(d + '฿×' + c);
    }
    return parts.join(' · ');
  }

  function renderIncomeItem(inc) {
    return '<div class="income-item">' +
      '<div class="inc-main">' +
        '<div class="inc-top"><span class="pill-tag">환전·입금</span><span class="inc-date">' + esc(fmtShortDateTime(inc.createdAt)) + '</span></div>' +
        '<div class="inc-breakdown">' + esc(incomeBreakdown(inc)) + '</div>' +
        (inc.memo ? '<div class="inc-memo">' + esc(inc.memo) + '</div>' : '') +
        (inc.krw ? '<div class="inc-krw">' + fmt(inc.krw) + '원' + (inc.rate ? ' · 환율 ' + fmtRate(inc.rate) + '원/฿' : '') + '</div>' : '') +
      '</div>' +
      '<div class="inc-side">' +
        '<div class="inc-total">+' + fmtTHB(incomeTotal(inc)) + '</div>' +
        '<button type="button" class="icon-btn" data-action="delete-income" data-id="' + esc(inc.id) + '" aria-label="충전 기록 삭제">' + icon('trash', 'icon-sm') + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderWalletView(trip) {
    var total = Core.totalBalance(trip);
    var billsSum = Core.billsValue(trip.bills);
    var rr = Core.resolveRate(state, trip);
    var deduct = Core.deductFromMiscEnabled(state);
    var isEmpty = total === 0 && trip.expenses.length === 0 && trip.incomes.length === 0;

    var billsHtml = Core.DENOMS.map(function (d) {
      var c = trip.bills[d] || 0;
      var plusDisabled = !deduct && c >= Core.MAX_BILL_COUNT;
      var minusLabel = d + '바트 지폐 한 장 빼기' + (deduct ? ' · 기타 잔돈으로' : '');
      var plusLabel = d + '바트 지폐 한 장 추가' + (deduct ? ' · 기타 잔돈에서' : '');
      return '<div class="bill-tile">' +
        '<span class="denom-chip d' + d + '">' + d + '฿</span>' +
        '<button type="button" class="bill-count bill-count-btn" data-action="edit-bill" data-denom="' + d + '" aria-label="' + d + '바트 지폐 장수 직접 입력 (지금 ' + c + '장)"><b>' + c + '</b>장</button>' +
        '<div class="bill-sub">' + fmtTHB(c * d) + '</div>' +
        '<div class="stepper">' +
          '<button type="button" class="step-btn" data-action="organize-bill" data-denom="' + d + '" data-delta="-1"' + (c === 0 ? ' disabled' : '') + ' aria-label="' + minusLabel + '">−</button>' +
          '<button type="button" class="step-btn plus" data-action="organize-bill" data-denom="' + d + '" data-delta="1"' + (plusDisabled ? ' disabled' : '') + ' aria-label="' + plusLabel + '">＋</button>' +
        '</div>' +
      '</div>';
    }).join('');

    return '' +
      '<div class="card balance-card">' +
        '<div class="balance-head">' +
          '<span class="balance-label">현재 잔액</span>' +
          '<button type="button" class="rate-chip" data-action="refresh-rate" aria-label="환율 새로고침">' +
            '<span>1฿ = ' + fmtRate(rr.rate) + '원</span>' + icon('refresh', 'icon-xs') +
          '</button>' +
        '</div>' +
        '<div class="balance-amount">' + fmt(total) + '<span class="balance-unit">฿</span></div>' +
        '<div class="balance-krw">' + fmtKrw(total, rr.rate) + ' <span class="balance-src">· ' + esc(rateSourceLabel(rr)) + '</span></div>' +
        (ui.offline ? '<div class="offline-chip">오프라인 · 저장된 환율을 사용 중이에요</div>' : '') +
      '</div>' +

      (isEmpty ?
      '<div class="card prompt-card">' +
        '<div class="prompt-title">가진 지폐를 바로 채워 보세요</div>' +
        '<p class="prompt-text">아래 지폐 칸의 <b>＋</b>를 누르면 바로 추가돼요. 장수를 누르면 직접 입력할 수도 있어요.</p>' +
        '<button type="button" class="btn ghost small" data-action="open-income">환전·입금 기록하기 (선택)</button>' +
      '</div>' : '') +

      '<div class="card bills-card">' +
        '<div class="card-head bills-head">' +
          '<h2>지폐</h2>' +
          '<button type="button" class="mode-toggle' + (deduct ? ' on' : '') + '" data-action="toggle-deduct" role="switch" aria-checked="' + (deduct ? 'true' : 'false') + '" aria-label="잔돈에서 빼기">' +
            '<span class="mode-toggle-track" aria-hidden="true"><span class="mode-toggle-knob"></span></span>' +
            '<span class="mode-toggle-text">잔돈에서 빼기</span>' +
          '</button>' +
        '</div>' +
        '<p class="mode-hint">' + (deduct
          ? '지폐를 추가할 때 기타 잔돈에서 빼요 (총액 유지).'
          : '자유롭게 지폐를 추가/수정해요 (총액도 함께 변해요).') + '</p>' +
        '<div class="bill-grid">' + billsHtml + '</div>' +
        '<div class="misc-row">' +
          '<div>' +
            '<div class="misc-title">기타 잔돈 <span class="misc-sub">(동전 · 미분류 지폐)</span></div>' +
            '<div class="misc-value">' + fmtTHB(trip.miscChange) + '</div>' +
          '</div>' +
          '<button type="button" class="btn ghost small" data-action="edit-misc">' + icon('pencil', 'icon-xs') + ' 직접 수정</button>' +
        '</div>' +
        '<div class="bill-total-line"><span>지폐 <b>' + fmtTHB(billsSum) + '</b></span><span class="plus-sep">＋</span><span>기타 잔돈 <b>' + fmtTHB(trip.miscChange) + '</b></span><span class="plus-sep">＝</span><span>총액 <b>' + fmtTHB(total) + '</b></span></div>' +
      '</div>' +

      renderExpenseSection(trip);
  }

  function renderExpenseSection(trip) {
    var rr = Core.resolveRate(state, trip);
    var sum = Core.summarize(trip.expenses, ui.filter);
    var allSum = Core.summarize(trip.expenses, 'all');
    var filterLabel = ui.filter === 'all' ? '이번 여행 총 지출' : (categoryLabel(ui.filter) + ' 지출');

    var barItems = [];
    for (var i = 0; i < Core.CATEGORIES.length; i++) {
      var c = Core.CATEGORIES[i];
      var bs = (ui.filter === 'all' ? allSum.byCategory[c.id] : sum.byCategory[c.id]);
      if (bs && bs.total > 0) barItems.push({ label: c.label, total: bs.total });
    }
    barItems.sort(function (a, b) { return b.total - a.total; });
    var maxBar = 1;
    barItems.forEach(function (b) { if (b.total > maxBar) maxBar = b.total; });
    var barsHtml = barItems.map(function (b) {
      var w = Math.max(4, Math.round((b.total / maxBar) * 100));
      return '<div class="cat-bar-row">' +
        '<span class="cat-bar-label">' + esc(b.label) + '</span>' +
        '<div class="cat-bar-track"><div class="cat-bar-fill" style="width:' + w + '%"></div></div>' +
        '<span class="cat-bar-val">' + fmtTHB(b.total) + '</span>' +
      '</div>';
    }).join('');

    var filterChips = '<button type="button" class="chip' + (ui.filter === 'all' ? ' active' : '') + '" data-action="open-filter" data-cat="all">전체</button>' +
      Core.CATEGORIES.map(function (c2) {
        return '<button type="button" class="chip' + (ui.filter === c2.id ? ' active' : '') + '" data-action="open-filter" data-cat="' + c2.id + '">' + esc(c2.label) + '</button>';
      }).join('');

    var list = trip.expenses.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (ui.filter !== 'all') list = list.filter(function (e) { return e.category === ui.filter; });

    var listHtml;
    if (!list.length) {
      listHtml = '<div class="card empty-state"><div class="empty-icon">' + icon('receipt', 'icon-lg') + '</div><p>' +
        (trip.expenses.length ? '이 카테고리에는 지출이 없어요.' : '아직 기록한 지출이 없어요.<br><b>＋ 지출 기록</b> 버튼으로 첫 지출을 추가해 보세요.') +
        '</p></div>';
    } else {
      listHtml = list.map(renderExpenseItem).join('');
    }

    return '' +
      '<div class="exp-head">' +
        '<h2>지출 내역</h2>' +
        '<button type="button" class="btn ghost small share-btn" data-action="share-summary" aria-label="전체 지출 내역 공유">' + icon('share', 'icon-xs') + ' 공유</button>' +
      '</div>' +

      '<div class="card summary-card">' +
        '<div class="summary-label">' + esc(filterLabel) + ' <span class="muted-small">· ' + sum.count + '건</span></div>' +
        '<div class="summary-total">' + fmt(sum.total) + '<span>฿</span></div>' +
        '<div class="summary-krw">' + fmtKrw(sum.total, rr.rate) + ' <span class="muted-small">· 1฿ = ' + fmtRate(rr.rate) + '원</span></div>' +
        '<div class="summary-grid">' +
          '<div><span>본금액</span><b>' + fmtTHB(sum.base) + '</b></div>' +
          '<div><span>팁 합계</span><b class="tip-em">' + fmtTHB(sum.tip) + '</b></div>' +
          '<div><span>총 지출</span><b>' + fmtTHB(sum.total) + '</b></div>' +
        '</div>' +
      '</div>' +

      '<button type="button" class="btn primary block big-btn exp-add-btn" data-action="open-expense-new">' + icon('plus', 'icon-sm') + ' 지출 기록</button>' +

      '<div class="filter-row" role="tablist" aria-label="카테고리 필터">' + filterChips + '</div>' +

      (barItems.length ?
      '<details class="card cat-details">' +
        '<summary class="cat-details-sum">' +
          '<span class="cat-details-title">' + (ui.filter === 'all' ? '카테고리별 지출' : esc(categoryLabel(ui.filter)) + ' 합계') + '</span>' +
          '<span class="cat-details-right"><span class="hint">팁 포함</span>' + icon('chevron', 'icon-xs cat-arrow') + '</span>' +
        '</summary>' +
        '<div class="cat-bars cat-details-body">' + barsHtml + '</div>' +
      '</details>' : '') +

      '<div class="expense-list">' + listHtml + '</div>';
  }

  function renderExpenseItem(e) {
    var total = e.amount + e.tip;
    var bits = [];
    var paidBills = billsUsedSummary(e.billsUsed);
    if (paidBills) bits.push(paidBills);
    if (e.miscUsed > 0) bits.push('기타 잔돈 ' + fmtTHB(e.miscUsed));
    if (e.change > 0) bits.push('거스름 ' + fmtTHB(e.change));
    var title = e.title || categoryLabel(e.category);
    return '<div class="expense-item">' +
      '<button type="button" class="expense-open" data-action="open-expense" data-id="' + esc(e.id) + '">' +
        '<div class="exp-main">' +
          '<div class="exp-top"><span class="cat-chip cat-' + esc(e.category) + '">' + esc(categoryLabel(e.category)) + '</span><span class="exp-date">' + esc(fmtShortDateTime(e.createdAt)) + '</span></div>' +
          '<div class="exp-title">' + esc(title) + '</div>' +
          '<div class="exp-breakdown">' + esc(bits.join(' · ') || '결제 정보 없음') + '</div>' +
        '</div>' +
        '<div class="exp-right">' +
          '<div class="exp-amount">' + fmtTHB(total) + '</div>' +
          (e.tip > 0 ? '<div class="exp-tip">팁 ' + fmtTHB(e.tip) + '</div>' : '') +
        '</div>' +
      '</button>' +
      '<button type="button" class="exp-thumb-slot" data-action="open-lightbox" data-id="' + esc(e.id) + '" data-thumb-id="' + esc(e.id) + '" aria-label="영수증 사진 크게 보기"></button>' +
    '</div>';
  }

  function renderDepositsView(trip) {
    var rr = Core.resolveRate(state, trip);
    var incomes = (trip.incomes || []).slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var totalThb = 0;
    var totalKrw = 0;
    for (var i = 0; i < incomes.length; i++) {
      var t = incomeTotal(incomes[i]);
      totalThb += t;
      totalKrw += (incomes[i].krw ? incomes[i].krw : t * rr.rate);
    }
    totalKrw = Math.round(totalKrw);
    var spent = Core.summarize(trip.expenses, 'all').total;

    var incomesHtml = incomes.length
      ? incomes.map(renderIncomeItem).join('')
      : '<p class="empty-line">아직 환전·입금 내역이 없어요. 위 버튼으로 첫 입금을 기록해 보세요.</p>';

    return '' +
      '<div class="card summary-card deposit-summary">' +
        '<div class="summary-label">총 환전 · 입금 <span class="muted-small">· ' + incomes.length + '건</span></div>' +
        '<div class="summary-total">' + fmt(totalThb) + '<span>฿</span></div>' +
        '<div class="summary-krw">≈ ' + fmt(totalKrw) + '원 <span class="muted-small">· 1฿ = ' + fmtRate(rr.rate) + '원</span></div>' +
        '<div class="summary-grid">' +
          '<div><span>입금 횟수</span><b>' + incomes.length + '건</b></div>' +
          '<div><span>남은 잔액</span><b>' + fmtTHB(Core.totalBalance(trip)) + '</b></div>' +
          '<div><span>지출 총액</span><b>' + fmtTHB(spent) + '</b></div>' +
        '</div>' +
      '</div>' +

      '<button type="button" class="btn primary block big-btn" data-action="open-income">' + icon('plus', 'icon-sm') + ' 환전 · 입금 추가</button>' +
      '<p class="micro center">환전·입금 기록은 환율·원화 메모용이라 선택이에요. 지갑 탭의 지폐 ＋/− 는 기본(자유 추가)에서 총액을 바꾸고, 「잔돈에서 빼기」를 켜면 기타 잔돈과 교환해 총액은 그대로예요.</p>' +

      '<div class="card income-card">' +
        '<div class="card-head"><h2>환전 · 입금 내역</h2><span class="hint">' + incomes.length + '건</span></div>' +
        '<div class="income-list">' + incomesHtml + '</div>' +
      '</div>';
  }

  function renderSettingsView() {
    var trip = currentTrip();
    var rr = Core.resolveRate(state, trip);
    var custom = state.settings.customRate;

    var tripList = state.trips.map(function (t) {
      var active = t.id === trip.id;
      return '<div class="trip-row' + (active ? ' active' : '') + '">' +
        '<button type="button" class="trip-main" data-action="trip-select" data-id="' + esc(t.id) + '">' +
          '<span class="trip-name">' + esc(t.name) + (active ? ' <span class="badge">현재</span>' : '') + '</span>' +
          '<span class="trip-meta">지출 ' + t.expenses.length + '건 · 잔액 ' + fmtTHB(Core.totalBalance(t)) + (t.rate ? ' · 환율 ' + fmtRate(t.rate) + '원' : '') + '</span>' +
        '</button>' +
        '<button type="button" class="icon-btn" data-action="trip-edit" data-id="' + esc(t.id) + '" aria-label="' + esc(t.name) + ' 편집">' + icon('pencil', 'icon-sm') + '</button>' +
      '</div>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="card-head"><h2>환율</h2><span class="hint">1฿ = ' + fmtRate(rr.rate) + '원 · ' + esc(rateSourceLabel(rr)) + '</span></div>' +
        '<div class="rate-current">' + fmtRate(rr.rate) + '<span> 원 / 1฿</span></div>' +
        '<div class="rate-status">' + esc(rateSourceDetail(rr)) + '</div>' +
        '<button type="button" class="btn soft block" data-action="refresh-rate">' + icon('refresh', 'icon-sm') + ' ' + (ui.rateLoading ? '환율 불러오는 중…' : '실시간 환율 새로고침') + '</button>' +
        '<div class="divider"></div>' +
        '<label class="field-label" for="customRateInput">직접 지정할 환율 <span class="opt">(원/THB)</span></label>' +
        '<div class="inline-form">' +
          '<div class="money-input"><input type="text" inputmode="decimal" class="input num" id="customRateInput" data-select-all placeholder="예: 39.5" autocomplete="off" value="' + (custom !== null && custom !== undefined ? esc(String(custom)) : '') + '"><span class="suffix">원</span></div>' +
          '<button type="button" class="btn primary" data-action="save-custom-rate">저장</button>' +
        '</div>' +
        (custom !== null && custom !== undefined ? '<button type="button" class="btn ghost small" data-action="clear-custom-rate">직접 지정 환율 해제</button>' : '') +
        '<p class="micro">여행에 지정한 환율이 있으면 직접 지정·실시간 환율보다 먼저 적용돼요. 인터넷이 없으면 마지막 실시간 환율, 그것도 없으면 기본값(39.01원)을 사용해요.</p>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>여행</h2><span class="hint">' + state.trips.length + '개</span></div>' +
        '<div class="trip-list">' + tripList + '</div>' +
        '<button type="button" class="btn soft block" data-action="new-trip">' + icon('plus', 'icon-sm') + ' 새 여행 만들기</button>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>백업 · 복원</h2></div>' +
        '<label class="check-line" for="exportPhotos"><input type="checkbox" id="exportPhotos">' +
          '<span>영수증 사진도 함께 내보내기 <span class="muted-small">(파일이 커져요)</span></span></label>' +
        '<button type="button" class="btn soft block" data-action="export-json">' + icon('download', 'icon-sm') + ' JSON 백업 내보내기</button>' +
        '<label class="btn soft block file-btn">' + icon('upload', 'icon-sm') + ' JSON 백업 가져오기' +
          '<input type="file" id="import-file" accept=".json,application/json" hidden></label>' +
        '<p class="micro">가져오면 지금 데이터(여행·지출·충전 내역)를 모두 덮어써요. 사진 없는 백업을 가져오면 기존 영수증 사진도 지워져요.</p>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>앱 정보</h2></div>' +
        '<div class="about-row"><span>이름</span><b>태국 지갑 (피클)</b></div>' +
        '<div class="about-row"><span>버전</span><b>2.1.0</b></div>' +
        '<div class="about-row"><span>상태</span><b>' + (ui.offline ? '오프라인' : '온라인') + '</b></div>' +
        '<p class="micro">모든 기능이 오프라인에서 동작해요. 환율 새로고침만 인터넷이 필요해요. 데이터는 이 기기(브라우저 저장소)에만 저장되고 다른 곳으로 전송되지 않아요. 홈 화면에 추가하면 앱처럼 열 수 있어요.</p>' +
        '<button type="button" class="btn soft block" data-action="install-app" id="installBtn"' + (ui.deferredInstall ? '' : ' hidden') + '>' + icon('home', 'icon-sm') + ' 홈 화면에 추가</button>' +
      '</div>' +

      '<p class="made-by">Made by 피클 (Pickle)</p>';
  }

  function hydrateThumbs() {
    var slots = document.querySelectorAll('[data-thumb-id]');
    for (var i = 0; i < slots.length; i++) {
      (function (slot) {
        var id = slot.getAttribute('data-thumb-id');
        getPhotoUrl(id).then(function (url) {
          if (!url || !slot.isConnected) return;
          if (!slot.querySelector('img')) {
            var img = document.createElement('img');
            img.src = url;
            img.alt = '영수증 사진';
            img.loading = 'lazy';
            img.className = 'exp-thumb';
            slot.appendChild(img);
            slot.classList.add('has-photo');
          }
        });
      })(slots[i]);
    }
  }

  function renderApp() {
    if (!state) return;
    var trip = currentTrip();
    if (!trip) return;
    var pillName = $('tripPillName');
    if (pillName) pillName.textContent = trip.name;
    var view = $('view');
    if (!view) return;
    if (ui.tab === 'deposits') view.innerHTML = renderDepositsView(trip);
    else if (ui.tab === 'settings') view.innerHTML = renderSettingsView(trip);
    else view.innerHTML = renderWalletView(trip);

    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-tab') === ui.tab;
      tabs[i].classList.toggle('active', active);
      if (active) tabs[i].setAttribute('aria-current', 'page');
      else tabs[i].removeAttribute('aria-current');
    }
    hydrateThumbs();
  }

  // ------------------------------------------------------------ wallet ops

  function doOrganizeBill(denom, delta) {
    var trip = currentTrip();
    var deduct = Core.deductFromMiscEnabled(state);
    var res = deduct ? Core.organizeBill(trip, denom, delta) : Core.adjustBillFree(trip, denom, delta);
    if (!res.ok) {
      if (res.reason === 'insufficient_misc') {
        openMiscShortSheet(denom, res.need);
      } else {
        toast(res.error || '할 수 없어요.');
      }
      return;
    }
    replaceTrip(res.trip);
    renderApp();
  }

  function toggleDeductFromMisc() {
    var next = !Core.deductFromMiscEnabled(state);
    var res = Core.setDeductFromMisc(state, next);
    if (!res.ok) { toast(res.error || '바꿀 수 없어요.'); return; }
    state = res.state;
    saveState();
    renderApp();
    toast(next ? '잔돈에서 빼기 : 지폐를 추가하면 기타 잔돈에서 빠져요' : '자유 추가 : 지폐를 추가하면 총액도 늘어나요');
  }

  function openBillSheet(denom) {
    var d = Number(denom);
    if (Core.DENOMS.indexOf(d) < 0) return;
    var trip = currentTrip();
    var c = (trip.bills && trip.bills[d]) || 0;
    var deduct = Core.deductFromMiscEnabled(state);
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet sheet-sm" role="dialog" aria-modal="true" aria-labelledby="billSheetTitle">' +
        '<div class="sheet-head"><h2 id="billSheetTitle">' + d + '฿ 지폐 장수</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<p class="sheet-desc">' + d + '฿ 지폐 장수를 직접 입력해요. 1장당 ' + fmtTHB(d) + ' · 지금 <b>' + c + '장</b> (' + fmtTHB(c * d) + ')' +
            (deduct ? ' · 잔돈에서 빼기 모드라 총액은 그대로예요.' : ' · 바꾼 장수만큼 지갑 총액도 바뀌어요.') + '</p>' +
          '<div class="money-input"><input type="text" inputmode="numeric" class="input num" id="bill-count-input" data-select-all autocomplete="off" value="' + c + '" aria-label="' + d + '바트 지폐 장수"><span class="suffix">장</span></div>' +
          '<div class="form-error" id="bill-count-error" role="alert" hidden></div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="bill-count-save" data-denom="' + d + '">저장</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
    setTimeout(function () {
      var inp = $('bill-count-input');
      if (inp) { inp.focus(); try { inp.select(); } catch (e) {} }
    }, 80);
  }

  function saveBillCount(el) {
    var d = Number(el.getAttribute('data-denom'));
    var inp = $('bill-count-input');
    if (!inp) return;
    var res = Core.setBillCount(currentTrip(), d, inp.value, Core.deductFromMiscEnabled(state));
    if (!res.ok) { showFormError('bill-count-error', res.error); return; }
    replaceTrip(res.trip);
    popLayer();
    renderApp();
    toast(d + '฿ 지폐를 ' + res.trip.bills[d] + '장으로 바꿨어요');
  }

  function openMiscShortSheet(denom, need) {
    var trip = currentTrip();
    var html = '<div class="modal-backdrop">' +
      '<div class="modal-card" role="alertdialog" aria-modal="true">' +
        '<h3 class="modal-title">기타 잔돈이 조금 부족해요</h3>' +
        '<p class="modal-msg">' + denom + '฿ 지폐 1장으로 정리하려면 기타 잔돈이 <b>' + fmtTHB(need) + '</b> 더 필요해요.<br>지금 기타 잔돈은 ' + fmtTHB(trip.miscChange) + '이에요.</p>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="income-for-bill" data-denom="' + denom + '">환전·입금으로 추가</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
  }

  function openMiscSheet() {
    var trip = currentTrip();
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet sheet-sm" role="dialog" aria-modal="true" aria-labelledby="miscSheetTitle">' +
        '<div class="sheet-head"><h2 id="miscSheetTitle">기타 잔돈 직접 수정</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<p class="sheet-desc">동전이나 분류하지 않은 지폐를 직접 입력해요. 현재 <b>' + fmtTHB(trip.miscChange) + '</b> · 지갑 총액에 바로 반영돼요.</p>' +
          '<div class="money-input"><input type="text" inputmode="numeric" class="input num" id="misc-input" data-select-all autocomplete="off" value="' + trip.miscChange + '" aria-label="기타 잔돈"><span class="suffix">฿</span></div>' +
          '<div class="form-error" id="misc-error" role="alert" hidden></div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="misc-save">저장</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
    setTimeout(function () {
      var inp = $('misc-input');
      if (inp) { inp.focus(); try { inp.select(); } catch (e) {} }
    }, 80);
  }

  function saveMisc() {
    var inp = $('misc-input');
    if (!inp) return;
    var res = Core.updateMiscChange(currentTrip(), inp.value);
    if (!res.ok) { showFormError('misc-error', res.error); return; }
    replaceTrip(res.trip);
    popLayer();
    renderApp();
    toast('기타 잔돈을 ' + fmtTHB(res.trip.miscChange) + '로 수정했어요');
  }

  // ----------------------------------------------------- income (exchange)

  function openIncomeSheet(prefill) {
    var bills = Core.emptyBills();
    if (prefill && prefill.bills) {
      var merged = Core.emptyBills();
      for (var i = 0; i < Core.DENOMS.length; i++) {
        var dd = Core.DENOMS[i];
        var n = Core.parseStrictInt(prefill.bills[dd]);
        merged[dd] = n !== null && n > 0 ? n : 0;
      }
      bills = merged;
    }
    var misc = (prefill && typeof prefill.misc === 'number' && prefill.misc > 0) ? prefill.misc : 0;
    incomeDraft = { bills: bills, misc: misc };

    var rows = Core.DENOMS.map(function (d) {
      var c = bills[d] || 0;
      return '<div class="pay-row" data-inc-row="' + d + '">' +
        '<span class="denom-chip d' + d + '">' + d + '฿</span>' +
        '<div class="stepper">' +
          '<button type="button" class="step-btn" data-action="income-bill" data-denom="' + d + '" data-delta="-1"' + (c <= 0 ? ' disabled' : '') + ' aria-label="' + d + '฿ 한 장 빼기">−</button>' +
          '<span class="step-count" data-inc-count="' + d + '">' + c + '</span>' +
          '<button type="button" class="step-btn plus" data-action="income-bill" data-denom="' + d + '" data-delta="1"' + (c >= 999 ? ' disabled' : '') + ' aria-label="' + d + '฿ 한 장 더">＋</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="incomeSheetTitle">' +
        '<div class="sheet-head"><h2 id="incomeSheetTitle">환전 · 입금 추가</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<p class="sheet-desc">받은 지폐 장수와 기타 잔돈을 입력하면 지갑 총액이 늘어나요.</p>' +
          '<div class="field"><span class="field-label">총 금액으로 한 번에 <span class="opt">(선택)</span></span>' +
            '<div class="inline-form">' +
              '<div class="money-input"><input type="text" inputmode="numeric" class="input num" id="inc-quick" data-select-all autocomplete="off" placeholder="예: 10000"><span class="suffix">฿</span></div>' +
              '<button type="button" class="btn soft" data-action="income-split">지폐로 나누기</button>' +
            '</div>' +
          '</div>' +
          '<div class="field"><span class="field-label">받은 지폐</span><div class="pay-bills">' + rows + '</div></div>' +
          '<div class="field"><span class="field-label">기타 잔돈 <span class="opt">(동전 · 미분류 지폐)</span></span>' +
            '<div class="money-input"><input type="text" inputmode="numeric" class="input num" id="inc-misc" data-select-all autocomplete="off" placeholder="0" value="' + (misc ? misc : '') + '"><span class="suffix">฿</span></div></div>' +
          '<label class="field"><span class="field-label">메모 <span class="opt">(선택)</span></span>' +
            '<input type="text" class="input" id="inc-memo" maxlength="80" placeholder="예: 공항 환전소"></label>' +
          '<label class="field"><span class="field-label">사용한 원화 <span class="opt">(선택)</span></span>' +
            '<div class="money-input"><input type="text" inputmode="numeric" class="input num" id="inc-krw" data-select-all autocomplete="off" placeholder="예: 200000"><span class="suffix">원</span></div></label>' +
          '<div class="summary-box">' +
            '<div class="sum-row"><span>추가되는 금액</span><b id="inc-sum-add">0฿</b></div>' +
            '<div class="sum-row"><span>새 잔액</span><b id="inc-sum-new">0฿</b></div>' +
            '<div class="sum-hint" id="inc-sum-hint"></div>' +
          '</div>' +
          '<div class="form-error" id="income-error" role="alert" hidden></div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="income-save">지갑에 추가</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html, function () { incomeDraft = null; });
    updateIncomeSummary();
  }

  function refreshIncomeRow(d) {
    if (!incomeDraft) return;
    var layer = topLayer();
    if (!layer) return;
    var c = incomeDraft.bills[d] || 0;
    var cnt = layer.querySelector('[data-inc-count="' + d + '"]');
    if (cnt) cnt.textContent = String(c);
    var row = layer.querySelector('[data-inc-row="' + d + '"]');
    if (row) {
      var btns = row.querySelectorAll('.step-btn');
      if (btns[0]) btns[0].disabled = c <= 0;
      if (btns[1]) btns[1].disabled = c >= 999;
    }
  }

  function handleIncomeBill(denom, delta) {
    if (!incomeDraft) return;
    var c = incomeDraft.bills[denom] || 0;
    c = Math.max(0, Math.min(999, c + delta));
    incomeDraft.bills[denom] = c;
    refreshIncomeRow(denom);
    hideFormError('income-error');
    updateIncomeSummary();
  }

  function incomeSplit() {
    if (!incomeDraft) return;
    var inp = $('inc-quick');
    if (!inp) return;
    var total = Core.parseStrictInt(inp.value);
    if (total === null || total <= 0) { showFormError('income-error', '나눌 금액을 숫자로 입력해 주세요.'); return; }
    if (total > 10000000) { showFormError('income-error', '금액이 너무 커요.'); return; }
    var rem = total;
    var parts = Core.emptyBills();
    Core.DENOMS.forEach(function (d) {
      var c = Math.min(999, Math.floor(rem / d));
      parts[d] = c;
      rem -= c * d;
    });
    incomeDraft.bills = parts;
    incomeDraft.misc = rem;
    Core.DENOMS.forEach(refreshIncomeRow);
    var miscInp = $('inc-misc');
    if (miscInp) miscInp.value = rem ? String(rem) : '';
    hideFormError('income-error');
    updateIncomeSummary();
  }

  function updateIncomeSummary() {
    if (!incomeDraft) return;
    var trip = currentTrip();
    var miscInp = $('inc-misc');
    var misc = miscInp ? (Core.parseStrictInt(miscInp.value) || 0) : 0;
    if (misc < 0) misc = 0;
    var total = Core.billsValue(incomeDraft.bills) + misc;
    var krwInp = $('inc-krw');
    var krw = krwInp ? Core.parseStrictInt(krwInp.value) : null;
    var rr = Core.resolveRate(state, trip);
    var newBalance = Core.totalBalance(trip) + total;
    var addEl = $('inc-sum-add');
    var newEl = $('inc-sum-new');
    var hintEl = $('inc-sum-hint');
    if (addEl) addEl.textContent = '+' + fmtTHB(total);
    if (newEl) newEl.textContent = fmtTHB(newBalance) + ' ' + fmtKrw(newBalance, rr.rate);
    if (hintEl) {
      if (total > 0 && krw !== null && krw > 0) {
        hintEl.textContent = '환율 약 ' + fmtRate(krw / total) + '원/฿ 로 기록돼요.';
      } else if (total > 0) {
        hintEl.textContent = '지갑 총액이 ' + fmtTHB(total) + ' 늘어나요.';
      } else {
        hintEl.textContent = '받은 지폐를 고르거나 총 금액을 나눠 보세요.';
      }
    }
  }

  function saveIncome() {
    if (!incomeDraft) return;
    var miscEl = $('inc-misc');
    var memoEl = $('inc-memo');
    var krwEl = $('inc-krw');
    var res = Core.addIncome(currentTrip(), {
      bills: incomeDraft.bills,
      misc: miscEl ? miscEl.value : 0,
      memo: memoEl ? memoEl.value : '',
      krw: krwEl && krwEl.value.trim() !== '' ? krwEl.value : null
    }, Date.now());
    if (!res.ok) { showFormError('income-error', res.error); return; }
    replaceTrip(res.trip);
    popLayer();
    renderApp();
    toast('+' + fmtTHB(incomeTotal(res.income)) + ' 입금을 기록했어요 (새 잔액 ' + fmtTHB(Core.totalBalance(res.trip)) + ')');
  }

  function confirmDeleteIncome(id) {
    var trip = currentTrip();
    var inc = null;
    for (var i = 0; i < trip.incomes.length; i++) if (trip.incomes[i].id === id) inc = trip.incomes[i];
    if (!inc) return;
    openConfirm({
      title: '충전 기록을 삭제할까요?',
      message: fmtShortDateTime(inc.createdAt) + ' · +' + fmtTHB(incomeTotal(inc)) + '\n지갑에서 이 금액이 빠져요. 이미 쓴 돈이 있으면 삭제할 수 없어요.',
      confirmText: '삭제',
      danger: true,
      onConfirm: function () {
        var res = Core.deleteIncome(currentTrip(), id);
        if (!res.ok) { showAlert('삭제할 수 없어요', res.error); return; }
        replaceTrip(res.trip);
        renderApp();
        toast('충전 기록을 삭제했어요');
      }
    });
  }

  // ------------------------------------------------------------ expense form

  function payBillRowHtml(d) {
    var owned = expenseDraft.baseTrip.bills[d] || 0;
    var c = expenseDraft.billsUsed[d] || 0;
    return '<div class="pay-row" data-pay-row="' + d + '">' +
      '<span class="denom-chip d' + d + '">' + d + '฿</span>' +
      '<span class="pay-avail">보유 ' + owned + '장</span>' +
      '<div class="stepper">' +
        '<button type="button" class="step-btn" data-action="pay-bill" data-denom="' + d + '" data-delta="-1"' + (c <= 0 ? ' disabled' : '') + ' aria-label="' + d + '฿ 한 장 빼기">−</button>' +
        '<span class="step-count" data-pay-count="' + d + '">' + c + '</span>' +
        '<button type="button" class="step-btn plus" data-action="pay-bill" data-denom="' + d + '" data-delta="1"' + (c >= owned ? ' disabled' : '') + ' aria-label="' + d + '฿ 한 장 더">＋</button>' +
      '</div>' +
    '</div>';
  }

  function openExpenseSheet(expense) {
    var trip = currentTrip();
    var baseTrip = trip;
    var now = Date.now();
    var draft;
    if (expense) {
      var rev = Core.reverseExpense(trip, expense);
      if (!rev.ok) { showAlert('수정할 수 없어요', rev.error); return; }
      baseTrip = rev.trip;
      draft = {
        editId: expense.id,
        createdAt: expense.createdAt || now,
        category: expense.category,
        title: expense.title || '',
        amount: expense.amount,
        tip: expense.tip || 0,
        billsUsed: Core.normalizeBills(expense.billsUsed),
        miscUsed: expense.miscUsed || 0,
        miscOn: (expense.miscUsed || 0) > 0,
        photo: { blob: null, removed: false, hasExisting: false, previewUrl: null }
      };
    } else {
      draft = {
        editId: null,
        createdAt: now,
        category: 'food',
        title: '',
        amount: null,
        tip: 0,
        billsUsed: Core.emptyBills(),
        miscUsed: 0,
        miscOn: false,
        photo: { blob: null, removed: false, hasExisting: false, previewUrl: null }
      };
    }
    draft.baseTrip = baseTrip;
    expenseDraft = draft;

    var catButtons = Core.CATEGORIES.map(function (c) {
      return '<button type="button" class="chip cat-btn' + (c.id === draft.category ? ' active' : '') + '" data-action="set-category" data-cat="' + c.id + '">' + esc(c.label) + '</button>';
    }).join('');

    var tipChips = [0, 20, 50, 100].map(function (v) {
      return '<button type="button" class="chip tip-chip' + (draft.tip === v ? ' active' : '') + '" data-action="set-tip" data-tip="' + v + '">' + v + '</button>';
    }).join('');

    var payRows = Core.DENOMS.map(payBillRowHtml).join('');
    var amountVal = (draft.amount === null || draft.amount === undefined || draft.amount === '') ? '' : String(draft.amount);
    var tipVal = draft.tip ? String(draft.tip) : '';
    var miscVal = draft.miscUsed ? String(draft.miscUsed) : '';

    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet sheet-tall" role="dialog" aria-modal="true" aria-labelledby="expSheetTitle">' +
        '<div class="sheet-head">' +
          '<h2 id="expSheetTitle">' + (draft.editId ? '지출 수정' : '지출 추가') + '</h2>' +
          '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button>' +
        '</div>' +
        '<div class="sheet-body">' +
          '<label class="field"><span class="field-label">날짜 · 시간</span>' +
            '<input type="datetime-local" class="input" id="exp-date" value="' + toLocalDatetimeValue(draft.createdAt) + '"></label>' +
          '<div class="field"><span class="field-label">카테고리</span><div class="chip-wrap" id="exp-cats">' + catButtons + '</div></div>' +
          '<label class="field"><span class="field-label">메모 <span class="opt">(선택)</span></span>' +
            '<input type="text" class="input" id="exp-title" maxlength="80" autocomplete="off" placeholder="예: 팟타이, 툭툭" value="' + esc(draft.title) + '"></label>' +
          '<label class="field"><span class="field-label">결제 금액 (본금액)</span>' +
            '<div class="money-input"><input type="text" inputmode="numeric" class="input num big-num" id="exp-amount" data-select-all autocomplete="off" placeholder="0" value="' + esc(amountVal) + '"><span class="suffix">฿</span></div></label>' +
          '<div class="field"><span class="field-label">팁 <span class="opt">(선택)</span></span>' +
            '<div class="tip-row"><div class="chip-row" id="tip-chips">' + tipChips + '</div>' +
            '<div class="money-input small"><input type="text" inputmode="numeric" class="input num" id="exp-tip" data-select-all autocomplete="off" placeholder="직접" value="' + esc(tipVal) + '" aria-label="팁 직접 입력"><span class="suffix">฿</span></div></div></div>' +
          '<div class="field"><div class="field-head"><span class="field-label">낸 돈 (지폐)</span><span class="field-note">보유한 장수 안에서 선택</span></div>' +
            '<div class="pay-bills" id="pay-bills">' + payRows + '</div>' +
            '<label class="check-line" for="exp-use-misc"><input type="checkbox" id="exp-use-misc"' + (draft.miscOn ? ' checked' : '') + '>' +
              '<span>기타 잔돈에서도 내기 <span class="muted-small">(보유 ' + fmtTHB(baseTrip.miscChange) + ')</span></span></label>' +
            '<div class="misc-pay' + (draft.miscOn ? '' : ' hidden') + '" id="misc-pay-row">' +
              '<div class="money-input small"><input type="text" inputmode="numeric" class="input num" id="exp-misc" data-select-all autocomplete="off" placeholder="0" value="' + esc(miscVal) + '" aria-label="기타 잔돈에서 낼 금액"><span class="suffix">฿</span></div>' +
              '<button type="button" class="btn ghost small" data-action="misc-all">전액</button>' +
            '</div>' +
            '<button type="button" class="btn soft block" data-action="apply-suggest" id="apply-suggest-btn">' + icon('sparkle', 'icon-sm') + ' 추천 조합 적용</button>' +
            '<div class="suggest-note" id="suggest-note"></div>' +
          '</div>' +
          '<div class="summary-box" id="pay-summary">' +
            '<div class="sum-row"><span>낸 금액 (합계)</span><b id="sum-paid">0฿</b></div>' +
            '<div class="sum-row"><span>결제할 금액 <span class="sum-sub" id="sum-due-sub"></span></span><b id="sum-due">0฿</b></div>' +
            '<div class="sum-row result" id="sum-result-row"><span id="sum-change-label">거스름돈 (받을 돈)</span><b id="sum-change">0฿</b></div>' +
            '<div class="sum-hint" id="sum-hint"></div>' +
          '</div>' +
          '<div class="field"><div class="field-head"><span class="field-label">영수증 사진 <span class="opt">(선택)</span></span></div>' +
            '<div class="photo-row" id="photo-row"></div>' +
            '<input type="file" id="exp-photo-input" accept="image/*" capture="environment" hidden>' +
          '</div>' +
          '<div class="form-error" id="expense-error" role="alert" hidden></div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="expense-save">' + (draft.editId ? '수정 저장' : '저장') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';

    pushLayer(html, function () {
      if (expenseDraft && expenseDraft.photo && expenseDraft.photo.previewUrl) {
        try { URL.revokeObjectURL(expenseDraft.photo.previewUrl); } catch (err) {}
      }
      expenseDraft = null;
    });
    renderFormPhoto();
    updatePaySummary();

    if (draft.editId) {
      (function (id) {
        PhotoDB.get(id).then(function (blob) {
          if (!expenseDraft || expenseDraft.editId !== id || !blob) return;
          expenseDraft.photo.hasExisting = true;
          if (!expenseDraft.photo.removed && !expenseDraft.photo.blob) {
            expenseDraft.photo.previewUrl = URL.createObjectURL(blob);
            renderFormPhoto();
          }
        }).catch(function () {});
      })(draft.editId);
    }
  }

  function refreshPayRow(d) {
    if (!expenseDraft) return;
    var layer = topLayer();
    if (!layer) return;
    var owned = expenseDraft.baseTrip.bills[d] || 0;
    var c = expenseDraft.billsUsed[d] || 0;
    var cnt = layer.querySelector('[data-pay-count="' + d + '"]');
    if (cnt) cnt.textContent = String(c);
    var row = layer.querySelector('[data-pay-row="' + d + '"]');
    if (row) {
      var btns = row.querySelectorAll('.step-btn');
      if (btns[0]) btns[0].disabled = c <= 0;
      if (btns[1]) btns[1].disabled = c >= owned;
    }
  }

  function handlePayBill(denom, delta) {
    if (!expenseDraft) return;
    var owned = expenseDraft.baseTrip.bills[denom] || 0;
    var c = expenseDraft.billsUsed[denom] || 0;
    c = Math.max(0, Math.min(owned, c + delta));
    expenseDraft.billsUsed[denom] = c;
    hideFormError('expense-error');
    refreshPayRow(denom);
    updatePaySummary();
  }

  function readExpenseCalc() {
    var amountEl = $('exp-amount');
    var tipEl = $('exp-tip');
    var miscEl = $('exp-misc');
    var miscChk = $('exp-use-misc');
    var amount = amountEl ? (Core.parseStrictInt(amountEl.value) || 0) : 0;
    var tip = tipEl ? (Core.parseStrictInt(tipEl.value) || 0) : 0;
    if (amount < 0) amount = 0;
    if (tip < 0) tip = 0;
    var useMisc = !!(miscChk && miscChk.checked);
    var miscUsed = (useMisc && miscEl) ? (Core.parseStrictInt(miscEl.value) || 0) : 0;
    if (miscUsed < 0) miscUsed = 0;
    return Core.calcPayment({
      amount: amount,
      tip: tip,
      billsUsed: expenseDraft ? expenseDraft.billsUsed : Core.emptyBills(),
      miscUsed: miscUsed
    });
  }

  function describeSuggestion(sug) {
    var parts = [];
    Core.DENOMS.forEach(function (d) {
      if (sug.billsUsed[d] > 0) parts.push(d + '฿×' + sug.billsUsed[d]);
    });
    if (sug.miscUsed > 0) parts.push('기타 잔돈 ' + fmtTHB(sug.miscUsed));
    var s = parts.length ? parts.join(' + ') : '없음';
    s += sug.change > 0 ? ' · 거스름 ' + fmtTHB(sug.change) : ' · 정확히 일치';
    return s;
  }

  function updatePaySummary() {
    if (!expenseDraft) return;
    var calc = readExpenseCalc();
    var paidEl = $('sum-paid');
    if (!paidEl) return;
    var dueEl = $('sum-due');
    var dueSub = $('sum-due-sub');
    var changeEl = $('sum-change');
    var changeLabel = $('sum-change-label');
    var hint = $('sum-hint');
    var row = $('sum-result-row');
    var sugEl = $('suggest-note');
    var applyBtn = $('apply-suggest-btn');

    paidEl.textContent = fmtTHB(calc.paid);
    dueEl.textContent = fmtTHB(calc.due);
    dueSub.textContent = calc.tip > 0 ? '(본금액 ' + fmt(calc.amount) + ' + 팁 ' + fmt(calc.tip) + ')' : '';

    row.classList.remove('ok', 'short', 'neutral');
    if (calc.due <= 0) {
      changeLabel.textContent = '거스름돈 (받을 돈)';
      changeEl.textContent = '0฿';
      row.classList.add('neutral');
      hint.textContent = '결제 금액을 입력하면 자동으로 계산돼요.';
    } else if (calc.change >= 0) {
      changeLabel.textContent = '거스름돈 (받을 돈)';
      changeEl.textContent = fmtTHB(calc.change);
      row.classList.add('ok');
      hint.textContent = calc.change > 0 ? '기록하면 거스름돈은 기타 잔돈에 자동으로 더해져요.' : '정확히 냈어요. 거스름돈이 없어요.';
    } else {
      changeLabel.textContent = '부족한 금액';
      changeEl.textContent = fmtTHB(calc.short);
      row.classList.add('short');
      hint.textContent = '지폐나 기타 잔돈을 더 선택해 주세요.';
    }

    if (sugEl && applyBtn) {
      if (calc.due > 0) {
        var sug = Core.suggestPayment(expenseDraft.baseTrip, calc.due);
        if (sug.ok) {
          sugEl.innerHTML = '추천: <b>' + esc(describeSuggestion(sug)) + '</b>';
          applyBtn.disabled = false;
        } else {
          sugEl.textContent = '지갑에 있는 현금으로는 부족해요 (최대 ' + fmtTHB(sug.maxPayable) + ')';
          applyBtn.disabled = true;
        }
      } else {
        sugEl.textContent = '결제 금액을 입력하면 최적의 지폐 조합을 찾아드려요.';
        applyBtn.disabled = true;
      }
    }
  }

  function applySuggestion() {
    if (!expenseDraft) return;
    var calc = readExpenseCalc();
    if (calc.due <= 0) { toast('먼저 결제 금액을 입력해 주세요.'); return; }
    var sug = Core.suggestPayment(expenseDraft.baseTrip, calc.due);
    if (!sug.ok) { toast('지갑에 있는 현금으로는 부족해요 (최대 ' + fmtTHB(sug.maxPayable) + ')'); return; }
    expenseDraft.billsUsed = Core.normalizeBills(sug.billsUsed);
    Core.DENOMS.forEach(refreshPayRow);
    var miscChk = $('exp-use-misc');
    var miscRow = $('misc-pay-row');
    var miscInp = $('exp-misc');
    if (sug.miscUsed > 0) {
      if (miscChk) miscChk.checked = true;
      if (miscRow) miscRow.classList.remove('hidden');
      if (miscInp) miscInp.value = String(sug.miscUsed);
    } else {
      if (miscChk) miscChk.checked = false;
      if (miscRow) miscRow.classList.add('hidden');
      if (miscInp) miscInp.value = '';
    }
    expenseDraft.miscOn = sug.miscUsed > 0;
    hideFormError('expense-error');
    updatePaySummary();
    toast('추천 조합을 적용했어요 · ' + describeSuggestion(sug));
  }

  function setCategory(cat) {
    if (!expenseDraft) return;
    expenseDraft.category = cat;
    var layer = topLayer();
    if (!layer) return;
    var chips = layer.querySelectorAll('#exp-cats .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', chips[i].getAttribute('data-cat') === cat);
    }
  }

  function refreshTipChips() {
    if (!expenseDraft) return;
    var layer = topLayer();
    if (!layer) return;
    var chips = layer.querySelectorAll('.tip-chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', Number(chips[i].getAttribute('data-tip')) === expenseDraft.tip);
    }
  }

  function setTip(v) {
    if (!expenseDraft) return;
    expenseDraft.tip = v;
    var tipInp = $('exp-tip');
    if (tipInp) tipInp.value = v > 0 ? String(v) : '';
    refreshTipChips();
    hideFormError('expense-error');
    updatePaySummary();
  }

  function fillMiscAll() {
    if (!expenseDraft) return;
    var miscInp = $('exp-misc');
    if (!miscInp) return;
    miscInp.value = String(expenseDraft.baseTrip.miscChange || 0);
    expenseDraft.miscUsed = expenseDraft.baseTrip.miscChange || 0;
    hideFormError('expense-error');
    updatePaySummary();
  }

  function onExpenseInput(el) {
    if (!expenseDraft) return;
    if (el.id === 'exp-amount') {
      expenseDraft.amount = Core.parseStrictInt(el.value);
    } else if (el.id === 'exp-tip') {
      var t = Core.parseStrictInt(el.value);
      expenseDraft.tip = (t !== null && t > 0) ? t : 0;
      refreshTipChips();
    } else if (el.id === 'exp-misc') {
      var mv = Core.parseStrictInt(el.value);
      expenseDraft.miscUsed = (mv !== null && mv > 0) ? mv : 0;
    }
    hideFormError('expense-error');
    updatePaySummary();
  }

  function onExpenseChange(el) {
    if (!expenseDraft) return;
    if (el.id === 'exp-use-misc') {
      var row = $('misc-pay-row');
      if (row) row.classList.toggle('hidden', !el.checked);
      expenseDraft.miscOn = el.checked;
      if (el.checked) {
        var miscInp = $('exp-misc');
        if (miscInp) {
          setTimeout(function () {
            try { miscInp.focus(); miscInp.select(); } catch (e) {}
          }, 30);
        }
      } else {
        var mi = $('exp-misc');
        if (mi) mi.value = '';
        expenseDraft.miscUsed = 0;
      }
      updatePaySummary();
    }
  }

  function renderFormPhoto() {
    var row = $('photo-row');
    if (!row || !expenseDraft) return;
    var p = expenseDraft.photo;
    if (p.previewUrl) {
      row.innerHTML = '<div class="photo-preview">' +
        '<img src="' + p.previewUrl + '" alt="영수증 사진 미리보기">' +
        '<div class="photo-actions">' +
          '<button type="button" class="btn ghost small" data-action="photo-pick">' + icon('camera', 'icon-xs') + ' 사진 바꾸기</button>' +
          '<button type="button" class="btn ghost small danger-text" data-action="photo-remove">' + icon('trash', 'icon-xs') + ' 사진 삭제</button>' +
        '</div>' +
      '</div>';
    } else {
      row.innerHTML = '<button type="button" class="btn soft block photo-add-btn" data-action="photo-pick">' + icon('camera', 'icon-sm') + ' 영수증 사진 추가</button>' +
        '<p class="micro">촬영하거나 앨범에서 고를 수 있어요. 사진은 이 기기에만 저장되고, 자동으로 용량을 줄여요.</p>';
    }
  }

  function pickFormPhoto() {
    var inp = $('exp-photo-input');
    if (inp) { inp.value = ''; inp.click(); }
  }

  function onExpensePhotoChange(e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file || !expenseDraft) return;
    compressImage(file).then(function (blob) {
      if (!expenseDraft) return;
      if (expenseDraft.photo.previewUrl) {
        try { URL.revokeObjectURL(expenseDraft.photo.previewUrl); } catch (err) {}
      }
      expenseDraft.photo.blob = blob;
      expenseDraft.photo.removed = false;
      expenseDraft.photo.previewUrl = URL.createObjectURL(blob);
      renderFormPhoto();
    }).catch(function () {
      toast('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.');
    });
  }

  function removeDraftPhoto() {
    if (!expenseDraft) return;
    if (expenseDraft.photo.previewUrl) {
      try { URL.revokeObjectURL(expenseDraft.photo.previewUrl); } catch (err) {}
    }
    expenseDraft.photo.previewUrl = null;
    expenseDraft.photo.blob = null;
    expenseDraft.photo.removed = true;
    renderFormPhoto();
  }

  function saveExpense() {
    if (!expenseDraft) return;
    var isEdit = !!expenseDraft.editId;
    var trip = currentTrip();
    var amountEl = $('exp-amount');
    var tipEl = $('exp-tip');
    var miscEl = $('exp-misc');
    var miscChk = $('exp-use-misc');
    var titleEl = $('exp-title');
    var dateEl = $('exp-date');

    var amountRaw = amountEl ? amountEl.value.trim() : '';
    var tipRaw = tipEl ? tipEl.value.trim() : '';
    var miscRaw = (miscChk && miscChk.checked && miscEl) ? miscEl.value.trim() : '';
    var createdAt = Date.now();
    if (dateEl && dateEl.value) {
      var parsed = new Date(dateEl.value).getTime();
      if (isFinite(parsed)) createdAt = parsed;
    }
    var input = {
      createdAt: createdAt,
      category: expenseDraft.category,
      title: titleEl ? titleEl.value : '',
      amount: amountRaw === '' ? null : amountRaw,
      tip: tipRaw === '' ? 0 : tipRaw,
      billsUsed: expenseDraft.billsUsed,
      miscUsed: miscRaw === '' ? 0 : miscRaw
    };

    var res = isEdit
      ? Core.updateExpense(trip, expenseDraft.editId, input)
      : Core.addExpense(trip, input, Date.now());
    if (!res.ok) { showFormError('expense-error', res.error); return; }

    var photo = expenseDraft.photo;
    var expenseId = res.expense.id;
    replaceTrip(res.trip);

    var finish = function () {
      popLayer();
      renderApp();
      toast(isEdit ? '지출을 수정했어요' : '지출을 기록했어요');
    };

    if (photo.blob) {
      PhotoDB.put(expenseId, photo.blob).then(function () {
        invalidatePhoto(expenseId);
        finish();
      }).catch(function () {
        toast('지출은 저장했지만 사진은 저장하지 못했어요.');
        finish();
      });
      return;
    }
    if (photo.removed) {
      PhotoDB.del(expenseId).catch(function () {}).then(function () {
        invalidatePhoto(expenseId);
        finish();
      });
      return;
    }
    finish();
  }

  // ------------------------------------------------------- expense detail

  function findExpense(id) {
    var trip = currentTrip();
    for (var i = 0; i < trip.expenses.length; i++) if (trip.expenses[i].id === id) return trip.expenses[i];
    return null;
  }

  function openExpenseDetail(id) {
    var exp = findExpense(id);
    if (!exp) { toast('지출 기록을 찾을 수 없어요.'); return; }
    var total = exp.amount + exp.tip;
    var paidBills = Core.billsValue(exp.billsUsed);
    var paid = paidBills + (exp.miscUsed || 0);
    var billsParts = billsUsedSummary(exp.billsUsed);
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="detailTitle" data-detail-id="' + esc(exp.id) + '">' +
        '<div class="sheet-head"><h2 id="detailTitle">지출 상세</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<div class="detail-hero">' +
            '<span class="cat-chip cat-' + esc(exp.category) + '">' + esc(categoryLabel(exp.category)) + '</span>' +
            '<div class="detail-amount">' + fmtTHB(total) + '</div>' +
            '<div class="detail-sub">본금액 ' + fmtTHB(exp.amount) + (exp.tip > 0 ? ' + <b class="tip-em">팁 ' + fmtTHB(exp.tip) + '</b>' : ' · 팁 없음') + '</div>' +
          '</div>' +
          (exp.title ? '<div class="detail-title">' + esc(exp.title) + '</div>' : '') +
          '<div class="detail-date">' + esc(fmtLongDateTime(exp.createdAt)) + '</div>' +
          '<div class="detail-list">' +
            '<div class="detail-row"><span>지폐로 냄</span><b>' + esc(billsParts || '없음') + '</b></div>' +
            '<div class="detail-row"><span>기타 잔돈으로 냄</span><b>' + (exp.miscUsed > 0 ? fmtTHB(exp.miscUsed) : '0฿') + '</b></div>' +
            '<div class="detail-row"><span>낸 금액</span><b>' + fmtTHB(paid) + '</b></div>' +
            '<div class="detail-row"><span>받은 거스름돈</span><b>' + fmtTHB(exp.change || 0) + (exp.change > 0 ? ' <span class="muted-small">→ 기타 잔돈</span>' : '') + '</b></div>' +
          '</div>' +
          '<div class="detail-photo-section">' +
            '<div class="field-label">영수증 사진</div>' +
            '<div id="detail-photo-area" class="detail-photo-area"></div>' +
          '</div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="expense-delete" data-id="' + esc(exp.id) + '">' + icon('trash', 'icon-sm') + ' 삭제</button>' +
          '<button type="button" class="btn soft" data-action="expense-share" data-id="' + esc(exp.id) + '">' + icon('share', 'icon-sm') + ' 공유</button>' +
          '<button type="button" class="btn primary" data-action="expense-edit" data-id="' + esc(exp.id) + '">' + icon('pencil', 'icon-sm') + ' 수정</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
    renderDetailPhoto(exp.id);
  }

  function renderDetailPhoto(id) {
    var area = $('detail-photo-area');
    if (!area) return;
    if (!findExpense(id)) { area.innerHTML = ''; return; }
    area.innerHTML = '<div class="photo-loading">사진 확인 중…</div>';
    getPhotoUrl(id).then(function (url) {
      var area2 = $('detail-photo-area');
      if (!area2) return;
      if (url) {
        area2.innerHTML = '<button type="button" class="detail-thumb-btn" data-action="open-lightbox" data-id="' + esc(id) + '" aria-label="영수증 사진 크게 보기">' +
            '<img src="' + url + '" alt="영수증 사진">' +
            '<span class="thumb-zoom">' + icon('image', 'icon-xs') + ' 크게 보기</span>' +
          '</button>' +
          '<div class="photo-actions">' +
            '<button type="button" class="btn ghost small" data-action="detail-photo-add" data-id="' + esc(id) + '">' + icon('camera', 'icon-xs') + ' 사진 바꾸기</button>' +
            '<button type="button" class="btn ghost small danger-text" data-action="detail-photo-delete" data-id="' + esc(id) + '">' + icon('trash', 'icon-xs') + ' 사진 삭제</button>' +
          '</div>';
      } else {
        area2.innerHTML = '<button type="button" class="btn soft block" data-action="detail-photo-add" data-id="' + esc(id) + '">' + icon('camera', 'icon-sm') + ' 영수증 사진 추가</button>' +
          '<p class="micro">사진은 이 기기에만 저장돼요.</p>';
      }
    });
  }

  function confirmDeleteExpense(id) {
    var exp = findExpense(id);
    if (!exp) return;
    openConfirm({
      title: '지출을 삭제할까요?',
      message: fmtShortDateTime(exp.createdAt) + ' · ' + fmtTHB(exp.amount + exp.tip) + ' (' + categoryLabel(exp.category) + ')\n낸 지폐와 기타 잔돈, 받은 거스름돈을 그대로 되돌려 놓아요.',
      confirmText: '삭제',
      danger: true,
      onConfirm: function () {
        var res = Core.deleteExpense(currentTrip(), id);
        if (!res.ok) { showAlert('삭제할 수 없어요', res.error); return; }
        replaceTrip(res.trip);
        invalidatePhoto(id);
        PhotoDB.del(id).catch(function () {});
        popAllLayers();
        renderApp();
        toast('지출을 삭제하고 지갑을 되돌렸어요');
      }
    });
  }

  // ------------------------------------------------------------------ sharing

  var shareState = null;

  function openShareSummary() {
    var trip = currentTrip();
    var rr = Core.resolveRate(state, trip);
    var text = Core.buildSummaryShareText(trip, rr.rate);
    openShareSheet({ kind: 'summary', title: trip.name + ' 지출 내역', text: text });
  }

  function openShareExpense(id) {
    var trip = currentTrip();
    var exp = findExpense(id);
    if (!exp) { toast('지출 기록을 찾을 수 없어요.'); return; }
    var rr = Core.resolveRate(state, trip);
    var text = Core.buildExpenseShareText(trip, exp, rr.rate);
    var label = exp.title || categoryLabel(exp.category);
    openShareSheet({ kind: 'expense', expenseId: id, title: label + ' ' + fmtTHB(exp.amount + exp.tip), text: text });
  }

  function openShareSheet(info) {
    shareState = info;
    var isExpense = info.kind === 'expense';
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shareSheetTitle">' +
        '<div class="sheet-head"><h2 id="shareSheetTitle">공유 미리보기</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<p class="sheet-desc">' + (isExpense ? '이 지출을 카톡 등으로 보내요. 영수증 사진이 있으면 지원되는 기기에서 사진도 함께 붙어요.' : '이번 여행의 지출 내역을 카톡 등으로 보내요. 아래 글을 그대로 복사해서 보내도 돼요.') + '</p>' +
          '<pre class="share-preview" id="share-preview">' + esc(info.text) + '</pre>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="share-copy">' + icon('copy', 'icon-xs') + ' 복사</button>' +
          '<button type="button" class="btn primary" data-action="share-now">' + icon('share', 'icon-xs') + ' 공유하기</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html, function () { shareState = null; });
  }

  function copyToClipboard(text) {
    return new Promise(function (resolve) {
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          try { ta.focus(); ta.select(); } catch (e) {}
          try { ta.setSelectionRange(0, text.length); } catch (e) {}
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
          try { document.body.removeChild(ta); } catch (e) {}
          resolve(!!ok);
        } catch (e) { resolve(false); }
      }
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(function () { resolve(true); }, fallback);
        } else {
          fallback();
        }
      } catch (e) { fallback(); }
    });
  }

  function copyShareTextAndToast(text) {
    return copyToClipboard(text).then(function (ok) {
      if (ok) toast('공유 텍스트를 복사했어요. 카톡에 붙여 넣어 보세요!');
      else toast('복사하지 못했어요. 미리보기 글을 길게 눌러 직접 복사해 주세요.');
      return ok;
    });
  }

  // When a receipt photo sits in IndexedDB and the device can share files, attach it.
  function shareExpenseFile(info) {
    if (!info.expenseId || typeof navigator === 'undefined') return Promise.resolve(null);
    if (typeof navigator.canShare !== 'function' || typeof File === 'undefined') return Promise.resolve(null);
    return PhotoDB.get(info.expenseId).then(function (blob) {
      if (!blob) return null;
      try {
        var file = new File([blob], 'receipt-' + info.expenseId + '.jpg', { type: blob.type || 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) return file;
      } catch (e) {}
      return null;
    }).catch(function () { return null; });
  }

  function doShareNow() {
    if (!shareState) return;
    var info = shareState;
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      copyShareTextAndToast(info.text);
      return;
    }
    var prep = info.kind === 'expense' ? shareExpenseFile(info) : Promise.resolve(null);
    prep.then(function (file) {
      if (file) {
        return navigator.share({ files: [file], title: info.title, text: info.text }).catch(function (err) {
          if (err && err.name === 'AbortError') throw err;
          return navigator.share({ title: info.title, text: info.text });
        });
      }
      return navigator.share({ title: info.title, text: info.text });
    }).then(function () {
      if (shareState === info) popLayer();
      toast('공유했어요');
    }).catch(function (err) {
      if (err && (err.name === 'AbortError' || err.message === 'share-canceled')) return; // user closed the share sheet
      copyShareTextAndToast(info.text);
    });
  }

  // --------------------------------------------------------- photo lightbox

  function pickGlobalPhoto(id) {
    if (!id) return;
    globalPhotoTargetId = id;
    var inp = $('global-photo-input');
    if (inp) { inp.value = ''; inp.click(); }
  }

  function onGlobalPhotoChange(e) {
    var file = e.target.files && e.target.files[0];
    var id = globalPhotoTargetId;
    globalPhotoTargetId = null;
    e.target.value = '';
    if (!file || !id) return;
    compressImage(file).then(function (blob) {
      return PhotoDB.put(id, blob);
    }).then(function () {
      invalidatePhoto(id);
      var wasLightbox = !!(lightboxState && lightboxState.id === id);
      if (wasLightbox) closeLightbox();
      renderDetailPhoto(id);
      renderApp();
      if (wasLightbox) openLightbox(id);
      toast('영수증 사진을 저장했어요');
    }).catch(function () {
      toast('사진을 저장하지 못했어요. 다른 사진으로 시도해 주세요.');
    });
  }

  function openLightbox(id) {
    getPhotoUrl(id).then(function (url) {
      if (!url) { toast('사진이 없어요.'); return; }
      lightboxState = { id: id };
      var root = $('lightbox-root');
      root.innerHTML = '<div class="lightbox-backdrop">' +
        '<div class="lightbox-top">' +
          '<button type="button" class="icon-btn light" data-action="close-lightbox" aria-label="닫기">' + icon('close') + '</button>' +
          '<div class="lightbox-actions">' +
            '<button type="button" class="btn light small" data-action="lightbox-replace">' + icon('camera', 'icon-xs') + ' 사진 바꾸기</button>' +
            '<button type="button" class="btn light small danger-text" data-action="lightbox-delete">' + icon('trash', 'icon-xs') + ' 사진 삭제</button>' +
          '</div>' +
        '</div>' +
        '<img class="lightbox-img" src="' + url + '" alt="영수증 사진 크게 보기">' +
      '</div>';
      root.classList.add('open');
      document.documentElement.classList.add('modal-open');
    });
  }

  function closeLightbox() {
    var root = $('lightbox-root');
    if (!root) return;
    root.innerHTML = '';
    root.classList.remove('open');
    lightboxState = null;
    if (!modalStack.length) document.documentElement.classList.remove('modal-open');
  }

  function confirmDeletePhoto(id) {
    openConfirm({
      title: '영수증 사진을 삭제할까요?',
      message: '지출 기록은 그대로 남고 사진만 지워져요.',
      confirmText: '사진 삭제',
      danger: true,
      onConfirm: function () {
        PhotoDB.del(id).catch(function () {}).then(function () {
          invalidatePhoto(id);
          renderDetailPhoto(id);
          renderApp();
          toast('사진을 삭제했어요');
        });
      }
    });
  }

  // ------------------------------------------------------------------ trips

  function openTripSwitcher() {
    var current = currentTrip();
    var rows = state.trips.map(function (t) {
      var active = t.id === current.id;
      return '<div class="trip-row' + (active ? ' active' : '') + '">' +
        '<button type="button" class="trip-main" data-action="trip-select" data-id="' + esc(t.id) + '">' +
          '<span class="trip-name">' + esc(t.name) + (active ? ' <span class="badge">현재</span>' : '') + '</span>' +
          '<span class="trip-meta">지출 ' + t.expenses.length + '건 · 잔액 ' + fmtTHB(Core.totalBalance(t)) + '</span>' +
        '</button>' +
        '<button type="button" class="icon-btn" data-action="trip-edit" data-id="' + esc(t.id) + '" aria-label="' + esc(t.name) + ' 편집">' + icon('pencil', 'icon-sm') + '</button>' +
      '</div>';
    }).join('');
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet sheet-sm" role="dialog" aria-modal="true" aria-labelledby="tripSheetTitle">' +
        '<div class="sheet-head"><h2 id="tripSheetTitle">여행 선택</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<p class="sheet-desc">여행마다 지갑·지출·사진이 완전히 따로 관리돼요.</p>' +
          '<div class="trip-list">' + rows + '</div>' +
        '</div>' +
        '<div class="sheet-foot"><button type="button" class="btn primary block" data-action="new-trip">' + icon('plus', 'icon-sm') + ' 새 여행 만들기</button></div>' +
      '</div>' +
    '</div>';
    pushLayer(html);
  }

  function selectTrip(id) {
    var res = Core.setActiveTrip(state, id);
    if (!res.ok) { toast(res.error); return; }
    state = res.state;
    saveState();
    ui.filter = 'all';
    popAllLayers();
    renderApp();
    toast('「' + currentTrip().name + '」 여행으로 전환했어요');
  }

  function openTripForm(tripId) {
    var existing = tripId ? Core.findTrip(state, tripId) : null;
    tripDraft = { id: existing ? existing.id : null };
    var isEdit = !!existing;
    var nameVal = existing ? existing.name : '';
    var rateVal = (existing && existing.rate !== null && existing.rate !== undefined) ? String(existing.rate) : '';
    var canDelete = state.trips.length > 1;
    var html = '<div class="sheet-backdrop">' +
      '<div class="sheet sheet-sm" role="dialog" aria-modal="true" aria-labelledby="tripFormTitle">' +
        '<div class="sheet-head"><h2 id="tripFormTitle">' + (isEdit ? '여행 편집' : '새 여행') + '</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="닫기">' + icon('close', 'icon-sm') + '</button></div>' +
        '<div class="sheet-body">' +
          '<label class="field"><span class="field-label">여행 이름</span>' +
            '<input type="text" class="input" id="trip-name" maxlength="24" autocomplete="off" placeholder="예: 태국 여행" value="' + esc(nameVal) + '"></label>' +
          '<label class="field"><span class="field-label">여행 환율 <span class="opt">(선택 · 원/THB)</span></span>' +
            '<div class="money-input"><input type="text" inputmode="decimal" class="input num" id="trip-rate" data-select-all autocomplete="off" placeholder="비우면 앱 환율 사용" value="' + esc(rateVal) + '"><span class="suffix">원</span></div></label>' +
          '<p class="micro">환율을 적어 두면 이 여행의 모든 원화 환산에 이 값을 먼저 사용해요.</p>' +
          (isEdit ?
            '<div class="divider"></div>' +
            '<button type="button" class="btn ghost block danger-text" data-action="trip-delete" data-id="' + esc(existing.id) + '"' + (canDelete ? '' : ' disabled') + '>' + icon('trash', 'icon-sm') + ' 이 여행 삭제</button>' +
            (canDelete ? '' : '<p class="micro center">마지막 여행은 삭제할 수 없어요.</p>') : '') +
          '<div class="form-error" id="trip-error" role="alert" hidden></div>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ghost" data-action="close-sheet">취소</button>' +
          '<button type="button" class="btn primary" data-action="trip-save">' + (isEdit ? '저장' : '만들기') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    pushLayer(html, function () { tripDraft = null; });
  }

  function saveTripForm() {
    if (!tripDraft) return;
    var isEdit = !!tripDraft.id;
    var nameEl = $('trip-name');
    var rateEl = $('trip-rate');
    var name = nameEl ? nameEl.value : '';
    var rate = rateEl ? rateEl.value : '';
    var res = isEdit
      ? Core.updateTrip(state, tripDraft.id, { name: name, rate: rate })
      : Core.addTrip(state, name, rate, Date.now());
    if (!res.ok) { showFormError('trip-error', res.error); return; }
    state = res.state;
    saveState();
    ui.filter = 'all';
    popAllLayers();
    if (!isEdit) ui.tab = 'wallet';
    renderApp();
    toast(isEdit ? '여행 정보를 저장했어요' : '「' + res.trip.name + '」 여행을 만들었어요');
  }

  function confirmDeleteTrip(id) {
    var t = Core.findTrip(state, id);
    if (!t) return;
    if (state.trips.length <= 1) { toast('마지막 여행은 삭제할 수 없어요.'); return; }
    var photoIds = t.expenses.map(function (e) { return e.id; });
    openConfirm({
      title: '「' + t.name + '」 여행을 삭제할까요?',
      message: '지출 ' + t.expenses.length + '건, 충전 ' + t.incomes.length + '건, 영수증 사진도 함께 지워져요. 되돌릴 수 없어요.',
      confirmText: '여행 삭제',
      danger: true,
      onConfirm: function () {
        var res = Core.deleteTrip(state, id);
        if (!res.ok) { showAlert('삭제할 수 없어요', res.error); return; }
        state = res.state;
        saveState();
        photoIds.forEach(function (eid) {
          invalidatePhoto(eid);
          PhotoDB.del(eid).catch(function () {});
        });
        popAllLayers();
        renderApp();
        toast('여행을 삭제했어요');
      }
    });
  }

  // --------------------------------------------------------- settings bits

  function saveCustomRate() {
    var inp = $('customRateInput');
    if (!inp) return;
    var res = Core.setCustomRate(state, inp.value);
    if (!res.ok) { toast(res.error); return; }
    state = res.state;
    saveState();
    renderApp();
    toast(state.settings.customRate !== null
      ? '직접 지정 환율을 저장했어요: 1฿ = ' + fmtRate(state.settings.customRate) + '원'
      : '직접 지정 환율을 해제했어요');
  }

  function clearCustomRate() {
    var res = Core.setCustomRate(state, null);
    if (!res.ok) return;
    state = res.state;
    saveState();
    renderApp();
    toast('직접 지정 환율을 해제했어요');
  }

  function refreshRate(manual) {
    if (ui.rateLoading) return;
    ui.rateLoading = true;
    if (ui.tab === 'settings' && manual) renderApp();
    fetch(Core.RATE_URL, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var rate = Core.parseUsdRates(data);
        if (rate === null) throw new Error('bad rate data');
        var res = Core.setLiveRate(state, rate, Date.now());
        if (res.ok) { state = res.state; saveState(); }
        if (manual) toast('환율을 업데이트했어요: 1฿ = ' + fmtRate(rate) + '원');
      })
      .catch(function () {
        if (manual) toast('환율을 불러오지 못했어요. 저장된 환율이나 기본값을 사용할게요.');
      })
      .then(function () {
        ui.rateLoading = false;
        renderApp();
      });
  }

  function maybeAutoRefreshRate() {
    try {
      var cache = state.settings && state.settings.rate;
      var fresh = !!(cache && cache.fetchedAt && (Date.now() - cache.fetchedAt < 6 * 60 * 60 * 1000));
      if (!fresh && navigator.onLine) refreshRate(false);
    } catch (e) { /* ignore */ }
  }

  function exportJson() {
    var photosCheck = $('exportPhotos');
    var includePhotos = !!(photosCheck && photosCheck.checked);
    var p = includePhotos ? PhotoDB.getAll().catch(function () { return {}; }) : Promise.resolve(null);
    p.then(function (all) {
      var photos = {};
      var keys = all ? Object.keys(all) : [];
      var chain = Promise.resolve();
      keys.forEach(function (k) {
        chain = chain.then(function () {
          return blobToDataUrl(all[k]).then(function (d) { photos[k] = d; }).catch(function () {});
        });
      });
      return chain.then(function () {
        var data = Core.exportData(state, { includePhotos: includePhotos, photos: photos, now: Date.now() });
        var json = JSON.stringify(data, null, 2);
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'pickle-th-wallet-backup-' + fileStamp() + '.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          try { URL.revokeObjectURL(url); } catch (e) {}
          if (a.parentNode) a.parentNode.removeChild(a);
        }, 1500);
        toast(includePhotos ? '사진까지 포함한 백업을 내보냈어요' : '백업 파일을 내보냈어요');
      });
    }).catch(function () {
      toast('백업을 내보내지 못했어요. 잠시 후 다시 시도해 주세요.');
    });
  }

  function onImportFileChange(e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (typeof file.text === 'function') {
      file.text().then(handleImportText).catch(function () {
        showAlert('가져올 수 없어요', '파일을 읽지 못했어요.');
      });
    } else {
      var fr = new FileReader();
      fr.onload = function () { handleImportText(String(fr.result)); };
      fr.onerror = function () { showAlert('가져올 수 없어요', '파일을 읽지 못했어요.'); };
      fr.readAsText(file);
    }
  }

  function handleImportText(text) {
    var parsed;
    try { parsed = JSON.parse(text); }
    catch (err) {
      showAlert('가져올 수 없어요', 'JSON 파일을 읽지 못했어요. 파일이 손상됐거나 JSON 형식이 아니에요.');
      return;
    }
    var res = Core.importData(parsed);
    if (!res.ok) { showAlert('가져올 수 없어요', res.error); return; }
    pendingImport = res;
    var trips = res.state.trips;
    var expCount = 0;
    trips.forEach(function (t) { expCount += t.expenses.length; });
    var photoCount = Object.keys(res.photos || {}).length;
    openConfirm({
      title: '백업을 가져올까요?',
      message: '여행 ' + trips.length + '개 · 지출 ' + expCount + '건' + (photoCount ? ' · 사진 ' + photoCount + '장' : '') + '이 들어 있어요.\n지금 데이터를 모두 덮어쓰고, 기존 영수증 사진도 지워져요. 되돌릴 수 없어요.',
      confirmText: '가져오기',
      danger: true,
      onConfirm: applyImport
    });
  }

  function applyImport() {
    var res = pendingImport;
    pendingImport = null;
    if (!res) return;
    state = res.state;
    saveState();
    invalidateAllPhotos();
    ui.filter = 'all';
    PhotoDB.clear().catch(function () {}).then(function () {
      var ids = Object.keys(res.photos || {});
      var chain = Promise.resolve();
      ids.forEach(function (id) {
        chain = chain.then(function () {
          var blob = dataUrlToBlob(res.photos[id]);
          if (blob) {
            return PhotoDB.put(id, blob).catch(function () {});
          }
        });
      });
      return chain;
    }).then(function () {
      popAllLayers();
      renderApp();
      toast('백업을 가져왔어요');
    });
  }

  function installApp() {
    if (!ui.deferredInstall) {
      toast('브라우저 메뉴의 「홈 화면에 추가」를 사용해 주세요.');
      return;
    }
    try { ui.deferredInstall.prompt(); } catch (e) {}
    var choice = ui.deferredInstall.userChoice;
    ui.deferredInstall = null;
    if (choice && typeof choice.then === 'function') {
      choice.then(function () { if (ui.tab === 'settings') renderApp(); });
    } else if (ui.tab === 'settings') {
      renderApp();
    }
  }

  // ------------------------------------------------------------ action table

  function handleAction(action, el) {
    switch (action) {
      case 'switch-tab': {
        var nextTab = el.getAttribute('data-tab') || 'wallet';
        ui.tab = (nextTab === 'deposits' || nextTab === 'settings') ? nextTab : 'wallet';
        window.scrollTo(0, 0);
        renderApp();
        break;
      }
      case 'open-trips': openTripSwitcher(); break;
      case 'organize-bill': doOrganizeBill(Number(el.getAttribute('data-denom')), Number(el.getAttribute('data-delta'))); break;
      case 'toggle-deduct': toggleDeductFromMisc(); break;
      case 'edit-bill': openBillSheet(Number(el.getAttribute('data-denom'))); break;
      case 'bill-count-save': saveBillCount(el); break;
      case 'edit-misc': openMiscSheet(); break;
      case 'open-income': openIncomeSheet(); break;
      case 'delete-income': confirmDeleteIncome(el.getAttribute('data-id')); break;
      case 'refresh-rate': refreshRate(true); break;
      case 'open-filter':
        ui.filter = el.getAttribute('data-cat') || 'all';
        renderApp();
        break;
      case 'open-expense-new': openExpenseSheet(null); break;
      case 'open-expense': openExpenseDetail(el.getAttribute('data-id')); break;
      case 'close-sheet': popLayer(); break;
      case 'modal-ok': popLayer(); break;
      case 'confirm-cancel': confirmAction = null; popLayer(); break;
      case 'confirm-ok': {
        var fn = confirmAction;
        confirmAction = null;
        popLayer();
        if (fn) fn();
        break;
      }
      case 'income-for-bill': {
        var dd = Number(el.getAttribute('data-denom'));
        popLayer();
        var pb = Core.emptyBills();
        if (Core.DENOMS.indexOf(dd) >= 0) pb[dd] = 1;
        openIncomeSheet({ bills: pb });
        break;
      }
      case 'misc-save': saveMisc(); break;
      case 'income-bill': handleIncomeBill(Number(el.getAttribute('data-denom')), Number(el.getAttribute('data-delta'))); break;
      case 'income-split': incomeSplit(); break;
      case 'income-save': saveIncome(); break;
      case 'set-category': setCategory(el.getAttribute('data-cat')); break;
      case 'set-tip': setTip(Number(el.getAttribute('data-tip')) || 0); break;
      case 'pay-bill': handlePayBill(Number(el.getAttribute('data-denom')), Number(el.getAttribute('data-delta'))); break;
      case 'misc-all': fillMiscAll(); break;
      case 'apply-suggest': applySuggestion(); break;
      case 'expense-save': saveExpense(); break;
      case 'expense-edit': {
        var eid = el.getAttribute('data-id');
        var ex = findExpense(eid);
        if (ex) { popLayer(); openExpenseSheet(ex); }
        break;
      }
      case 'expense-delete': confirmDeleteExpense(el.getAttribute('data-id')); break;
      case 'expense-share': openShareExpense(el.getAttribute('data-id')); break;
      case 'share-summary': openShareSummary(); break;
      case 'share-now': doShareNow(); break;
      case 'share-copy': if (shareState) copyShareTextAndToast(shareState.text); break;
      case 'photo-pick': pickFormPhoto(); break;
      case 'photo-remove': removeDraftPhoto(); break;
      case 'open-lightbox': openLightbox(el.getAttribute('data-id')); break;
      case 'close-lightbox': closeLightbox(); break;
      case 'lightbox-replace': if (lightboxState) pickGlobalPhoto(lightboxState.id); break;
      case 'lightbox-delete': {
        if (lightboxState) {
          var lid = lightboxState.id;
          closeLightbox();
          confirmDeletePhoto(lid);
        }
        break;
      }
      case 'detail-photo-add': pickGlobalPhoto(el.getAttribute('data-id')); break;
      case 'detail-photo-delete': confirmDeletePhoto(el.getAttribute('data-id')); break;
      case 'trip-select': selectTrip(el.getAttribute('data-id')); break;
      case 'trip-edit': openTripForm(el.getAttribute('data-id')); break;
      case 'new-trip': openTripForm(null); break;
      case 'trip-save': saveTripForm(); break;
      case 'trip-delete': confirmDeleteTrip(el.getAttribute('data-id')); break;
      case 'save-custom-rate': saveCustomRate(); break;
      case 'clear-custom-rate': clearCustomRate(); break;
      case 'export-json': exportJson(); break;
      case 'install-app': installApp(); break;
      case 'reload-app': window.location.reload(); break;
      default: break;
    }
  }

  // ------------------------------------------------------------- listeners

  function isSelectAllInput(el) {
    return !!(el && el.tagName === 'INPUT' && el.hasAttribute && el.hasAttribute('data-select-all'));
  }

  // Tap/focus a numeric field and the whole value is selected, ready to overwrite.
  function attachSelectAll() {
    document.addEventListener('focusin', function (e) {
      var el = e.target;
      if (isSelectAllInput(el)) {
        setTimeout(function () { try { el.select(); } catch (err) {} }, 0);
      }
    });
    document.addEventListener('mouseup', function (e) {
      var el = e.target;
      if (isSelectAllInput(el) && document.activeElement === el) {
        e.preventDefault();
        try { el.select(); } catch (err) {}
      }
    });
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('.sheet-backdrop, .modal-backdrop, .lightbox-backdrop')) {
        if (t.classList.contains('lightbox-backdrop')) closeLightbox();
        else popLayer();
        return;
      }
      var el = t && t.closest ? t.closest('[data-action]') : null;
      if (!el) return;
      var action = el.getAttribute('data-action');
      if (!action) return;
      if (el.tagName === 'A') e.preventDefault();
      handleAction(action, el);
    });

    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.id) return;
      if (el.id === 'exp-amount' || el.id === 'exp-tip' || el.id === 'exp-misc') onExpenseInput(el);
      else if (el.id === 'inc-misc' || el.id === 'inc-krw') updateIncomeSummary();
      else if (el.id === 'exp-title') { if (expenseDraft) expenseDraft.title = el.value; }
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.id) return;
      if (el.id === 'exp-use-misc') onExpenseChange(el);
      else if (el.id === 'exp-photo-input') onExpensePhotoChange(e);
      else if (el.id === 'global-photo-input') onGlobalPhotoChange(e);
      else if (el.id === 'import-file') onImportFileChange(e);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (lightboxState) { closeLightbox(); return; }
      if (modalStack.length) popLayer();
    });

    window.addEventListener('online', function () {
      ui.offline = false;
      renderApp();
      maybeAutoRefreshRate();
    });
    window.addEventListener('offline', function () {
      ui.offline = true;
      renderApp();
      toast('오프라인 상태예요. 저장된 데이터로 계속 사용할 수 있어요.');
    });
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      ui.deferredInstall = e;
      if (ui.tab === 'settings') renderApp();
    });
    window.addEventListener('appinstalled', function () {
      ui.deferredInstall = null;
      if (ui.tab === 'settings') renderApp();
      toast('홈 화면에 추가했어요');
    });
  }

  // ------------------------------------------------------ service worker

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') {
            try { reg.update(); } catch (e) {}
          }
        });
      }).catch(function (err) {
        if (window.console) console.warn('SW registration failed:', err);
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || ui.swReloading) return;
      ui.swReloading = true;
      showUpdateToast();
    });
  }

  // ------------------------------------------------------------------ init

  function init() {
    state = loadState();
    bindEvents();
    attachSelectAll();
    renderApp();
    registerSW();
    maybeAutoRefreshRate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
