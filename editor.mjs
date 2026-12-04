import { ICONS, dateKey, habitStart } from './core.mjs';

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const iconNames = ['Hoja', 'Agua', 'Libro', 'Sol', 'Luna', 'Corazón', 'Paseo', 'Casa', 'Ejercicio', 'Pincel', 'Belleza', 'Paleta de arte', 'Cervicales', 'Horas trabajadas', 'Inicio del trabajo', 'Check'];
const days = [{ id: 1, short: 'L', name: 'lunes' }, { id: 2, short: 'M', name: 'martes' }, { id: 3, short: 'X', name: 'miércoles' }, { id: 4, short: 'J', name: 'jueves' }, { id: 5, short: 'V', name: 'viernes' }, { id: 6, short: 'S', name: 'sábado' }, { id: 0, short: 'D', name: 'domingo' }];
const types = [['check','Marcar como hecho'],['number','Cantidad y objetivo'],['text','Texto y completar'],['time','Empezar a una hora'],['exercise','Tipo de ejercicio']];

export function renderHabitForm(state, h, { icon, defaultStart, today = dateKey() }) {
  const kind = h?.kind || 'check', group = h?.group || state.groups[0]?.id || '__new__', symbol = h?.icon || 'leaf';
  return `<form id="habit-form" data-id="${esc(h?.id || '')}"><div class="form-body">
    <div class="habit-sheet">
      <div class="sheet-body">
        <div class="sheet-identity">
          <label class="field"><span class="field-label">Nombre</span><input name="name" maxlength="80" value="${esc(h?.name || '')}" placeholder="Nombre" autocomplete="off" required ${h ? '' : 'autofocus'}></label>
          <div class="field symbol-field"><span class="field-label" id="symbol-field-label">Icono</span><div class="sheet-symbol">
          <input type="hidden" name="icon" value="${esc(symbol)}">
          <button type="button" class="symbol-trigger" data-action="symbol-menu" aria-label="Elegir icono" aria-expanded="false" aria-controls="habit-symbols">${icon(symbol)}</button>
          <div id="habit-symbols" class="symbol-menu" role="group" aria-label="Símbolos disponibles" hidden>
            <span class="symbol-menu-title">Símbolo</span>
            <div class="symbol-options">${ICONS.map((name,i) => `<button type="button" data-action="choose-symbol" data-icon="${name}" aria-label="${iconNames[i]}" title="${iconNames[i]}" aria-pressed="${symbol === name}">${icon(name)}</button>`).join('')}</div>
          </div>
          </div></div>
        </div>
        <label class="field"><span class="field-label">Tipo de registro</span><span class="select-wrap"><select id="habit-kind" name="kind" aria-label="Tipo de registro">${types.map(([value,label]) => `<option value="${value}" ${kind === value ? 'selected' : ''}>${label}</option>`).join('')}</select>${icon('down')}</span></label>
        <div class="sheet-config" id="number-config" ${kind === 'number' ? '' : 'hidden'}>
          <label class="field"><span class="field-label">Condición</span><span class="select-wrap"><select name="comparison" id="number-comparison" aria-label="Condición"><option value="at-least" ${!h?.comparison || h.comparison === 'at-least' ? 'selected' : ''}>Al menos (≥)</option><option value="at-most" ${h?.comparison === 'at-most' ? 'selected' : ''}>Como máximo (≤)</option><option value="range" ${h?.comparison === 'range' ? 'selected' : ''}>Rango</option></select>${icon('down')}</span></label>
          <div class="sheet-columns quantity-fields ${h?.comparison === 'range' ? 'range-enabled' : ''}"><label class="field"><span class="field-label" id="number-target-label">${h?.comparison === 'range' ? 'Mínimo' : 'Cantidad objetivo'}</span><input name="target" inputmode="decimal" value="${h?.kind === 'number' ? String(h.target).replace('.', ',') : ''}" placeholder="4" ${kind === 'number' ? 'required' : ''}></label>
          <label class="field" id="range-max-field" ${h?.comparison === 'range' ? '' : 'hidden'}><span class="field-label">Máximo</span><input name="targetMax" inputmode="decimal" value="${h?.comparison === 'range' ? String(h.targetMax).replace('.', ',') : ''}" placeholder="6" ${kind === 'number' && h?.comparison === 'range' ? 'required' : ''}></label>
          <label class="field quantity-unit"><span class="field-label">Unidad</span><input name="unit" maxlength="30" value="${esc(h?.unit || 'horas')}" ${kind === 'number' ? 'required' : ''}></label></div>
        </div>
        <div class="sheet-config" id="time-config" ${kind === 'time' ? '' : 'hidden'}>
          <label class="field"><span class="field-label">Hora objetivo</span><input type="time" name="targetTime" value="${esc(h?.targetTime || '')}" ${kind === 'time' ? 'required' : ''}></label>
          <p class="field-hint">Empezar a esa hora o antes.</p>
        </div>
        <div class="sheet-columns">
          <label class="field"><span class="field-label">Categoría</span><span class="select-wrap"><select name="group" id="habit-category" aria-label="Categoría" required>${state.groups.map(g => `<option value="${esc(g.id)}" ${group === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}<option value="__new__" ${group === '__new__' ? 'selected' : ''}>+ Nueva categoría</option></select>${icon('down')}</span></label>
          <label class="field"><span class="field-label">Fecha de inicio</span><input type="date" name="start" value="${h ? habitStart(h) : defaultStart}" max="${today}" required></label>
        </div>
        <label class="field" id="new-category-field" ${group === '__new__' ? '' : 'hidden'}><span class="field-label">Nueva categoría</span><input name="newGroup" maxlength="60" ${group === '__new__' ? 'required' : ''}></label>
        <label class="field"><span class="field-label">Nota (opcional)</span><input name="note" maxlength="160" value="${esc(h?.note || '')}"></label>
        <fieldset class="sheet-days"><legend>Días</legend><div class="day-picker">${days.map(d => `<label><input class="sr-only" type="checkbox" name="days" value="${d.id}" ${(h?.days || [0,1,2,3,4,5,6]).includes(d.id) ? 'checked' : ''}><span>${d.short}<span class="sr-only"> ${d.name}</span></span></label>`).join('')}</div></fieldset>
      </div>
    </div>
    <p id="form-error" class="form-error" role="alert"></p></div>
    <div class="dialog-footer">${h ? `<button type="button" class="danger-text" data-action="delete" data-id="${esc(h.id)}">Eliminar</button>` : '<button type="button" class="text-button" data-action="close">Cancelar</button>'}<button class="primary-button" type="submit">Guardar</button></div>
  </form>`;
}
