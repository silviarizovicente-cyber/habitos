import { dateKey, parseDate, monthRows, habitHistory } from './core.mjs';

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const number = value => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 }).format(value);
const date = key => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(parseDate(key));
const monthName = month => new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(month);
const arrow = direction => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${direction === 'left' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'}"/></svg>`;

function numberChart(habit, rows, month) {
  const dates = monthRows(month.getFullYear(), month.getMonth());
  const values = rows.filter(row => typeof row.value === 'number');
  const ranged = habit.comparison === 'range';
  const upper = ranged ? habit.targetMax : habit.target;
  const max = Math.max(1, upper, ...values.map(row => row.value));
  const left = 32, top = 14, width = 306, height = 126, base = top + height;
  const step = width / dates.length;
  const goalY = base - habit.target / max * height;
  const upperY = base - upper / max * height;
  const goalLabel = (ranged ? 'Entre ' + number(habit.target) + ' y ' + number(upper) : (habit.comparison === 'at-most' ? 'Como máximo ' : 'Al menos ') + number(habit.target)) + ' ' + esc(habit.unit);
  const targetMark = (ranged ? `<rect class="chart-range" x="${left}" y="${upperY}" width="${width}" height="${goalY - upperY}"/>` : '') + `<path class="chart-goal" d="M${left} ${goalY}H${left + width}${ranged ? `M${left} ${upperY}H${left + width}` : ''}"/>`;
  const ticks = [...new Set([1, 5, 10, 15, 20, 25, dates.length])];
  return `<figure class="number-chart${ranged ? ' range-chart' : ''}"><figcaption>${goalLabel}</figcaption><svg viewBox="0 0 350 170" role="img" aria-label="${esc(habit.name)}: cantidades por día en ${esc(monthName(month))}"><desc>Cada barra representa una cantidad registrada. ${ranged ? 'La franja sombreada indica el rango objetivo y las líneas sus límites.' : 'La línea discontinua indica el objetivo.'} Los días sin registro no tienen barra.</desc><path class="chart-baseline" d="M${left} ${top}V${base}H${left + width}"/><text class="chart-axis" x="25" y="${base + 3}" text-anchor="end">0</text><text class="chart-axis" x="25" y="${top + 3}" text-anchor="end">${esc(new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(max))}</text>${targetMark}${values.map(row => {
    const index = dates.indexOf(row.date);
    const barHeight = Math.max(2, row.value / max * height);
    return `<rect class="chart-bar ${row.done ? 'achieved' : ''}" x="${left + index * step + step * .2}" y="${base - barHeight}" width="${step * .6}" height="${barHeight}" rx="1"><title>${esc(date(row.date))}: ${number(row.value)} ${esc(habit.unit)}. ${row.done ? 'Objetivo alcanzado' : 'Objetivo pendiente'}</title></rect>`;
  }).join('')}${ticks.map(day => `<text class="chart-axis" x="${left + (day - .5) * step}" y="${base + 19}" text-anchor="middle">${day}</text>`).join('')}</svg></figure>`;
}

export function renderHabitHistory(state, habit, month, today = dateKey()) {
  const rows = habitHistory(state,habit.id,month.getFullYear(),month.getMonth(),today);
  const isNumber = habit.kind === 'number', isText = habit.kind === 'text', isTime = habit.kind === 'time', isExercise = habit.kind === 'exercise';
  const hasValue = isNumber || isText || isTime || isExercise;
  const heading = isNumber ? esc(habit.unit) : isText ? 'Objetivo' : isTime ? 'Hora' : 'Ejercicio';
  const value = row => isNumber ? (typeof row.value === 'number' ? number(row.value) : '—') : esc(isText ? row.text || '—' : isTime ? row.time || '—' : row.exercise || '—');
  const entries = rows.map(row => {
    const status = row.done ? 'Completado' : row.date < today ? 'No completado' : 'Pendiente';
    const code = row.done ? 'C' : row.date < today ? 'NC' : 'P';
    const fullDate = new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric'}).format(parseDate(row.date));
    return '<tr class="history-entry"><td><time datetime="' + row.date + '" title="' + esc(fullDate) + '" aria-label="' + esc(fullDate) + '">' + parseDate(row.date).getDate() + '</time></td>' + (hasValue ? '<td class="history-value">' + value(row) + '</td>' : '') + (isText ? '<td class="history-notes">' + esc(row.note || '—') + '</td>' : '') + '<td class="history-state"><abbr class="history-status ' + (row.done ? 'done' : row.date < today ? 'missed' : 'pending') + '" title="' + status + '" aria-label="' + status + '">' + code + '</abbr></td></tr>';
  }).join('');
  const columns = '<colgroup><col class="history-day-column">' + (hasValue ? '<col class="history-goal-column">' : '') + (isText ? '<col class="history-notes-column">' : '') + '<col class="history-state-column"></colgroup>';
  const table = '<table class="history-table' + (isText ? ' text-history' : '') + '">' + columns + '<thead><tr><th scope="col">Día</th>' + (hasValue ? '<th scope="col">' + heading + '</th>' : '') + (isText ? '<th scope="col" title="Notas del día">Notas</th>' : '') + '<th scope="col" class="history-state">Estado</th></tr></thead><tbody>' + entries + '</tbody></table>';
  return '<section class="habit-history"><div class="history-month"><button type="button" class="icon-button" data-action="history-month" data-delta="-1" aria-label="Mes anterior del historial">' + arrow('left') + '</button><h3>' + esc(monthName(month)) + '</h3><button type="button" class="icon-button" data-action="history-month" data-delta="1" aria-label="Mes siguiente del historial">' + arrow('right') + '</button></div><p class="history-key">C: completado · NC: no completado · P: pendiente</p>' + (isTime ? '<p class="record-goal">Objetivo: ' + esc(habit.targetTime) + ' o antes</p>' : '') + (isNumber ? numberChart(habit,rows,month) : '') + (rows.length ? table : '<p class="empty-state">Sin registros este mes.</p>') + '</section>';
}
