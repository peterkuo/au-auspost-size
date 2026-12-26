'use strict';

const el = id => document.getElementById(id);
const storageKey = 'au-auspost-size.language';
const stateKey = 'au-auspost-size.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  lengthMm: 240,
  widthMm: 165,
  heightMm: 32,
  weightG: 480,
  dimUnit: 'mm',
  weightUnit: 'g',
  service: 'parcel'
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeInput(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeInput(DEFAULT_STATE);
    return normalizeInput(parsed);
  } catch {
    return normalizeInput(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtAud(val) {
  return val == null ? '—' : '$' + val.toFixed(2);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'au-auspost-size', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderSvg(res) {
  const svg = el('fitSvg');
  if (!svg) return;
  const nodes = [];

  // Left half (x: 16..310): Actual Weight vs Cubic Weight gauge up to 6 kg (or 22 kg if heavier)
  const gaugeX = 20;
  const gaugeW = 280;
  const maxScaleKg = Math.max(6, Math.ceil(Math.max(res.actualKg, res.cubicKg) / 2) * 2);
  const scaleMax = Math.min(25, maxScaleKg);

  nodes.push(svgEl('text', { x: gaugeX, y: 24, fill: '#56615a', 'font-size': 11, 'font-weight': 700 }, 'WEIGHT VS CUBIC (kg)'));

  const drawBar = (y, label, valKg, color) => {
    const ratio = Math.min(1, valKg / scaleMax);
    nodes.push(svgEl('text', { x: gaugeX, y: y + 13, fill: '#1f2a24', 'font-size': 11, 'font-weight': 600 }, label));
    nodes.push(svgEl('rect', { x: gaugeX + 64, y, width: gaugeW - 64, height: 18, rx: 4, fill: '#ebe8dd' }));
    nodes.push(svgEl('rect', { x: gaugeX + 64, y, width: Math.max(3, (gaugeW - 64) * ratio), height: 18, rx: 4, fill: color }));
    nodes.push(svgEl('text', {
      x: gaugeX + gaugeW - 4, y: y + 13,
      'text-anchor': 'end', fill: ratio > 0.72 ? '#ffffff' : '#1f2a24', 'font-size': 10.5, 'font-weight': 700
    }, valKg.toFixed(2) + ' kg'));
  };

  drawBar(40, 'Actual', res.actualKg, '#2f5746');
  drawBar(70, 'Cubic', res.cubicKg, res.isCubicHigher ? '#a63429' : '#56615a');

  // 5 kg flat-rate cap vertical marker
  if (scaleMax >= 5) {
    const capX = gaugeX + 64 + (gaugeW - 64) * (5 / scaleMax);
    nodes.push(svgEl('line', {
      x1: capX, y1: 34, x2: capX, y2: 102,
      stroke: '#56615a', 'stroke-width': 1.5, 'stroke-dasharray': '3 3'
    }));
    nodes.push(svgEl('text', {
      x: capX, y: 116, 'text-anchor': 'middle', fill: '#56615a', 'font-size': 10, 'font-weight': 600
    }, '5 kg cap'));
  }

  // Max domestic parcel limit summary text
  const limitText = res.limits.withinParcelMax
    ? 'Within 22 kg / 105 cm / 0.25 m³ max'
    : 'Exceeds max parcel limit!';
  nodes.push(svgEl('text', {
    x: gaugeX, y: 146,
    fill: res.limits.withinParcelMax ? '#2f5746' : '#a63429',
    'font-size': 11, 'font-weight': 600
  }, limitText));

  // Divider
  nodes.push(svgEl('line', { x1: 324, y1: 16, x2: 324, y2: 152, stroke: '#e2dfd4', 'stroke-width': 1 }));

  // Right half (x: 340..624): Footprint fit diagram against target envelope/satchel
  const boxX = 344;
  const boxY = 34;
  const boxW = 272;
  const boxH = 104;
  const { tMm, wMm, lMm } = res.sortedMm;

  let containerW = 510;
  let containerH = 440;
  let containerLabel = 'Max XL Satchel (510 × 440 mm)';
  let reqLong = lMm + tMm;
  let reqShort = wMm + tMm;
  let fitsContainer = false;

  if (res.letter.eligible) {
    if (res.letter.type === 'small-letter') {
      containerW = 240; containerH = 130;
      containerLabel = 'Small Letter (240 × 130 mm)';
    } else {
      containerW = 360; containerH = 260;
      containerLabel = 'Large Letter (360 × 260 mm)';
    }
    reqLong = lMm;
    reqShort = wMm;
    fitsContainer = true;
  } else if (res.bestSatchel) {
    containerW = res.bestSatchel.longMm;
    containerH = res.bestSatchel.shortMm;
    containerLabel = `Satchel ${res.bestSatchel.id} (${containerW} × ${containerH} mm)`;
    reqLong = res.bestSatchel.reqLongMm;
    reqShort = res.bestSatchel.reqShortMm;
    fitsContainer = true;
  }

  nodes.push(svgEl('text', { x: boxX, y: 24, fill: '#56615a', 'font-size': 11, 'font-weight': 700 }, containerLabel.toUpperCase()));

  const maxLong = Math.max(containerW, reqLong, 100);
  const maxShort = Math.max(containerH, reqShort, 80);
  const scale = Math.min(boxW / maxLong, boxH / maxShort);

  const cw = containerW * scale;
  const ch = containerH * scale;
  const cx = boxX + (boxW - cw) / 2;
  const cy = boxY + (boxH - ch) / 2;

  nodes.push(svgEl('rect', {
    x: cx, y: cy, width: cw, height: ch, rx: 4,
    fill: '#fffef9', stroke: '#8f968f', 'stroke-width': 1.5, 'stroke-dasharray': '4 3'
  }));

  const iw = reqLong * scale;
  const ih = reqShort * scale;
  const ix = boxX + (boxW - iw) / 2;
  const iy = boxY + (boxH - ih) / 2;

  nodes.push(svgEl('rect', {
    x: ix, y: iy, width: Math.max(8, iw), height: Math.max(8, ih), rx: 3,
    fill: fitsContainer ? '#2f574626' : '#a6342926',
    stroke: fitsContainer ? '#2f5746' : '#a63429',
    'stroke-width': 2
  }));

  const footprintDesc = res.letter.eligible
    ? `Item ${lMm} × ${wMm} × ${tMm} mm`
    : `Folded footprint ${reqLong} × ${reqShort} mm`;
  nodes.push(svgEl('text', {
    x: boxX + boxW / 2, y: 152, 'text-anchor': 'middle',
    fill: '#1f2a24', 'font-size': 10.5, 'font-weight': 600
  }, footprintDesc));

  svg.replaceChildren(...nodes);
}

function renderTiers(res, t) {
  const tbody = el('tierRows');
  if (!tbody) return;
  const rows = [];

  const makeRow = (name, sub, fitLabel, fitType, parcel, express, isBest) => {
    const tr = document.createElement('tr');
    if (isBest) tr.dataset.best = 'true';

    const tdOpt = document.createElement('td');
    const strong = document.createElement('strong');
    strong.textContent = name;
    tdOpt.append(strong);
    if (sub) {
      const sp = document.createElement('span');
      sp.className = 'tier-sub';
      sp.textContent = sub;
      tdOpt.append(sp);
    }

    const tdFit = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'fit-tag';
    badge.dataset.fit = fitType;
    badge.textContent = fitLabel;
    tdFit.append(badge);

    const tdParcel = document.createElement('td');
    tdParcel.className = 'num';
    tdParcel.textContent = parcel;

    const tdExpress = document.createElement('td');
    tdExpress.className = 'num';
    tdExpress.textContent = express;

    tr.append(tdOpt, tdFit, tdParcel, tdExpress);
    return tr;
  };

  // Letter row
  if (res.letter.eligible) {
    const isBest = res.recommendation.kind === 'small-letter' || res.recommendation.kind === 'large-letter';
    rows.push(makeRow(
      res.letter.label,
      `${res.letter.maxDims} · ${res.letter.tierLabel}`,
      isBest ? t.fitBadgeBest : t.fitBadgeFits,
      isBest ? 'best' : 'fits',
      fmtAud(res.letter.parcelRate),
      t.fitBadgeNA,
      isBest
    ));
  } else {
    rows.push(makeRow(
      'Domestic Letter (Small / Large)',
      'Max 360 × 260 × 20 mm, 500g',
      t.fitBadgeTooBig,
      'no',
      '—',
      '—',
      false
    ));
  }

  // Own packaging row
  const isOwnBest = res.recommendation.kind === 'own';
  if (res.own.status === 'flat-tier') {
    rows.push(makeRow(
      `Own Packaging (${res.own.tier})`,
      `Chargeable ${res.chargeableKg.toFixed(2)} kg (max of actual/cubic)`,
      isOwnBest ? t.fitBadgeBest : t.fitBadgeFits,
      isOwnBest ? 'best' : 'fits',
      fmtAud(res.own.parcel),
      fmtAud(res.own.express),
      isOwnBest
    ));
  } else if (res.own.status === 'zone-rated') {
    rows.push(makeRow(
      'Own Packaging (5–22 kg)',
      `Chargeable ${res.chargeableKg.toFixed(2)} kg · postcode zone`,
      t.fitBadgeOver5,
      'no',
      'From $24.45+',
      'From $32.95+',
      false
    ));
  } else {
    rows.push(makeRow(
      'Own Packaging',
      'Exceeds 22 kg / 105 cm / 0.25 m³',
      t.fitBadgeTooBig,
      'no',
      '—',
      '—',
      false
    ));
  }

  // Prepaid satchels (XS..XL)
  for (const s of res.satchels) {
    const isBest = res.recommendation.kind === 'satchel' && res.recommendation.satchelId === s.id;
    const fitLabel = s.fits
      ? (isBest ? t.fitBadgeBest : t.fitBadgeFits)
      : (s.reason === 'over-5kg' ? t.fitBadgeOver5 : t.fitBadgeTooBig);
    const fitType = s.fits ? (isBest ? 'best' : 'fits') : 'no';
    rows.push(makeRow(
      `Prepaid Satchel ${s.id}`,
      `${s.longMm} × ${s.shortMm} mm · up to 5 kg`,
      fitLabel,
      fitType,
      fmtAud(s.parcel),
      fmtAud(s.express),
      isBest
    ));
  }

  // Best flat-rate mailing box summary row
  if (res.bestBox) {
    rows.push(makeRow(
      `Flat-Rate Box ${res.bestBox.id} (postage)`,
      `${res.bestBox.dimText} + box fee`,
      t.fitBadgeFits,
      'fits',
      fmtAud(res.bestBox.parcelPostage),
      fmtAud(res.bestBox.expressPostage),
      false
    ));
  }

  tbody.replaceChildren(...rows);
}

function render() {
  const t = messages[currentLang()];
  const res = evaluatePackage(state);
  state = res.config;

  // Hero card
  const pill = el('statusPill');
  const statusMap = {
    'letter': t.statusLetter,
    'satchel-save': t.statusSatchelSave,
    'cubic-bump': t.statusCubicBump,
    'ok': t.statusOk,
    'zone': t.statusZone,
    'over': t.statusOver
  };
  pill.dataset.status = res.recommendation.status;
  pill.textContent = statusMap[res.recommendation.status] || t.statusOk;

  el('bestOptionTitle').textContent = res.recommendation.title;
  el('parcelPrice').textContent = res.recommendation.kind === 'zone'
    ? 'Zone $24.45+'
    : fmtAud(res.recommendation.parcelCost);
  el('expressPrice').textContent = res.recommendation.kind === 'zone'
    ? 'Zone $32.95+'
    : (res.recommendation.expressCost != null ? fmtAud(res.recommendation.expressCost) : '—');

  for (const box of document.querySelectorAll('.rate-box')) {
    box.dataset.active = String(box.dataset.svc === state.service);
  }

  // Hero tip
  let tip = '';
  if (!res.limits.withinParcelMax && !res.bestSatchel && !res.letter.eligible) {
    tip = t.overLimitDetail;
  } else if (res.cubicSavings) {
    tip = res.cubicSavings.mode === 'amount'
      ? t.savingTipAmount.replace('{id}', res.cubicSavings.satchelId).replace('{amt}', res.cubicSavings.amount.toFixed(2))
      : t.savingTipZone.replace('{id}', res.cubicSavings.satchelId).replace('{cubic}', res.cubicKg.toFixed(2));
  } else if (res.letter.eligible && state.service === 'parcel' && res.bestParcelRate != null) {
    tip = t.letterFallbackNote.replace('{label}', res.bestParcelLabel).replace('{cost}', fmtAud(res.bestParcelRate));
  } else if (res.recommendation.kind === 'zone') {
    tip = t.zoneDetailNote.replace('{kg}', res.chargeableKg.toFixed(2));
  } else if (res.bestBox) {
    tip = `Also fits AusPost ${res.bestBox.id} Flat-Rate Box (${res.bestBox.dimText}; postage ${fmtAud(res.bestBox[state.service === 'express' ? 'expressPostage' : 'parcelPostage'])} + box).`;
  }
  el('heroTip').textContent = tip;

  // Active states
  for (const btn of document.querySelectorAll('[data-dim-unit]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.dimUnit === state.dimUnit));
  }
  for (const btn of document.querySelectorAll('[data-weight-unit]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.weightUnit === state.weightUnit));
  }
  for (const btn of document.querySelectorAll('[data-service]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.service === state.service));
  }
  for (const btn of document.querySelectorAll('[data-preset]')) {
    const p = PRESETS[btn.dataset.preset];
    const match = p && p.lengthMm === state.lengthMm && p.widthMm === state.widthMm &&
      p.heightMm === state.heightMm && p.weightG === state.weightG;
    btn.setAttribute('aria-pressed', String(Boolean(match)));
  }

  // Sync inputs cleanly
  const syncNum = (id, val) => {
    const inp = el(id);
    if (document.activeElement !== inp) inp.value = String(val);
  };
  if (state.dimUnit === 'cm') {
    syncNum('dimL', +(state.lengthMm / 10).toFixed(1));
    syncNum('dimW', +(state.widthMm / 10).toFixed(1));
    syncNum('dimH', +(state.heightMm / 10).toFixed(1));
    for (const id of ['dimL', 'dimW', 'dimH']) el(id).step = '0.5';
  } else {
    syncNum('dimL', state.lengthMm);
    syncNum('dimW', state.widthMm);
    syncNum('dimH', state.heightMm);
    for (const id of ['dimL', 'dimW', 'dimH']) el(id).step = '1';
  }

  if (state.weightUnit === 'kg') {
    syncNum('weight', +(state.weightG / 1000).toFixed(2));
    el('weight').step = '0.1';
    el('weightDown').textContent = '−0.2';
    el('weightUp').textContent = '+0.2';
  } else {
    syncNum('weight', state.weightG);
    el('weight').step = '10';
    el('weightDown').textContent = '−100';
    el('weightUp').textContent = '+100';
  }

  // Breakdown metrics
  el('bdActual').textContent = res.actualKg.toFixed(2) + ' kg';
  el('bdCubic').textContent = res.cubicKg.toFixed(2) + ' kg';
  el('bdChargeable').textContent = res.chargeableKg.toFixed(2) + ' kg';
  el('bdVolume').textContent = res.volumeM3.toFixed(3) + ' m³';

  renderSvg(res);
  renderTiers(res, t);
}

// Event wiring
for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    state = normalizeInput({ ...state, ...p });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-dim-unit]')) {
  btn.onclick = () => {
    state = normalizeInput({ ...state, dimUnit: btn.dataset.dimUnit });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-weight-unit]')) {
  btn.onclick = () => {
    state = normalizeInput({ ...state, weightUnit: btn.dataset.weightUnit });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-service]')) {
  btn.onclick = () => {
    state = normalizeInput({ ...state, service: btn.dataset.service });
    saveState();
    render();
  };
}

function wireDim(id, field) {
  const inp = el(id);
  inp.oninput = () => {
    const v = Number(inp.value);
    if (!Number.isFinite(v) || v <= 0) return;
    const mm = state.dimUnit === 'cm' ? Math.round(v * 10) : Math.round(v);
    state = normalizeInput({ ...state, [field]: mm });
    saveState();
    render();
  };
  inp.onblur = () => render();
}
wireDim('dimL', 'lengthMm');
wireDim('dimW', 'widthMm');
wireDim('dimH', 'heightMm');

function updateWeightG(nextG) {
  state = normalizeInput({ ...state, weightG: nextG });
  saveState();
  render();
}

el('weightDown').onclick = () => {
  const delta = state.weightUnit === 'kg' ? 200 : 100;
  updateWeightG(Math.max(10, state.weightG - delta));
};
el('weightUp').onclick = () => {
  const delta = state.weightUnit === 'kg' ? 200 : 100;
  updateWeightG(Math.min(50000, state.weightG + delta));
};
el('weight').oninput = () => {
  const v = Number(el('weight').value);
  if (!Number.isFinite(v) || v <= 0) return;
  const g = state.weightUnit === 'kg' ? Math.round(v * 1000) : Math.round(v);
  updateWeightG(g);
};
el('weight').onblur = () => render();

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const res = evaluatePackage(state);
  const parcelStr = res.recommendation.kind === 'zone' ? 'Zone $24.45+' : fmtAud(res.recommendation.parcelCost);
  const expressStr = res.recommendation.kind === 'zone' ? 'Zone $32.95+' : fmtAud(res.recommendation.expressCost);
  const text = t.summaryTemplate
    .replace('{dims}', `${state.lengthMm}×${state.widthMm}×${state.heightMm}`)
    .replace('{weight}', String(state.weightG))
    .replace('{cubic}', res.cubicKg.toFixed(2))
    .replace('{actual}', res.actualKg.toFixed(2))
    .replace('{best}', res.recommendation.title)
    .replace('{parcel}', parcelStr)
    .replace('{express}', expressStr);
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeInput(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeInput(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

// Global keyboard shortcut '?' to open Help when not typing in an input
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

// Global error boundary fallback
window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
