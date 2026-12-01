import { COLORS, ICONS, EXERCISE_TYPES, dateKey, parseDate, habitStart, scheduled, isDone, exerciseType, numberValue, textValue, parseQuantity, recordExercise, recordNumber, recordText, removeCompletion, assertKindChange, progress, monthRows, createCategory, createInitialState, validateState } from './core.mjs';
import { renderHabitHistory } from './history.mjs';

// Keep the existing key so the redesign preserves all saved habits and progress.
const KEY = 'a-poquitos.cuaderno';
const $ = selector => document.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const fmt = (key, options) => new Intl.DateTimeFormat('es-ES', options).format(parseDate(key));
const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const days = [{ id: 1, short: 'L', name: 'lunes' }, { id: 2, short: 'M', name: 'martes' }, { id: 3, short: 'X', name: 'miércoles' }, { id: 4, short: 'J', name: 'jueves' }, { id: 5, short: 'V', name: 'viernes' }, { id: 6, short: 'S', name: 'sábado' }, { id: 0, short: 'D', name: 'domingo' }];
const iconNames = ['Hoja', 'Agua', 'Libro', 'Sol', 'Luna', 'Corazón', 'Paseo', 'Casa', 'Ejercicio', 'Pincel', 'Belleza', 'Paleta de arte'];
const categoryTones = ['#836345', '#9c7163', '#a28c68', '#766555', '#a18270', '#8e7460', '#ad927c', '#786956'];
const iconPaths = {
  leaf: '<path d="M19 4C8 3 3 8 6 15c7 4 14-1 13-11Z"/><path d="m4 21 11-12"/>',
  water: '<path d="M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  book: '<path d="M12 6C8 3 4 4 3 5v15c3-2 6-1 9 1 3-2 6-3 9-1V5c-1-1-5-2-9 1Zm0 0v15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z"/><path d="M17 3v4m-2-2h4"/>',
  heart: '<path d="M20 5c-3-3-7-1-8 1-1-2-5-4-8-1-4 4 1 10 8 15 7-5 12-11 8-15Z"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m7 11 4-4 4 3 4 1M11 7l-1 7-4 6m4-6 5 2 2 5"/>',
  exercise: '<path d="M7 8v8m10-8v8M4 10v4m16-4v4M7 12h10M4 8h3v8H4V8Zm13 0h3v8h-3V8Z"/>',
  brush: '<path d="m13 7 4 4M8 12l9-9a2.1 2.1 0 0 1 3 3l-9 9-3-3Z"/><path d="M8 12c-3 0-5 2-4 5 0 1-1 3-2 3 4 1 8 0 9-5"/>',
  beauty: '<path d="M8 13h8v8H8zM9 13V6l6-3v10M9 8h6M7 21h10"/>',
  art: '<path d="M12 3a9 9 0 1 0 0 18h1a2.5 2.5 0 0 0 2-4c-.5-.8 0-2 1-2h1a4 4 0 0 0 4-4c0-5-4-8-9-8Z"/><circle cx="7" cy="10" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="16" cy="8" r="1"/>',
  home: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
  today: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16m-12 5 3 3 5-6"/>',
  habits: '<rect x="5" y="3" width="15" height="18" rx="1"/><path d="M9 3v18M3 7h4m-4 5h4m-4 5h4m5-9h5m-5 4h5m-5 4h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m4 0v10m5-10v10M3 16h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12 4 4L19 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>', edit: '<path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-4L4 15v5Z"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>', upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>', settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>'
};
function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.leaf}</svg>`;
}
const newNotebook = () => createInitialState(dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12)));
let state;
let storageError = '';
try { const stored = localStorage.getItem(KEY); state = stored ? validateState(JSON.parse(stored)) : newNotebook(); }
catch { state = newNotebook(); storageError = 'No se han podido leer los datos guardados. Importa una copia desde Opciones.'; }
let view = 'today';
let calendarDate = parseDate(dateKey());
const collapsed = new Set();
let installPrompt;
let toastTimer;
let pendingImport;
let detailContext;
let matrixObserver;
const formatNumber = value => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 }).format(value);
const editableNumber = value => String(value).replace('.', ',');
const kindOf = habit => habit.kind || 'check';
document.body.classList.toggle('mobile-preview', new URLSearchParams(location.search).get('vista') === 'movil');

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3000);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageError = ''; return true; }
  catch { storageError = 'No se pueden guardar los cambios. Exporta una copia desde Opciones.'; toast(storageError); return false; }
}
function nav() {
  return [['today', 'today', 'Hoy'], ['habits', 'habits', 'Hábitos'], ['calendar', 'calendar', 'Mes']].map(([key, glyph, label]) => `<button class="nav-item ${view === key ? 'active' : ''}" data-action="view" data-view="${key}" ${view === key ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></button>`).join('');
}
function render() {
  matrixObserver?.disconnect();
  const titles = { today: 'Hoy', habits: 'Hábitos', calendar: 'Mes' };
  $('#app').classList.toggle('calendar-view', view === 'calendar');
  $('#app').innerHTML = `
    <aside class="sidebar"><nav class="desktop-nav" aria-label="Principal">${nav()}</nav><button class="new-sidebar" data-action="new">${icon('plus')} Añadir hábito</button><button class="sidebar-settings" data-action="settings">${icon('settings')} Opciones</button></aside>
    <div class="notebook"><header class="topbar"><h1>${titles[view]}</h1><div class="topbar-actions"><button class="preview-toggle icon-button" data-action="preview" aria-label="Cambiar entre vista móvil y escritorio" title="Cambiar vista">${icon('phone')}</button><button class="icon-button" data-action="new" aria-label="Añadir hábito">${icon('plus')}</button><button class="icon-button" data-action="settings" aria-label="Opciones">${icon('more')}</button></div></header>
      ${storageError ? `<div class="storage-warning" role="alert">${esc(storageError)} <button data-action="settings">Opciones</button></div>` : ''}
      <main id="main-content">${view === 'today' ? renderToday() : view === 'habits' ? renderHabits() : renderCalendar()}</main>
    </div><nav class="mobile-nav" aria-label="Principal">${nav()}</nav>`;
  document.title = view === 'habits' ? 'Hábitos' : `${titles[view]} · Hábitos`;
  if (view === 'calendar' && $('.matrix-scroll')) {
    matrixObserver = new ResizeObserver(fitMonth);
    matrixObserver.observe($('.matrix-scroll'));
    fitMonth();
  }
}
function fitMonth() {
  const wrapper = $('.matrix-scroll'), table = $('.habit-matrix');
  if (!wrapper || !table) return;
  const rows = table.tBodies[0].rows.length;
  // Reserve the horizontal scrollbar and each row's bottom border.
  const rowSize = Math.max(3, Math.floor(((wrapper.clientHeight - table.tHead.offsetHeight - 12) / rows - 1) * 100) / 100);
  wrapper.style.setProperty('--row-size', `${rowSize}px`);
}
function renderToday() {
  const today = dateKey();
  const habits = state.habits.filter(h => scheduled(h, today));
  return `<section class="daily-habits"><div class="habit-grid" aria-label="Hábitos de hoy">${habits.length ? habits.map(h => habitTile(h, 'today', today)).join('') : '<p class="empty-state">Sin hábitos.</p>'}</div></section>${renderDailyProgress()}`;
}
function renderHabits() {
  return `<div class="manage-list">${state.groups.map((group, index) => {
    const habits = state.habits.filter(h => h.group === group.id);
    if (!habits.length) return '';
    const closed = collapsed.has(group.id);
    return `<section class="habit-group" style="--category-color:${categoryTones[index % categoryTones.length]}"><button class="group-heading" data-action="collapse" data-id="${esc(group.id)}" aria-expanded="${!closed}"><span>${esc(group.name)}</span><span class="group-count">${habits.length}</span>${icon('down', closed ? 'rotated' : '')}</button><div class="habit-grid" ${closed ? 'hidden' : ''}>${habits.map(h => habitTile(h, 'manage', dateKey())).join('')}</div></section>`;
  }).join('') || '<p class="empty-state">Sin hábitos.</p>'}</div>`;
}
function recordBadge(habit, key) {
  if (habit.kind === 'exercise') return exerciseType(state, habit.id, key)?.short || '';
  if (habit.kind === 'number' && typeof numberValue(state, habit.id, key) === 'number') return new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(numberValue(state, habit.id, key));
  if (habit.kind === 'text' && textValue(state, habit.id, key)) return isDone(state, habit.id, key) ? '✓' : '…';
  return '';
}
function recordDescription(habit, key) {
  if (habit.kind === 'exercise') return exerciseType(state, habit.id, key)?.name || '';
  if (habit.kind === 'number' && typeof numberValue(state, habit.id, key) === 'number') return `${formatNumber(numberValue(state, habit.id, key))} ${habit.unit}`;
  if (habit.kind === 'text') return textValue(state, habit.id, key)?.text || '';
  return '';
}
function habitTile(habit, mode, key) {
  const managing = mode === 'manage';
  const done = !managing && isDone(state, habit.id, key);
  const badge = recordBadge(habit, key), description = recordDescription(habit, key);
  const categoryIndex = Math.max(0, state.groups.findIndex(g => g.id === habit.group));
  const label = `${habit.name}${description ? ': ' + description : ''}`;
  return `<button class="habit-tile ${done ? 'checked' : ''} ${badge ? 'has-exercise-type' : ''}" style="--category-color:${categoryTones[categoryIndex % categoryTones.length]}" data-action="${managing ? 'detail' : 'complete'}" data-id="${esc(habit.id)}" ${managing ? '' : `data-date="${key}" aria-pressed="${done}"`} aria-label="${managing ? 'Ver historial de' : habit.kind ? 'Registrar' : done ? 'Desmarcar' : 'Completar'} ${esc(label)}" title="${esc(label)}"><span class="tile-symbol">${icon(habit.icon)}${badge ? `<span class="exercise-initials">${esc(badge)}</span>` : ''}</span></button>`;
}
function renderDailyProgress() {
  const { done, total } = progress(state, dateKey());
  const percent = total ? Math.round(done / total * 100) : 0;
  return `<section class="daily-progress" aria-label="Progreso de hoy"><div class="progress-ring" style="--progress:${percent}%" role="progressbar" aria-label="Hábitos de hoy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-valuetext="${done} de ${total} hábitos completados"><div class="progress-core"><span class="ring-done">${done}<span class="ring-total"> / ${total}</span></span></div></div></section>`;
}
function renderCalendar() {
  const habits = state.habits, rows = monthRows(calendarDate.getFullYear(), calendarDate.getMonth()), today = dateKey();
  const monthLabel = `${cap(fmt(dateKey(calendarDate), { month: 'long' }))} ${calendarDate.getFullYear()}`;
  return `<div class="calendar-toolbar"><button class="icon-button" data-action="month" data-delta="-1" aria-label="Mes anterior">${icon('left')}</button><h2>${monthLabel}</h2><button class="icon-button" data-action="month" data-delta="1" aria-label="Mes siguiente">${icon('right')}</button><button class="text-button month-today" data-action="month-today">Este mes</button></div>
    ${habits.length ? `<div class="matrix-scroll" role="region" aria-label="Registro mensual de hábitos" tabindex="0"><table class="habit-matrix" style="--habit-count:${habits.length}"><caption class="sr-only">${monthLabel}. Días en filas y hábitos en columnas.</caption><colgroup><col class="day-column">${habits.map(() => '<col class="habit-column">').join('')}</colgroup><thead><tr><th class="day-heading" scope="col">Día</th>${habits.map(h => `<th scope="col" class="habit-column-heading"><button class="column-detail" data-action="detail" data-id="${esc(h.id)}" aria-label="Ver historial de ${esc(h.name)}" title="${esc(h.name)}">${icon(h.icon)}</button></th>`).join('')}</tr></thead><tbody>${rows.map(key => `<tr class="${key === today ? 'today-row' : ''}"><th scope="row" class="day-number" ${key === today ? 'aria-current="date"' : ''}>${parseDate(key).getDate()}</th>${habits.map(h => {
      const active = scheduled(h, key), done = isDone(state, h.id, key), badge = active ? recordBadge(h, key) : '', description = recordDescription(h, key);
      return `<td><button class="matrix-toggle ${done && active ? 'checked' : ''} ${!active ? 'unscheduled' : ''} ${badge ? 'has-value' : ''}" data-action="complete" data-id="${esc(h.id)}" data-date="${key}" ${!active || key > today ? 'disabled' : ''} aria-label="${fmt(key, { day: 'numeric', month: 'long' })}, ${esc(h.name)}: ${!active ? 'no programado' : done ? 'completado' : 'pendiente'}${description ? ', ' + esc(description) : ''}" aria-pressed="${active && done}"><span class="matrix-square" aria-hidden="true">${esc(badge)}</span></button></td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty-state">Sin hábitos.</p>'}`;
}
function dialog(content, className = '') {
  const el = $('#editor'); el.className = className; el.innerHTML = content;
  if (!el.open) el.showModal();
}
const closeButton = () => `<button type="button" class="icon-button dialog-close" data-action="close" aria-label="Cerrar">${icon('close')}</button>`;
function showHabitEditor(id) {
  const h = state.habits.find(h => h.id === id), selectedKind = h ? kindOf(h) : 'check';
  const selectedGroup = h?.group || state.groups[0]?.id || '__new__';
  const currentMonthStart = `${dateKey().slice(0,7)}-01`, shownMonthStart = `${dateKey(calendarDate).slice(0,7)}-01`;
  const defaultStart = view === 'calendar' && shownMonthStart < currentMonthStart ? shownMonthStart : currentMonthStart;
  dialog(`<form id="habit-form" data-id="${esc(id || '')}"><div class="dialog-header">${closeButton()}<h2 id="dialog-title">${h ? 'Editar hábito' : 'Añadir hábito'}</h2></div><div class="form-body">
    <label class="field">Hábito<input name="name" maxlength="80" value="${esc(h?.name || '')}" required autofocus></label>
    <label class="field">Tipo de registro<span class="select-wrap"><select id="habit-kind" name="kind" aria-label="Tipo de registro">${[['check','Marcar como hecho'],['number','Cantidad y objetivo'],['text','Texto y completar'],['exercise','Tipo de ejercicio']].map(([kind,label]) => `<option value="${kind}" ${selectedKind === kind ? 'selected' : ''}>${label}</option>`).join('')}</select>${icon('down')}</span></label>
    <div id="number-config" ${selectedKind === 'number' ? '' : 'hidden'}><label class="field">Objetivo<input name="target" inputmode="decimal" value="${h?.kind === 'number' ? editableNumber(h.target) : ''}" placeholder="4" ${selectedKind === 'number' ? 'required' : ''}></label><label class="field">Condición<span class="select-wrap"><select name="comparison" aria-label="Condición"><option value="at-least" ${h?.comparison !== 'at-most' ? 'selected' : ''}>Al menos (≥)</option><option value="at-most" ${h?.comparison === 'at-most' ? 'selected' : ''}>Como máximo (≤)</option></select>${icon('down')}</span></label><label class="field">Unidad<input name="unit" maxlength="30" value="${esc(h?.unit || 'horas')}" ${selectedKind === 'number' ? 'required' : ''}></label></div>
    <label class="field">Nota <span>(opcional)</span><input name="note" maxlength="160" value="${esc(h?.note || '')}"></label>
    <label class="field">Categoría<span class="select-wrap"><select name="group" id="habit-category" aria-label="Categoría" required>${state.groups.map(g => `<option value="${esc(g.id)}" ${selectedGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}<option value="__new__" ${selectedGroup === '__new__' ? 'selected' : ''}>+ Nueva categoría</option></select>${icon('down')}</span></label>
    <label class="field" id="new-category-field" ${selectedGroup === '__new__' ? '' : 'hidden'}>Nueva categoría<input name="newGroup" maxlength="60" ${selectedGroup === '__new__' ? 'required' : ''}></label>
    <label class="field">Fecha de inicio<input type="date" name="start" value="${h ? habitStart(h) : defaultStart}" max="${dateKey()}" required></label>
    <fieldset><legend>Días</legend><div class="day-picker">${days.map(d => `<label><input class="sr-only" type="checkbox" name="days" value="${d.id}" ${(h?.days || [0,1,2,3,4,5,6]).includes(d.id) ? 'checked' : ''}><span>${d.short}<span class="sr-only"> ${d.name}</span></span></label>`).join('')}</div></fieldset>
    <fieldset id="habit-symbols" ${selectedKind === 'exercise' ? 'hidden' : ''}><legend>Símbolo</legend><div class="symbol-picker">${ICONS.map((name,i) => `<label><input class="sr-only" type="radio" name="icon" value="${name}" ${(h?.icon || 'leaf') === name ? 'checked' : ''}><span aria-label="${iconNames[i]}">${icon(name)}</span></label>`).join('')}</div></fieldset><p id="form-error" class="form-error" role="alert"></p></div><div class="dialog-footer">${h ? `<button type="button" class="danger-text" data-action="delete" data-id="${esc(h.id)}">Eliminar</button>` : '<button type="button" class="text-button" data-action="close">Cancelar</button>'}<button class="primary-button" type="submit">Guardar</button></div></form>`);
}
function showDetail(id, key = dateKey(), tab = 'record', reuse = false) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return;
  parseDate(key);
  if (!reuse || detailContext?.id !== id) {
    const scroller = $('.matrix-scroll');
    detailContext = { id, key, tab, month: new Date(parseDate(key).getFullYear(), parseDate(key).getMonth(), 1, 12), position: scroller ? { left: scroller.scrollLeft, top: scroller.scrollTop } : null };
  } else { detailContext.key = key; detailContext.tab = tab; }
  dialog(`<div class="dialog-header detail-header"><button class="icon-button detail-edit" data-action="edit" data-id="${esc(id)}" aria-label="Editar ${esc(habit.name)}">${icon('edit')}</button>${closeButton()}<h2 id="dialog-title">${esc(habit.name)}</h2></div><div class="detail-tabs"><button data-action="detail-tab" data-tab="record" aria-pressed="${tab === 'record'}">Registrar</button><button data-action="detail-tab" data-tab="history" aria-pressed="${tab === 'history'}">Historial</button></div><div class="detail-content">${tab === 'history' ? renderHabitHistory(state, habit, detailContext.month) : renderRecord(habit, key)}</div>`, 'habit-detail');
}
function renderRecord(habit, key) {
  const kind = kindOf(habit), done = isDone(state, habit.id, key);
  const amount = numberValue(state, habit.id, key), text = textValue(state, habit.id, key), exercise = exerciseType(state, habit.id, key);
  const canRecord = key <= dateKey() && scheduled(habit, key);
  const hasRecord = state.entries[key]?.includes(habit.id) || typeof amount === 'number' || !!text || !!exercise;
  let fields = '';
  if (kind === 'number') fields = `<p class="record-goal">${habit.comparison === 'at-most' ? 'Como máximo' : 'Al menos'} ${formatNumber(habit.target)} ${esc(habit.unit)}</p><label class="field">Cantidad (${esc(habit.unit)})<input id="daily-value" name="amount" inputmode="decimal" value="${typeof amount === 'number' ? editableNumber(amount) : ''}" placeholder="0" required autofocus></label>${typeof amount === 'number' ? `<p class="record-state ${done ? 'done' : ''}">${done ? 'Objetivo alcanzado' : 'Objetivo pendiente'}</p>` : ''}`;
  else if (kind === 'text') fields = `<label class="field">Entrega del día<textarea name="phrase" maxlength="500" rows="3" required autofocus>${esc(text?.text || '')}</textarea></label><label class="done-setting"><input type="checkbox" name="done" ${done ? 'checked' : ''}> Completado</label>`;
  else if (kind === 'exercise') fields = `<fieldset class="exercise-types"><legend class="sr-only">Tipo de ejercicio</legend>${EXERCISE_TYPES.map((option,i) => `<label class="exercise-option"><input class="sr-only" type="radio" name="exerciseType" aria-label="${option.name}" value="${option.id}" ${exercise?.id === option.id ? 'checked' : ''} ${exercise?.id === option.id || (!exercise && i === 0) ? 'autofocus' : ''} required><span class="exercise-option-content"><span>${option.name}</span><span class="exercise-type-code">${option.short}</span></span></label>`).join('')}</fieldset>`;
  else fields = `<label class="done-setting"><input type="checkbox" name="done" ${done ? 'checked' : ''}> Completado</label>`;
  return `<label class="field detail-date-field">Día<input type="date" id="detail-date" value="${key}" min="${habitStart(habit)}" max="${dateKey()}"></label>${canRecord ? `<form id="record-form" data-id="${esc(habit.id)}" data-date="${key}"><div class="record-body">${fields}<p id="form-error" class="form-error" role="alert"></p></div><div class="dialog-footer">${hasRecord ? `<button type="button" class="danger-text" data-action="clear-record" data-id="${esc(habit.id)}" data-date="${key}">${kind === 'exercise' || kind === 'check' ? 'Desmarcar' : 'Borrar registro'}</button>` : '<button type="button" class="text-button" data-action="close">Cancelar</button>'}<button type="submit" class="primary-button">Guardar</button></div></form>` : '<p class="empty-state">No programado para este día.</p>'}`;
}
function finishRecord() {
  const context = detailContext;
  detailContext = undefined;
  $('#editor').close(); save(); render();
  const scroller = $('.matrix-scroll');
  if (scroller && context?.position) { scroller.scrollLeft = context.position.left; scroller.scrollTop = context.position.top; }
  if (context) [...document.querySelectorAll('[data-id]')].find(el => el.dataset.id === context.id && (!el.dataset.date || el.dataset.date === context.key) && el.matches('.habit-tile,.matrix-toggle'))?.focus({ preventScroll: true });
}
function toggleComplete(id, key) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit || key > dateKey() || !scheduled(habit, key)) return;
  if (habit.kind) { showDetail(id, key); return; }
  const scroller = $('.matrix-scroll'), position = scroller ? scroller.scrollLeft : null;
  if (isDone(state,id,key)) removeCompletion(state,id,key);
  else state.entries[key] = [...new Set([...(state.entries[key] || []), id])];
  save(); render();
  if (position !== null && $('.matrix-scroll')) $('.matrix-scroll').scrollLeft = position;
  [...document.querySelectorAll('[data-action="complete"]')].find(el => el.dataset.id === id && el.dataset.date === key)?.focus({ preventScroll: true });
}
function showGroups() {
  dialog(`<form id="groups-form"><div class="dialog-header">${closeButton()}<h2 id="dialog-title">Categorías</h2></div><div class="form-body">${state.groups.map(g => `<label class="field category-edit"><span class="sr-only">Nombre de categoría</span><input name="${esc(g.id)}" aria-label="Nombre de ${esc(g.name)}" value="${esc(g.name)}" maxlength="60" required><span class="category-size">${state.habits.filter(h => h.group === g.id).length}</span></label>`).join('')}<label class="field new-category-label">Nueva categoría<input name="newCategory" maxlength="60"></label><p id="form-error" class="form-error" role="alert"></p></div><div class="dialog-footer"><button type="button" class="text-button" data-action="close">Cancelar</button><button class="primary-button" type="submit">Guardar</button></div></form>`);
}
function showSettings() {
  dialog(`<div class="dialog-header">${closeButton()}<h2 id="dialog-title">Opciones</h2></div><div class="settings-body"><p class="storage-note">Los datos se guardan únicamente en este navegador.</p><button class="settings-option" data-action="groups">${icon('settings')} Categorías</button><button class="settings-option" data-action="export">${icon('download')} Exportar copia</button><label class="settings-option import-option">${icon('upload')} Importar copia<input type="file" id="import-file" accept=".json,application/json" class="sr-only"></label><button class="settings-option" data-action="preview">${icon('phone')} ${document.body.classList.contains('mobile-preview') ? 'Vista de escritorio' : 'Vista móvil'}</button>${installPrompt ? `<button class="settings-option" data-action="install">${icon('plus')} Instalar aplicación</button>` : ''}</div><div class="dialog-footer"><span></span><button class="primary-button" data-action="close">Cerrar</button></div>`);
}
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action,id,date,delta } = button.dataset;
  if (action === 'view') { view = button.dataset.view; render(); window.scrollTo({ top: 0 }); }
  if (action === 'new') { if (state.habits.length >= 200) toast('Puedes crear hasta 200 hábitos.'); else showHabitEditor(); }
  if (action === 'edit') showHabitEditor(id);
  if (action === 'close') { $('#editor').close(); detailContext = undefined; }
  if (action === 'collapse') { collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id); render(); }
  if (action === 'complete') toggleComplete(id,date);
  if (action === 'detail') showDetail(id,date || dateKey(),'history');
  if (action === 'detail-tab' && detailContext) showDetail(detailContext.id,detailContext.key,button.dataset.tab,true);
  if (action === 'detail-date') showDetail(id,date,'record',true);
  if (action === 'history-month' && detailContext) { detailContext.month = new Date(detailContext.month.getFullYear(), detailContext.month.getMonth() + Number(delta), 1, 12); showDetail(detailContext.id,detailContext.key,'history',true); }
  if (action === 'clear-record') { removeCompletion(state,id,date); finishRecord(); }
  if (action === 'month') { calendarDate = new Date(calendarDate.getFullYear(),calendarDate.getMonth() + Number(delta),1,12); render(); }
  if (action === 'month-today') { calendarDate = parseDate(dateKey()); render(); }
  if (action === 'settings') showSettings();
  if (action === 'groups') showGroups();
  if (action === 'preview') { document.body.classList.toggle('mobile-preview'); const url = new URL(location.href); document.body.classList.contains('mobile-preview') ? url.searchParams.set('vista','movil') : url.searchParams.delete('vista'); history.replaceState(null,'',url); $('#editor').close(); render(); }
  if (action === 'delete') {
    const habit = state.habits.find(h => h.id === id);
    dialog(`<div class="dialog-header">${closeButton()}<h2 id="dialog-title">Eliminar hábito</h2><p>Se eliminarán «${esc(habit.name)}» y sus registros. Esta acción no se puede deshacer.</p></div><div class="dialog-footer"><button class="text-button" data-action="edit" data-id="${esc(id)}">Cancelar</button><button class="danger-button" data-action="confirm-delete" data-id="${esc(id)}">Eliminar</button></div>`);
  }
  if (action === 'confirm-delete') {
    state.habits = state.habits.filter(h => h.id !== id);
    const keys = new Set([...Object.keys(state.entries), ...Object.keys(state.numberLogs), ...Object.keys(state.textLogs), ...Object.keys(state.exerciseLogs)]);
    for (const key of keys) removeCompletion(state,id,key);
    const saved = save(); $('#editor').close(); render(); if (saved) toast('Hábito eliminado.');
  }
  if (action === 'export') { const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})); const link = document.createElement('a'); link.href = url; link.download = `habitos-${dateKey()}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000); }
  if (action === 'confirm-import' && pendingImport) { state = pendingImport; pendingImport = null; const saved = save(); $('#editor').close(); render(); if (saved) toast('Copia importada.'); }
  if (action === 'install' && installPrompt) { await installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; showSettings(); }
});
document.addEventListener('submit', event => {
  if (!['habit-form','groups-form','record-form'].includes(event.target.id)) return;
  event.preventDefault();
  const form = event.target, data = new FormData(form);
  try {
    if (form.id === 'record-form') {
      const id = form.dataset.id, key = form.dataset.date, habit = state.habits.find(h => h.id === id);
      if (!habit || key > dateKey() || !scheduled(habit,key)) throw new Error('No se puede registrar este día.');
      if (habit.kind === 'number') recordNumber(state,id,key,String(data.get('amount') || ''));
      else if (habit.kind === 'text') recordText(state,id,key,String(data.get('phrase') || ''),data.has('done'));
      else if (habit.kind === 'exercise') recordExercise(state,id,key,String(data.get('exerciseType') || ''));
      else if (data.has('done')) state.entries[key] = [...new Set([...(state.entries[key] || []), id])];
      else removeCompletion(state,id,key);
      finishRecord(); return;
    }
    if (form.id === 'groups-form') {
      const names = state.groups.map(g => String(data.get(g.id) || '').trim());
      if (names.some(name => !name || name.length > 60) || new Set(names.map(name => name.toLocaleLowerCase('es'))).size !== names.length) throw new Error('Cada categoría necesita un nombre distinto.');
      const next = state.groups.map((g,i) => ({...g,name:names[i]}));
      const name = String(data.get('newCategory') || '').trim();
      if (name) next.push(createCategory(next,name,crypto.randomUUID()));
      state.groups = next;
    } else {
      const name = String(data.get('name') || '').trim(), selectedDays = data.getAll('days').map(Number);
      if (!name || !selectedDays.length) throw new Error('Escribe el hábito y elige al menos un día.');
      const start = String(data.get('start') || ''); parseDate(start);
      if (start > dateKey()) throw new Error('La fecha de inicio no puede ser posterior a hoy.');
      const existing = state.habits.find(h => h.id === form.dataset.id), kind = String(data.get('kind') || 'check');
      if (!['check','number','text','exercise'].includes(kind)) throw new Error('Selecciona un tipo de registro.');
      assertKindChange(state,existing,kind);
      const numeric = kind === 'number' ? {target:parseQuantity(String(data.get('target') || '')),comparison:String(data.get('comparison')),unit:String(data.get('unit') || '').trim()} : {};
      if (kind === 'number' && (!numeric.unit || numeric.unit.length > 30 || !['at-least','at-most'].includes(numeric.comparison))) throw new Error('Indica la unidad y la condición del objetivo.');
      const choice = String(data.get('group') || '');
      const newGroup = choice === '__new__' ? createCategory(state.groups,String(data.get('newGroup') || ''),crypto.randomUUID()) : null;
      const group = newGroup || state.groups.find(g => g.id === choice);
      if (!group) throw new Error('Selecciona una categoría.');
      const categoryIndex = newGroup ? state.groups.length : state.groups.findIndex(g => g.id === group.id);
      const habit = {id:existing?.id || crypto.randomUUID(),name,note:String(data.get('note') || '').trim(),group:group.id,days:selectedDays,color:existing?.color || COLORS[categoryIndex % COLORS.length],icon:kind === 'exercise' ? 'exercise' : String(data.get('icon')),created:existing?.created || dateKey(),start,...(kind !== 'check' ? {kind} : {}),...numeric};
      if (newGroup) state.groups.push(newGroup);
      if (existing) state.habits = state.habits.map(h => h.id === habit.id ? habit : h);
      else state.habits.push(habit);
      state = validateState(state);
    }
    const saved = save(); $('#editor').close(); render(); if (saved) toast('Guardado.');
  } catch (error) { $('#form-error').textContent = error.message; }
});
document.addEventListener('change', async event => {
  if (event.target.id === 'habit-kind') {
    const numeric = event.target.value === 'number';
    $('#number-config').hidden = !numeric;
    $('#number-config input[name="target"]').required = numeric;
    $('#number-config input[name="unit"]').required = numeric;
    $('#habit-symbols').hidden = event.target.value === 'exercise';
  }
  if (event.target.id === 'detail-date' && detailContext && event.target.value) { showDetail(detailContext.id,event.target.value,'record',true); }
  if (event.target.id === 'habit-category') { const adding = event.target.value === '__new__'; $('#new-category-field').hidden = !adding; const input = $('#new-category-field input'); input.required = adding; $('#form-error').textContent = ''; if (adding) input.focus(); }
  if (event.target.id !== 'import-file') return;
  const file = event.target.files[0]; if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error('El archivo es demasiado grande.');
    pendingImport = validateState(JSON.parse(await file.text()));
    dialog(`<div class="dialog-header">${closeButton()}<h2 id="dialog-title">Importar copia</h2><p>${pendingImport.habits.length} hábitos y ${pendingImport.groups.length} categorías. Se reemplazarán los datos actuales.</p></div><div class="dialog-footer"><button class="text-button" data-action="settings">Cancelar</button><button class="primary-button" data-action="confirm-import">Importar</button></div>`);
  } catch (error) { event.target.value = ''; pendingImport = null; toast(error instanceof SyntaxError ? 'El archivo JSON no es válido.' : error.message); }
});
$('#editor').addEventListener('click', event => { if (event.target !== $('#editor')) return; const r = event.target.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) event.target.close(); });
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; });
window.addEventListener('appinstalled', () => { installPrompt = null; });
if (!storageError) save();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
