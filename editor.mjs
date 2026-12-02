import { ICONS, dateKey, habitStart } from './core.mjs';

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const iconNames = ['Hoja', 'Agua', 'Libro', 'Sol', 'Luna', 'Corazón', 'Paseo', 'Casa', 'Ejercicio', 'Pincel', 'Belleza', 'Paleta de arte', 'Cervicales'];
const days = [{ id: 1, short: 'L', name: 'lunes' }, { id: 2, short: 'M', name: 'martes' }, { id: 3, short: 'X', name: 'miércoles' }, { id: 4, short: 'J', name: 'jueves' }, { id: 5, short: 'V', name: 'viernes' }, { id: 6, short: 'S', name: 'sábado' }, { id: 0, short: 'D', name: 'domingo' }];
const types = [['check','Marcar como hecho'],['number','Cantidad y objetivo'],['text','Texto y completar'],['time','Empezar a una hora'],['exercise','Tipo de ejercicio']];

export function renderHabitForm(state, h, { icon, defaultStart, today = dateKey() }) {
  const kind = h?.kind || 'check', group = h?.group || state.groups[0]?.id || '__new__';
  return `<form id="habit-form" data-id="${esc(h?.id || '')}"><div class="form-body">
    <section class="editor-section"><h3 class="section-title">Hábito</h3><div class="section-body">
      <label class="field">Nombre<input name="name" maxlength="80" value="${esc(h?.name || '')}" required ${h ? '' : 'autofocus'}></label>
      <label class="field">Tipo de registro<span class="select-wrap"><select id="habit-kind" name="kind" aria-label="Tipo de registro">${types.map(([value,label]) => `<option value="${value}" ${kind === value ? 'selected' : ''}>${label}</option>`).join('')}</select>${icon('down')}</span></label>
      <label class="field">Nota <span>(opcional)</span><input name="note" maxlength="160" value="${esc(h?.note || '')}"></label>
    </div></section>
    <section class="editor-section" id="number-config" ${kind === 'number' ? '' : 'hidden'}><h3 class="section-title">Objetivo</h3><div class="section-body">
      <label class="field">Cantidad objetivo<input name="target" inputmode="decimal" value="${h?.kind === 'number' ? String(h.target).replace('.', ',') : ''}" placeholder="4" ${kind === 'number' ? 'required' : ''}></label>
      <label class="field">Condición<span class="select-wrap"><select name="comparison" aria-label="Condición"><option value="at-least" ${h?.comparison !== 'at-most' ? 'selected' : ''}>Al menos (≥)</option><option value="at-most" ${h?.comparison === 'at-most' ? 'selected' : ''}>Como máximo (≤)</option></select>${icon('down')}</span></label>
      <label class="field">Unidad<input name="unit" maxlength="30" value="${esc(h?.unit || 'horas')}" ${kind === 'number' ? 'required' : ''}></label>
    </div></section>
    <section class="editor-section" id="time-config" ${kind === 'time' ? '' : 'hidden'}><h3 class="section-title">Hora límite</h3><div class="section-body">
      <label class="field">Hora objetivo<input type="time" name="targetTime" value="${esc(h?.targetTime || '')}" ${kind === 'time' ? 'required' : ''}></label>
      <p class="field-hint">Completado al empezar a esa hora o antes.</p>
    </div></section>
    <section class="editor-section"><h3 class="section-title">Organización</h3><div class="section-body">
      <label class="field">Categoría<span class="select-wrap"><select name="group" id="habit-category" aria-label="Categoría" required>${state.groups.map(g => `<option value="${esc(g.id)}" ${group === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}<option value="__new__" ${group === '__new__' ? 'selected' : ''}>+ Nueva categoría</option></select>${icon('down')}</span></label>
      <label class="field" id="new-category-field" ${group === '__new__' ? '' : 'hidden'}>Nueva categoría<input name="newGroup" maxlength="60" ${group === '__new__' ? 'required' : ''}></label>
      <label class="field">Fecha de inicio<input type="date" name="start" value="${h ? habitStart(h) : defaultStart}" max="${today}" required></label>
    </div></section>
    <fieldset class="editor-section"><legend class="section-title">Días</legend><div class="section-body day-picker">${days.map(d => `<label><input class="sr-only" type="checkbox" name="days" value="${d.id}" ${(h?.days || [0,1,2,3,4,5,6]).includes(d.id) ? 'checked' : ''}><span>${d.short}<span class="sr-only"> ${d.name}</span></span></label>`).join('')}</div></fieldset>
    <fieldset class="editor-section" id="habit-symbols" ${kind === 'exercise' ? 'hidden' : ''}><legend class="section-title">Símbolo</legend><div class="section-body symbol-picker">${ICONS.map((name,i) => `<label><input class="sr-only" type="radio" name="icon" aria-label="${iconNames[i]}" value="${name}" ${(h?.icon || 'leaf') === name ? 'checked' : ''}><span aria-hidden="true">${icon(name)}</span></label>`).join('')}</div></fieldset>
    <p id="form-error" class="form-error" role="alert"></p></div>
    <div class="dialog-footer">${h ? `<button type="button" class="danger-text" data-action="delete" data-id="${esc(h.id)}">Eliminar</button>` : '<button type="button" class="text-button" data-action="close">Cancelar</button>'}<button class="primary-button" type="submit">Guardar</button></div>
  </form>`;
}
