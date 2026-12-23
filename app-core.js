/*
 * pickle-th-wallet — core logic (no DOM, no network)
 * Pure state helpers for the Thai Baht cash wallet PWA.
 * Exposed as globalThis.WalletCore for the browser and test runners.
 */
(function (root) {
  'use strict';

  var DENOMS = [1000, 500, 100, 50, 20];
  var CATEGORIES = [
    { id: 'food', label: '식사' },
    { id: 'transport', label: '교통' },
    { id: 'shopping', label: '쇼핑' },
    { id: 'massage', label: '마사지' },
    { id: 'bar', label: '바/유흥' },
    { id: 'lodging', label: '숙소' },
    { id: 'other', label: '기타' }
  ];
  var CATEGORY_IDS = CATEGORIES.map(function (c) { return c.id; });
  var DEFAULT_RATE = 39.01; // KRW per 1 THB (fallback)
  var RATE_URL = 'https://open.er-api.com/v6/latest/USD';
  var STORAGE_KEY = 'pickle-th-wallet:v1';
  var MAX_BILL_COUNT = 999; // per-denomination cap, same as the income sheet
  var UNIT = 10; // gcd of the banknotes (20, 50, 100, 500, 1000) — every bill sum is a multiple of 10
  var UNIT_OF = { 1000: 100, 500: 50, 100: 10, 50: 5, 20: 2 };

  // ---------------------------------------------------------------- helpers

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeId(prefix) {
    try {
      if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
        return prefix + '-' + crypto.randomUUID();
      }
    } catch (e) { /* ignore */ }
    var rnd = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
    return prefix + '-' + Date.now().toString(36) + '-' + rnd;
  }

  function parseStrictInt(v) {
    if (typeof v === 'number') {
      return Number.isInteger(v) && Math.abs(v) <= 1e12 ? v : null;
    }
    if (typeof v === 'string') {
      var s = v.replace(/[,\s₩฿원]/g, '');
      if (s === '' || !/^-?\d+$/.test(s)) return null;
      var n = Number(s);
      return Number.isSafeInteger(n) ? n : null;
    }
    return null;
  }

  function parseStrictNumber(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v === 'string') {
      var s = v.replace(/[,\s₩฿원]/g, '');
      if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
      var n = Number(s);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  }

  function validRateValue(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = parseStrictNumber(v);
    if (n === null || !(n > 0) || n > 1000) return null;
    return Math.round(n * 10000) / 10000;
  }

  function emptyBills() {
    return { 1000: 0, 500: 0, 100: 0, 50: 0, 20: 0 };
  }

  function normalizeBills(src) {
    var out = emptyBills();
    if (src && typeof src === 'object') {
      for (var i = 0; i < DENOMS.length; i++) {
        var d = DENOMS[i];
        var n = parseStrictInt(src[d]);
        out[d] = n !== null && n > 0 ? n : 0;
      }
    }
    return out;
  }

  function billsValue(bills) {
    var sum = 0;
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      var c = bills && typeof bills[d] === 'number' && isFinite(bills[d]) ? bills[d] : 0;
      sum += c * d;
    }
    return sum;
  }

  function totalBalance(trip) {
    if (!trip) return 0;
    var misc = parseStrictInt(trip.miscChange);
    return billsValue(trip.bills) + (misc !== null ? misc : 0);
  }

  // ------------------------------------------------------------- state & trips

  function createTrip(name, rate, now) {
    return {
      id: makeId('trip'),
      name: String(name || '').trim().slice(0, 24) || '새 여행',
      rate: validRateValue(rate),
      createdAt: typeof now === 'number' ? now : Date.now(),
      bills: emptyBills(),
      miscChange: 0,
      expenses: [],
      incomes: []
    };
  }

  function createState(now) {
    var trip = createTrip('첫 번째 여행', null, typeof now === 'number' ? now : Date.now());
    return {
      version: 1,
      activeTripId: trip.id,
      settings: { customRate: null, rate: null, deductFromMisc: false },
      trips: [trip]
    };
  }

  function getActiveTrip(state) {
    if (!state || !Array.isArray(state.trips) || !state.trips.length) return null;
    for (var i = 0; i < state.trips.length; i++) {
      if (state.trips[i].id === state.activeTripId) return state.trips[i];
    }
    return state.trips[0];
  }

  function findTrip(state, id) {
    if (!state || !Array.isArray(state.trips)) return null;
    for (var i = 0; i < state.trips.length; i++) {
      if (state.trips[i].id === id) return state.trips[i];
    }
    return null;
  }

  function addTrip(state, name, rate, now) {
    var cleanName = String(name === null || name === undefined ? '' : name).trim();
    if (!cleanName) return { ok: false, error: '여행 이름을 입력해 주세요.' };
    if (cleanName.length > 24) return { ok: false, error: '여행 이름은 24자 이하로 입력해 주세요.' };
    var r = null;
    if (rate !== null && rate !== undefined && String(rate).trim() !== '') {
      r = validRateValue(rate);
      if (r === null) return { ok: false, error: '환율은 0보다 큰 숫자로 입력해 주세요.' };
    }
    var next = clone(state);
    var trip = createTrip(cleanName, r, typeof now === 'number' ? now : Date.now());
    next.trips.push(trip);
    next.activeTripId = trip.id;
    return { ok: true, state: next, trip: trip };
  }

  function updateTrip(state, id, patch) {
    var idx = -1;
    for (var i = 0; i < state.trips.length; i++) {
      if (state.trips[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: '여행을 찾을 수 없어요.' };
    var p = patch || {};
    var next = clone(state);
    var trip = next.trips[idx];
    if (Object.prototype.hasOwnProperty.call(p, 'name')) {
      var cleanName = String(p.name === null || p.name === undefined ? '' : p.name).trim();
      if (!cleanName) return { ok: false, error: '여행 이름을 입력해 주세요.' };
      if (cleanName.length > 24) return { ok: false, error: '여행 이름은 24자 이하로 입력해 주세요.' };
      trip.name = cleanName;
    }
    if (Object.prototype.hasOwnProperty.call(p, 'rate')) {
      if (p.rate === null || p.rate === undefined || String(p.rate).trim() === '') {
        trip.rate = null;
      } else {
        var r = validRateValue(p.rate);
        if (r === null) return { ok: false, error: '환율은 0보다 큰 숫자로 입력해 주세요.' };
        trip.rate = r;
      }
    }
    return { ok: true, state: next, trip: trip };
  }

  function deleteTrip(state, id) {
    if (!state || !Array.isArray(state.trips) || state.trips.length <= 1) {
      return { ok: false, error: '마지막 여행은 삭제할 수 없어요.' };
    }
    var target = findTrip(state, id);
    if (!target) return { ok: false, error: '여행을 찾을 수 없어요.' };
    var next = clone(state);
    next.trips = next.trips.filter(function (t) { return t.id !== id; });
    if (next.activeTripId === id) next.activeTripId = next.trips[0].id;
    return { ok: true, state: next, removed: target };
  }

  function setActiveTrip(state, id) {
    if (!findTrip(state, id)) return { ok: false, error: '여행을 찾을 수 없어요.' };
    var next = clone(state);
    next.activeTripId = id;
    return { ok: true, state: next };
  }

  // --------------------------------------------------------- settings & rates

  function setCustomRate(state, rate) {
    var r = null;
    if (rate !== null && rate !== undefined && String(rate).trim() !== '') {
      r = validRateValue(rate);
      if (r === null) return { ok: false, error: '환율은 0보다 큰 숫자로 입력해 주세요.' };
    }
    var next = clone(state);
    if (!next.settings) next.settings = { customRate: null, rate: null };
    next.settings.customRate = r;
    return { ok: true, state: next };
  }

  function setLiveRate(state, krwPerThb, fetchedAt) {
    var n = parseStrictNumber(krwPerThb);
    if (n === null || !(n > 0) || n > 1000) return { ok: false, error: '환율 값이 올바르지 않아요.' };
    var next = clone(state);
    if (!next.settings) next.settings = { customRate: null, rate: null };
    next.settings.rate = {
      krwPerThb: Math.round(n * 10000) / 10000,
      fetchedAt: typeof fetchedAt === 'number' ? fetchedAt : Date.now()
    };
    return { ok: true, state: next };
  }

  // Wallet-tab bill ＋/− mode. false (default): free add/remove, total follows.
  // true: "잔돈에서 빼기" — bills are exchanged with misc change, total unchanged.
  function deductFromMiscEnabled(state) {
    return !!(state && state.settings && state.settings.deductFromMisc === true);
  }

  function setDeductFromMisc(state, on) {
    if (!state || typeof state !== 'object') return { ok: false, error: '상태를 찾을 수 없어요.' };
    var next = clone(state);
    if (!next.settings || typeof next.settings !== 'object') next.settings = { customRate: null, rate: null, deductFromMisc: false };
    next.settings.deductFromMisc = !!on;
    return { ok: true, state: next };
  }

  function resolveRate(state, trip) {
    if (trip && validRateValue(trip.rate) !== null) {
      return { rate: trip.rate, source: 'trip' };
    }
    var s = state && state.settings ? state.settings : {};
    if (validRateValue(s.customRate) !== null) {
      return { rate: s.customRate, source: 'custom' };
    }
    if (s.rate && typeof s.rate.krwPerThb === 'number' && s.rate.krwPerThb > 0) {
      return { rate: s.rate.krwPerThb, source: 'live', fetchedAt: s.rate.fetchedAt || null };
    }
    return { rate: DEFAULT_RATE, source: 'default' };
  }

  function parseUsdRates(data) {
    if (!data || data.result !== 'success' || data.base_code !== 'USD') return null;
    var rates = data.rates || {};
    var thb = Number(rates.THB);
    var krw = Number(rates.KRW);
    if (!(thb > 0) || !(krw > 0)) return null;
    var r = krw / thb;
    if (!isFinite(r) || r <= 0) return null;
    return Math.round(r * 10000) / 10000;
  }

  // -------------------------------------------------------------- wallet ops

  // Organize mode: moving value between a bill stack and misc change.
  // +1 on a bill: miscChange -= denom (total unchanged). -1: miscChange += denom.
  function organizeBill(trip, denom, delta) {
    if (DENOMS.indexOf(Number(denom)) < 0) return { ok: false, error: '알 수 없는 지폐 단위예요.' };
    var d = Number(denom);
    var step = Number(delta) === 1 ? 1 : (Number(delta) === -1 ? -1 : 0);
    if (!step) return { ok: false, error: '잘못된 동작이에요.' };
    var next = clone(trip);
    if (step === 1) {
      if ((next.miscChange || 0) < d) {
        var need = d - (next.miscChange || 0);
        return {
          ok: false,
          reason: 'insufficient_misc',
          need: need,
          error: '기타 잔돈이 ' + need + '฿ 부족해요. 환전/입금으로 새 현금을 추가해 주세요.'
        };
      }
      next.bills[d] = (next.bills[d] || 0) + 1;
      next.miscChange -= d;
    } else {
      if ((next.bills[d] || 0) <= 0) {
        return { ok: false, reason: 'no_bill', error: d + '฿ 지폐가 없어요.' };
      }
      next.bills[d] -= 1;
      next.miscChange = (next.miscChange || 0) + d;
    }
    return { ok: true, trip: next };
  }

  // Free mode: +1/-1 on a bill only changes that bill count; misc change is untouched
  // and the wallet total moves by denom. Works from a zero balance and never eats money.
  function adjustBillFree(trip, denom, delta) {
    var d = Number(denom);
    if (DENOMS.indexOf(d) < 0) return { ok: false, error: '알 수 없는 지폐 단위예요.' };
    var step = Number(delta) === 1 ? 1 : (Number(delta) === -1 ? -1 : 0);
    if (!step) return { ok: false, error: '잘못된 동작이에요.' };
    var next = clone(trip);
    if (!next.bills || typeof next.bills !== 'object') next.bills = emptyBills();
    var cur = parseStrictInt(next.bills[d]);
    cur = cur !== null && cur > 0 ? cur : 0;
    var to = cur + step;
    if (to < 0) return { ok: false, reason: 'no_bill', error: d + '฿ 지폐가 없어요.' };
    if (to > MAX_BILL_COUNT) return { ok: false, reason: 'too_many', error: d + '฿ 지폐는 ' + MAX_BILL_COUNT + '장까지 기록할 수 있어요.' };
    next.bills[d] = to;
    return { ok: true, trip: next };
  }

  // Free mode: set one bill count directly (0..999). Total follows the new count.
  function setBillCountFree(trip, denom, count) {
    var d = Number(denom);
    if (DENOMS.indexOf(d) < 0) return { ok: false, error: '알 수 없는 지폐 단위예요.' };
    var n = parseStrictInt(count);
    if (n === null) return { ok: false, error: d + '฿ 지폐 장수를 숫자로 입력해 주세요.' };
    if (n < 0) return { ok: false, error: '지폐 장수는 0 이상이어야 해요.' };
    if (n > MAX_BILL_COUNT) return { ok: false, error: d + '฿ 지폐는 ' + MAX_BILL_COUNT + '장까지 기록할 수 있어요.' };
    var next = clone(trip);
    if (!next.bills || typeof next.bills !== 'object') next.bills = emptyBills();
    next.bills[d] = n;
    return { ok: true, trip: next };
  }

  // Direct count edit that follows the wallet mode: free when deductFromMisc is off,
  // and exchange-with-misc (total unchanged, blocked when misc is short) when on.
  function setBillCount(trip, denom, count, deductFromMisc) {
    if (!deductFromMisc) return setBillCountFree(trip, denom, count);
    var d = Number(denom);
    if (DENOMS.indexOf(d) < 0) return { ok: false, error: '알 수 없는 지폐 단위예요.' };
    var n = parseStrictInt(count);
    if (n === null) return { ok: false, error: d + '฿ 지폐 장수를 숫자로 입력해 주세요.' };
    if (n < 0) return { ok: false, error: '지폐 장수는 0 이상이어야 해요.' };
    if (n > MAX_BILL_COUNT) return { ok: false, error: d + '฿ 지폐는 ' + MAX_BILL_COUNT + '장까지 기록할 수 있어요.' };
    var cur = parseStrictInt(trip && trip.bills ? trip.bills[d] : 0);
    cur = cur !== null && cur > 0 ? cur : 0;
    var delta = n - cur;
    var next = clone(trip);
    if (!next.bills || typeof next.bills !== 'object') next.bills = emptyBills();
    if (delta === 0) return { ok: true, trip: next };
    var misc = parseStrictInt(next.miscChange);
    misc = misc !== null ? misc : 0;
    var after = misc - delta * d;
    if (after < 0) {
      return {
        ok: false,
        reason: 'insufficient_misc',
        need: -after,
        error: '기타 잔돈이 ' + (-after) + '฿ 부족해요. 잔돈에서 빼기를 끄거나 기타 잔돈을 늘려 주세요.'
      };
    }
    next.bills[d] = n;
    next.miscChange = after;
    return { ok: true, trip: next };
  }

  function updateMiscChange(trip, value) {
    var v = parseStrictInt(value);
    if (v === null) return { ok: false, error: '기타 잔돈을 숫자로 입력해 주세요.' };
    if (v < 0) return { ok: false, error: '기타 잔돈은 0 이상이어야 해요.' };
    if (v > 100000000) return { ok: false, error: '금액이 너무 커요.' };
    var next = clone(trip);
    next.miscChange = v;
    return { ok: true, trip: next };
  }

  var setMiscChange = updateMiscChange;

  function addIncome(trip, input, now) {
    var inp = input || {};
    var bills = emptyBills();
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      var raw = inp.bills ? inp.bills[d] : 0;
      var c = (raw === undefined || raw === null || raw === '') ? 0 : parseStrictInt(raw);
      if (c === null || c < 0) return { ok: false, error: '지폐 장수를 확인해 주세요.' };
      bills[d] = c;
    }
    var miscRaw = (inp.misc === undefined || inp.misc === null || inp.misc === '') ? 0 : parseStrictInt(inp.misc);
    if (miscRaw === null || miscRaw < 0) return { ok: false, error: '기타 잔돈을 확인해 주세요.' };
    var total = billsValue(bills) + miscRaw;
    if (total <= 0) return { ok: false, error: '추가할 금액을 입력해 주세요.' };
    var krw = null;
    var rate = null;
    if (inp.krw !== undefined && inp.krw !== null && inp.krw !== '') {
      var k = parseStrictInt(inp.krw);
      if (k === null || k < 0) return { ok: false, error: '원화 금액을 확인해 주세요.' };
      if (k > 0) {
        krw = k;
        rate = Math.round((k / total) * 10000) / 10000;
      }
    }
    var next = clone(trip);
    for (var j = 0; j < DENOMS.length; j++) {
      var dd = DENOMS[j];
      next.bills[dd] = (next.bills[dd] || 0) + bills[dd];
    }
    next.miscChange = (next.miscChange || 0) + miscRaw;
    var income = {
      id: makeId('inc'),
      createdAt: typeof now === 'number' ? now : Date.now(),
      bills: bills,
      misc: miscRaw,
      memo: String(inp.memo || '').trim().slice(0, 80),
      krw: krw,
      rate: rate
    };
    next.incomes = (next.incomes || []).concat([income]);
    return { ok: true, trip: next, income: income };
  }

  function deleteIncome(trip, id) {
    var inc = null;
    for (var i = 0; i < (trip.incomes || []).length; i++) {
      if (trip.incomes[i].id === id) { inc = trip.incomes[i]; break; }
    }
    if (!inc) return { ok: false, error: '충전 기록을 찾을 수 없어요.' };
    var used = normalizeBills(inc.bills);
    var next = clone(trip);
    for (var j = 0; j < DENOMS.length; j++) {
      var d = DENOMS[j];
      if ((next.bills[d] || 0) < used[d]) {
        return { ok: false, reason: 'in_use', error: '이미 쓴 지폐가 있어서 이 충전 기록을 되돌릴 수 없어요.' };
      }
    }
    if ((next.miscChange || 0) < (inc.misc || 0)) {
      return { ok: false, reason: 'in_use', error: '이미 쓴 기타 잔돈이 있어서 이 충전 기록을 되돌릴 수 없어요.' };
    }
    for (var k = 0; k < DENOMS.length; k++) {
      var dd = DENOMS[k];
      next.bills[dd] = (next.bills[dd] || 0) - used[dd];
    }
    next.miscChange = (next.miscChange || 0) - (inc.misc || 0);
    next.incomes = next.incomes.filter(function (x) { return x.id !== id; });
    return { ok: true, trip: next, income: inc };
  }

  // --------------------------------------------------------- payment & expenses

  function calcPayment(input) {
    var inp = input || {};
    var amount = Math.max(0, parseStrictInt(inp.amount) || 0);
    var tip = Math.max(0, parseStrictInt(inp.tip) || 0);
    var due = amount + tip;
    var billsUsed = emptyBills();
    var paidBills = 0;
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      var c = Math.max(0, parseStrictInt(inp.billsUsed ? inp.billsUsed[d] : 0) || 0);
      billsUsed[d] = c;
      paidBills += c * d;
    }
    var paidMisc = Math.max(0, parseStrictInt(inp.miscUsed) || 0);
    var paid = paidBills + paidMisc;
    var change = paid - due;
    return {
      amount: amount,
      tip: tip,
      due: due,
      billsUsed: billsUsed,
      paidBills: paidBills,
      paidMisc: paidMisc,
      paid: paid,
      change: change,
      short: change < 0 ? -change : 0,
      ok: change >= 0 && due > 0
    };
  }

  function validateExpenseInput(trip, input) {
    var inp = input || {};
    if (inp.amount === undefined || inp.amount === null || String(inp.amount).trim() === '') {
      return { ok: false, error: '결제 금액을 입력해 주세요.' };
    }
    var amount = parseStrictInt(inp.amount);
    if (amount === null) return { ok: false, error: '결제 금액을 숫자로 입력해 주세요.' };
    if (amount < 0) return { ok: false, error: '결제 금액은 0 이상이어야 해요.' };
    var tip = (inp.tip === undefined || inp.tip === null || inp.tip === '') ? 0 : parseStrictInt(inp.tip);
    if (tip === null) return { ok: false, error: '팁을 숫자로 입력해 주세요.' };
    if (tip < 0) return { ok: false, error: '팁은 0 이상이어야 해요.' };
    var due = amount + tip;
    if (due <= 0) return { ok: false, error: '결제할 금액을 입력해 주세요.' };
    if (due > 10000000) return { ok: false, error: '금액이 너무 커요.' };

    var category = CATEGORY_IDS.indexOf(inp.category) >= 0 ? inp.category : 'other';
    var title = String(inp.title === null || inp.title === undefined ? '' : inp.title).trim().slice(0, 80);

    var billsUsed = emptyBills();
    var paidBills = 0;
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      var raw = inp.billsUsed ? inp.billsUsed[d] : 0;
      var c = (raw === undefined || raw === null || raw === '') ? 0 : parseStrictInt(raw);
      if (c === null || c < 0) return { ok: false, error: d + '฿ 지폐 장수를 확인해 주세요.' };
      var owned = (trip.bills && trip.bills[d]) || 0;
      if (c > owned) return { ok: false, error: d + '฿ 지폐가 ' + owned + '장뿐이에요.' };
      billsUsed[d] = c;
      paidBills += c * d;
    }
    var miscRaw = (inp.miscUsed === undefined || inp.miscUsed === null || inp.miscUsed === '') ? 0 : parseStrictInt(inp.miscUsed);
    if (miscRaw === null || miscRaw < 0) return { ok: false, error: '기타 잔돈 사용액을 확인해 주세요.' };
    if (miscRaw > (trip.miscChange || 0)) {
      return { ok: false, error: '기타 잔돈이 ' + (trip.miscChange || 0) + '฿뿐이에요.' };
    }
    var paid = paidBills + miscRaw;
    var change = paid - due;
    if (change < 0) {
      return {
        ok: false,
        reason: 'short',
        shortBy: -change,
        error: (-change) + '฿가 부족해요. 낼 지폐나 기타 잔돈을 더 선택해 주세요.'
      };
    }
    var createdAt = Number(inp.createdAt);
    if (!isFinite(createdAt) || createdAt <= 0) createdAt = Date.now();
    createdAt = Math.floor(createdAt);

    return {
      ok: true,
      normalized: {
        createdAt: createdAt,
        title: title,
        category: category,
        amount: amount,
        tip: tip,
        billsUsed: billsUsed,
        miscUsed: miscRaw,
        change: change
      }
    };
  }

  function addExpense(trip, input, now) {
    var merged = {};
    var k;
    for (k in (input || {})) {
      if (Object.prototype.hasOwnProperty.call(input, k)) merged[k] = input[k];
    }
    if (merged.createdAt === undefined || merged.createdAt === null || merged.createdAt === '') {
      merged.createdAt = typeof now === 'number' ? now : Date.now();
    }
    var v = validateExpenseInput(trip, merged);
    if (!v.ok) return v;
    var n = v.normalized;
    var next = clone(trip);
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      next.bills[d] = (next.bills[d] || 0) - n.billsUsed[d];
    }
    next.miscChange = (next.miscChange || 0) - n.miscUsed + n.change;
    var expense = {
      id: makeId('exp'),
      createdAt: n.createdAt,
      title: n.title,
      category: n.category,
      amount: n.amount,
      tip: n.tip,
      billsUsed: n.billsUsed,
      miscUsed: n.miscUsed,
      change: n.change
    };
    next.expenses = (next.expenses || []).concat([expense]);
    return { ok: true, trip: next, expense: expense };
  }

  // Put the wallet state of an expense back (bills and misc), leaving the list alone.
  function reverseExpense(trip, expense) {
    var next = clone(trip);
    var used = normalizeBills(expense.billsUsed);
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      next.bills[d] = (next.bills[d] || 0) + used[d];
    }
    var miscUsed = parseStrictInt(expense.miscUsed) || 0;
    var change = parseStrictInt(expense.change) || 0;
    var newMisc = (next.miscChange || 0) + miscUsed - change;
    if (newMisc < 0) {
      return {
        ok: false,
        reason: 'misc_insufficient',
        shortBy: -newMisc,
        error: '거스름돈으로 받은 기타 잔돈이 이미 쓰여서 되돌릴 수 없어요. (기타 잔돈 ' + (-newMisc) + '฿ 부족)'
      };
    }
    next.miscChange = newMisc;
    return { ok: true, trip: next };
  }

  function deleteExpense(trip, id) {
    var idx = -1;
    for (var i = 0; i < (trip.expenses || []).length; i++) {
      if (trip.expenses[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: '지출 기록을 찾을 수 없어요.' };
    var exp = trip.expenses[idx];
    var rev = reverseExpense(trip, exp);
    if (!rev.ok) return rev;
    var next = rev.trip;
    next.expenses = next.expenses.filter(function (e) { return e.id !== id; });
    return { ok: true, trip: next, expense: exp };
  }

  function updateExpense(trip, id, input) {
    var idx = -1;
    for (var i = 0; i < (trip.expenses || []).length; i++) {
      if (trip.expenses[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: '지출 기록을 찾을 수 없어요.' };
    var old = trip.expenses[idx];
    var rev = reverseExpense(trip, old);
    if (!rev.ok) return rev;
    var merged = {};
    var k;
    for (k in (input || {})) {
      if (Object.prototype.hasOwnProperty.call(input, k)) merged[k] = input[k];
    }
    if (merged.createdAt === undefined || merged.createdAt === null || merged.createdAt === '') {
      merged.createdAt = old.createdAt;
    }
    var v = validateExpenseInput(rev.trip, merged);
    if (!v.ok) return v;
    var n = v.normalized;
    var next = rev.trip;
    for (var j = 0; j < DENOMS.length; j++) {
      var d = DENOMS[j];
      next.bills[d] = (next.bills[d] || 0) - n.billsUsed[d];
    }
    next.miscChange = (next.miscChange || 0) - n.miscUsed + n.change;
    var expense = {
      id: old.id,
      createdAt: n.createdAt,
      title: n.title,
      category: n.category,
      amount: n.amount,
      tip: n.tip,
      billsUsed: n.billsUsed,
      miscUsed: n.miscUsed,
      change: n.change
    };
    next.expenses[idx] = expense;
    return { ok: true, trip: next, expense: expense };
  }

  // ---------------------------------------------------- smart suggestion (DP)

  // Pick bills (+ optional misc change) from the real wallet to pay `due`
  // with the smallest possible change. Exact match is preferred:
  //   1) exact with bills only
  //   2) exact with bills + misc change
  //   3) smallest overpay with bills (change returned to misc)
  // Never uses more bills than the wallet holds.
  function suggestPayment(trip, due) {
    var dueInt = parseStrictInt(due);
    if (dueInt === null || dueInt <= 0) return { ok: false, error: '결제할 금액이 없어요.' };
    var bills = normalizeBills(trip && trip.bills);
    var misc = Math.max(0, parseStrictInt(trip && trip.miscChange) || 0);
    var totalBills = billsValue(bills);
    var maxPayable = totalBills + misc;
    if (maxPayable < dueInt) {
      return { ok: false, reason: 'insufficient', maxPayable: maxPayable, shortBy: dueInt - maxPayable };
    }

    var groups = [];
    var totalUnits = 0;
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      if (bills[d] > 0) {
        groups.push({ d: d, c: bills[d], u: UNIT_OF[d] });
        totalUnits += bills[d] * UNIT_OF[d];
      }
    }
    var limitByOverpay = Math.floor((dueInt + 999) / UNIT);
    var limit = Math.min(totalUnits, Math.max(limitByOverpay, Math.ceil(dueInt / UNIT)));
    var INF = 0x3fffffff;

    // dp[s] = minimum number of bills to make s units; use[g][s] = count of group g used.
    var dp = new Int32Array(limit + 1);
    for (var s0 = 0; s0 <= limit; s0++) dp[s0] = INF;
    dp[0] = 0;
    var use = [];
    for (var gi = 0; gi < groups.length; gi++) {
      var w = groups[gi].u;
      var c = groups[gi].c;
      var ndp = new Int32Array(limit + 1);
      for (var z = 0; z <= limit; z++) ndp[z] = INF;
      var usg = new Int32Array(limit + 1);
      for (var r = 0; r < w && r <= limit; r++) {
        var dqIdx = [];
        var dqVal = [];
        var head = 0;
        var k = 0;
        for (var s = r; s <= limit; s += w, k++) {
          var cur = dp[s];
          var val = cur >= INF ? INF : cur - k;
          while (dqVal.length > head && dqVal[dqVal.length - 1] >= val) {
            dqVal.pop();
            dqIdx.pop();
          }
          if (val < INF) {
            dqIdx.push(k);
            dqVal.push(val);
          }
          while (dqIdx.length > head && dqIdx[head] < k - c) head++;
          if (dqIdx.length > head) {
            var bestK = dqIdx[head];
            ndp[s] = dqVal[head] + k;
            usg[s] = k - bestK;
          }
        }
      }
      dp = ndp;
      use.push(usg);
    }

    function reconstruct(targetUnits) {
      var out = emptyBills();
      var su = targetUnits;
      for (var g = groups.length - 1; g >= 0; g--) {
        var cnt = use[g][su];
        out[groups[g].d] = cnt;
        su -= cnt * groups[g].u;
      }
      return out;
    }

    // 1) exact with bills only
    if (dueInt % UNIT === 0) {
      var uDue = dueInt / UNIT;
      if (uDue <= limit && dp[uDue] < INF) {
        return {
          ok: true,
          billsUsed: reconstruct(uDue),
          miscUsed: 0,
          paid: dueInt,
          change: 0,
          exact: true,
          kind: 'bills-exact'
        };
      }
    }

    // 2) exact with bills + misc change (largest achievable sum below due that fits)
    var hiU = Math.min(limit, Math.floor((dueInt - 1) / UNIT));
    var loU = Math.max(0, Math.ceil((dueInt - misc) / UNIT));
    var bU = -1;
    for (var u = hiU; u >= loU; u--) {
      if (dp[u] < INF) { bU = u; break; }
    }
    if (bU >= 0) {
      var S = bU * UNIT;
      return {
        ok: true,
        billsUsed: reconstruct(bU),
        miscUsed: dueInt - S,
        paid: dueInt,
        change: 0,
        exact: true,
        kind: 'mixed-exact'
      };
    }

    // 3) smallest overpay with bills only
    var startU = Math.floor(dueInt / UNIT) + 1;
    for (var u2 = startU; u2 <= limit; u2++) {
      if (dp[u2] < INF) {
        var S2 = u2 * UNIT;
        return {
          ok: true,
          billsUsed: reconstruct(u2),
          miscUsed: 0,
          paid: S2,
          change: S2 - dueInt,
          exact: false,
          kind: 'overpay'
        };
      }
    }

    return { ok: false, reason: 'insufficient', maxPayable: maxPayable, shortBy: dueInt - maxPayable };
  }

  // ------------------------------------------------------------------ summary

  function summarize(expenses, categoryFilter) {
    var list = Array.isArray(expenses) ? expenses : [];
    if (categoryFilter && categoryFilter !== 'all') {
      list = list.filter(function (e) { return e.category === categoryFilter; });
    }
    var byCategory = {};
    var i;
    for (i = 0; i < CATEGORIES.length; i++) {
      byCategory[CATEGORIES[i].id] = { base: 0, tip: 0, total: 0, count: 0 };
    }
    var base = 0, tip = 0, total = 0;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      var a = parseStrictInt(e.amount) || 0;
      var t = parseStrictInt(e.tip) || 0;
      base += a;
      tip += t;
      total += a + t;
      var cat = byCategory[e.category] ? e.category : 'other';
      byCategory[cat].base += a;
      byCategory[cat].tip += t;
      byCategory[cat].total += a + t;
      byCategory[cat].count += 1;
    }
    return { count: list.length, base: base, tip: tip, total: total, byCategory: byCategory };
  }

  // ----------------------------------------------------------------- sharing

  var SHARE_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function shareInt(n) {
    var v = Math.round(Number(n) || 0);
    var neg = v < 0;
    var s = String(Math.abs(v));
    var out = '';
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 === 0) out += ',';
      out += s.charAt(i);
    }
    return (neg ? '-' : '') + out;
  }
  function shareTHB(n) { return shareInt(n) + '฿'; }
  function shareKrw(thb, rate) {
    return '≈ ' + shareInt((Number(thb) || 0) * (Number(rate) || 0)) + '원';
  }
  function sharePad2(n) { return n < 10 ? '0' + n : '' + n; }
  function shareShortDate(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + sharePad2(d.getHours()) + ':' + sharePad2(d.getMinutes());
  }
  function shareLongDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + SHARE_WEEKDAYS[d.getDay()] + ') ' +
      sharePad2(d.getHours()) + ':' + sharePad2(d.getMinutes());
  }
  function categoryLabel(id) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].id === id) return CATEGORIES[i].label;
    }
    return '기타';
  }
  function shareBills(bills) {
    var parts = [];
    for (var i = 0; i < DENOMS.length; i++) {
      var d = DENOMS[i];
      var c = (bills && bills[d]) || 0;
      if (c > 0) parts.push(d + '฿×' + c);
    }
    return parts.join(' · ');
  }
  function shareTipText(tip) {
    return tip > 0 ? '팁 ' + shareTHB(tip) : '팁 없음';
  }

  // One expense as plain Korean text for KakaoTalk etc.
  function buildExpenseShareText(trip, expense, rate) {
    var e = expense || {};
    var amount = parseStrictInt(e.amount) || 0;
    var tip = parseStrictInt(e.tip) || 0;
    var total = amount + tip;
    var billsUsed = normalizeBills(e.billsUsed);
    var paidBills = billsValue(billsUsed);
    var miscUsed = parseStrictInt(e.miscUsed) || 0;
    var paid = paidBills + miscUsed;
    var change = parseStrictInt(e.change) || 0;
    var lines = [];
    lines.push('[태국 지갑] 지출 1건' + (trip && trip.name ? ' · ' + trip.name : ''));
    lines.push('일시: ' + shareLongDate(typeof e.createdAt === 'number' ? e.createdAt : Date.now()));
    lines.push('카테고리: ' + categoryLabel(e.category));
    var memo = e.title ? String(e.title).trim() : '';
    if (memo) lines.push('메모: ' + memo);
    lines.push('');
    lines.push('합계: ' + shareTHB(total) + ' (' + shareKrw(total, rate) + ')');
    lines.push('본금액 ' + shareTHB(amount) + ' + 팁 ' + shareTHB(tip));
    lines.push('');
    lines.push('낸 지폐: ' + (shareBills(billsUsed) || '없음'));
    lines.push('기타 잔돈으로 냄: ' + shareTHB(miscUsed));
    lines.push('낸 금액: ' + shareTHB(paid));
    lines.push('받은 거스름돈: ' + shareTHB(change));
    return lines.join('\n');
  }

  // Whole trip expense summary as plain Korean text for KakaoTalk etc.
  function buildSummaryShareText(trip, rate) {
    var t = trip || {};
    var expenses = Array.isArray(t.expenses) ? t.expenses.slice() : [];
    expenses.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var sum = summarize(expenses, 'all');
    var left = totalBalance(t);
    var lines = [];
    lines.push('[태국 지갑] ' + (t.name || '여행') + ' 지출 내역');
    if (expenses.length) {
      var oldest = expenses[expenses.length - 1].createdAt || 0;
      var newest = expenses[0].createdAt || 0;
      lines.push('기간: ' + shareShortDate(oldest) + ' ~ ' + shareShortDate(newest) + ' · 지출 ' + sum.count + '건');
    } else {
      lines.push('지출 0건');
    }
    lines.push('');
    lines.push('총 지출: ' + shareTHB(sum.total) + ' (' + shareKrw(sum.total, rate) + ')');
    lines.push('본금액 ' + shareTHB(sum.base) + ' + 팁 ' + shareTHB(sum.tip));
    lines.push('');
    var cats = [];
    for (var i = 0; i < CATEGORIES.length; i++) {
      var bs = sum.byCategory[CATEGORIES[i].id];
      if (bs && bs.total > 0) cats.push({ label: CATEGORIES[i].label, total: bs.total });
    }
    cats.sort(function (a, b) { return b.total - a.total; });
    if (cats.length) {
      lines.push('카테고리별 합계');
      for (var j = 0; j < cats.length; j++) lines.push('· ' + cats[j].label + ' ' + shareTHB(cats[j].total));
      lines.push('');
    }
    lines.push('지출 내역 (최신순)');
    if (!expenses.length) {
      lines.push('· 기록한 지출이 없어요.');
    } else {
      for (var k = 0; k < expenses.length; k++) {
        var e = expenses[k];
        var a = parseStrictInt(e.amount) || 0;
        var tp = parseStrictInt(e.tip) || 0;
        var bits = [shareShortDate(e.createdAt || 0)];
        var memo = e.title ? String(e.title).trim() : '';
        if (memo) bits.push(memo);
        bits.push(categoryLabel(e.category));
        bits.push(shareTHB(a + tp) + ' (' + shareTipText(tp) + ')');
        lines.push((k + 1) + '. ' + bits.join(' · '));
      }
    }
    lines.push('');
    lines.push('남은 잔액: ' + shareTHB(left) + ' (' + shareKrw(left, rate) + ')');
    return lines.join('\n');
  }

  // ------------------------------------------------------- sanitize & backup

  function sanitizeExpense(e) {
    if (!e || typeof e !== 'object') return null;
    var amount = parseStrictInt(e.amount);
    var tip = parseStrictInt(e.tip);
    amount = amount !== null && amount >= 0 ? amount : 0;
    tip = tip !== null && tip >= 0 ? tip : 0;
    if (amount + tip <= 0) return null;
    var miscUsed = parseStrictInt(e.miscUsed);
    var change = parseStrictInt(e.change);
    var sortKey = Number.isFinite(e.createdAt) ? Math.floor(e.createdAt) : Date.now();
    return {
      id: typeof e.id === 'string' && e.id ? e.id : makeId('exp'),
      createdAt: sortKey,
      title: typeof e.title === 'string' ? e.title.slice(0, 80) : '',
      category: CATEGORY_IDS.indexOf(e.category) >= 0 ? e.category : 'other',
      amount: amount,
      tip: tip,
      billsUsed: normalizeBills(e.billsUsed),
      miscUsed: miscUsed !== null && miscUsed >= 0 ? miscUsed : 0,
      change: change !== null && change >= 0 ? change : 0
    };
  }

  function sanitizeIncome(inc) {
    if (!inc || typeof inc !== 'object') return null;
    var bills = normalizeBills(inc.bills);
    var misc = parseStrictInt(inc.misc);
    misc = misc !== null && misc >= 0 ? misc : 0;
    if (billsValue(bills) + misc <= 0) return null;
    var krw = parseStrictInt(inc.krw);
    var rate = parseStrictNumber(inc.rate);
    return {
      id: typeof inc.id === 'string' && inc.id ? inc.id : makeId('inc'),
      createdAt: Number.isFinite(inc.createdAt) ? Math.floor(inc.createdAt) : Date.now(),
      bills: bills,
      misc: misc,
      memo: typeof inc.memo === 'string' ? inc.memo.slice(0, 80) : '',
      krw: krw !== null && krw > 0 ? krw : null,
      rate: rate !== null && rate > 0 ? Math.round(rate * 10000) / 10000 : null
    };
  }

  function sanitizeTrip(t) {
    if (!t || typeof t !== 'object') return null;
    var expenses = [];
    var incomes = [];
    var i;
    if (Array.isArray(t.expenses)) {
      for (i = 0; i < t.expenses.length; i++) {
        var e = sanitizeExpense(t.expenses[i]);
        if (e) expenses.push(e);
      }
    }
    if (Array.isArray(t.incomes)) {
      for (i = 0; i < t.incomes.length; i++) {
        var inc = sanitizeIncome(t.incomes[i]);
        if (inc) incomes.push(inc);
      }
    }
    var misc = parseStrictInt(t.miscChange);
    var name = typeof t.name === 'string' ? t.name.trim() : '';
    return {
      id: typeof t.id === 'string' && t.id ? t.id : makeId('trip'),
      name: (name || '새 여행').slice(0, 24),
      rate: validRateValue(t.rate),
      createdAt: Number.isFinite(t.createdAt) ? Math.floor(t.createdAt) : Date.now(),
      bills: normalizeBills(t.bills),
      miscChange: misc !== null && misc >= 0 ? misc : 0,
      expenses: expenses,
      incomes: incomes
    };
  }

  function sanitizeState(obj) {
    if (!obj || typeof obj !== 'object' || !Array.isArray(obj.trips)) return null;
    var trips = [];
    for (var i = 0; i < obj.trips.length; i++) {
      var t = sanitizeTrip(obj.trips[i]);
      if (t) trips.push(t);
    }
    if (!trips.length) return null;
    var active = trips[0].id;
    for (var j = 0; j < trips.length; j++) {
      if (trips[j].id === obj.activeTripId) { active = obj.activeTripId; break; }
    }
    var s = obj.settings && typeof obj.settings === 'object' ? obj.settings : {};
    var rate = null;
    if (s.rate && typeof s.rate === 'object' && typeof s.rate.krwPerThb === 'number' &&
        isFinite(s.rate.krwPerThb) && s.rate.krwPerThb > 0) {
      rate = {
        krwPerThb: Math.round(s.rate.krwPerThb * 10000) / 10000,
        fetchedAt: typeof s.rate.fetchedAt === 'number' && isFinite(s.rate.fetchedAt) ? s.rate.fetchedAt : null
      };
    }
    return {
      version: 1,
      activeTripId: active,
      settings: { customRate: validRateValue(s.customRate), rate: rate, deductFromMisc: s.deductFromMisc === true },
      trips: trips
    };
  }

  function exportData(state, options) {
    var opts = options || {};
    var data = {
      app: 'pickle-th-wallet',
      version: 1,
      exportedAt: new Date(typeof opts.now === 'number' ? opts.now : Date.now()).toISOString(),
      includesPhotos: !!opts.includePhotos,
      state: clone({
        version: 1,
        activeTripId: state.activeTripId,
        settings: {
          customRate: state.settings ? state.settings.customRate : null,
          rate: state.settings ? state.settings.rate : null,
          deductFromMisc: !!(state.settings && state.settings.deductFromMisc)
        },
        trips: state.trips
      })
    };
    if (opts.includePhotos && opts.photos && typeof opts.photos === 'object') {
      data.photos = clone(opts.photos);
    }
    return data;
  }

  function importData(input) {
    var obj = input;
    if (typeof input === 'string') {
      try { obj = JSON.parse(input); } catch (e) {
        return { ok: false, error: '백업 파일을 읽을 수 없어요. JSON 형식이 올바르지 않아요.' };
      }
    }
    if (!obj || typeof obj !== 'object') {
      return { ok: false, error: '백업 파일을 읽을 수 없어요.' };
    }
    if (obj.app !== 'pickle-th-wallet') {
      return { ok: false, error: 'pickle-th-wallet 백업 파일이 아니에요.' };
    }
    if (!obj.state || !Array.isArray(obj.state.trips) || !obj.state.trips.length) {
      return { ok: false, error: '백업에 여행 데이터가 없어요.' };
    }
    var state = sanitizeState(obj.state);
    if (!state) return { ok: false, error: '백업 내용을 읽을 수 없어요.' };
    var photos = {};
    if (obj.photos && typeof obj.photos === 'object') {
      for (var k in obj.photos) {
        if (Object.prototype.hasOwnProperty.call(obj.photos, k)) {
          var v = obj.photos[k];
          if (typeof k === 'string' && k && typeof v === 'string' && v.indexOf('data:image/') === 0) {
            photos[k] = v;
          }
        }
      }
    }
    return { ok: true, state: state, photos: photos, includesPhotos: !!obj.includesPhotos };
  }

  var Core = {
    DENOMS: DENOMS,
    CATEGORIES: CATEGORIES,
    DEFAULT_RATE: DEFAULT_RATE,
    RATE_URL: RATE_URL,
    STORAGE_KEY: STORAGE_KEY,
    UNIT: UNIT,
    clone: clone,
    makeId: makeId,
    parseStrictInt: parseStrictInt,
    parseStrictNumber: parseStrictNumber,
    validRateValue: validRateValue,
    emptyBills: emptyBills,
    normalizeBills: normalizeBills,
    billsValue: billsValue,
    totalBalance: totalBalance,
    createTrip: createTrip,
    createState: createState,
    getActiveTrip: getActiveTrip,
    findTrip: findTrip,
    addTrip: addTrip,
    updateTrip: updateTrip,
    deleteTrip: deleteTrip,
    setActiveTrip: setActiveTrip,
    setCustomRate: setCustomRate,
    setLiveRate: setLiveRate,
    resolveRate: resolveRate,
    parseUsdRates: parseUsdRates,
    MAX_BILL_COUNT: MAX_BILL_COUNT,
    organizeBill: organizeBill,
    adjustBillFree: adjustBillFree,
    setBillCountFree: setBillCountFree,
    setBillCount: setBillCount,
    updateMiscChange: updateMiscChange,
    setMiscChange: setMiscChange,
    deductFromMiscEnabled: deductFromMiscEnabled,
    setDeductFromMisc: setDeductFromMisc,
    addIncome: addIncome,
    deleteIncome: deleteIncome,
    calcPayment: calcPayment,
    validateExpenseInput: validateExpenseInput,
    addExpense: addExpense,
    reverseExpense: reverseExpense,
    deleteExpense: deleteExpense,
    updateExpense: updateExpense,
    suggestPayment: suggestPayment,
    summarize: summarize,
    categoryLabel: categoryLabel,
    buildExpenseShareText: buildExpenseShareText,
    buildSummaryShareText: buildSummaryShareText,
    sanitizeExpense: sanitizeExpense,
    sanitizeIncome: sanitizeIncome,
    sanitizeTrip: sanitizeTrip,
    sanitizeState: sanitizeState,
    exportData: exportData,
    importData: importData
  };

  root.WalletCore = Core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
