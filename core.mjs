export const COLORS = ['#654b3e', '#967158', '#ae8069', '#81705f', '#b39879', '#895c50', '#a28c78', '#c2aa90'];
const LEGACY_COLORS = ['#6b8f71', '#bd795e', '#9291b6', '#d2a74e', '#6b9baf', '#c38197', '#8e9b61', '#9c8272'];
export const ICONS = ['leaf', 'water', 'book', 'sun', 'moon', 'heart', 'walk', 'home', 'exercise', 'brush', 'beauty', 'art', 'neck', 'work-duration', 'work-start', 'check'];
export const EXERCISE_TYPES = [
  { id: 'running', name: 'Running', short: 'R' },
  { id: 'gac', name: 'GAC', short: 'GAC' },
  { id: 'body-pump', name: 'Body pump', short: 'BP' },
  { id: 'piernas', name: 'Piernas', short: 'P' },
  { id: 'espalda-torso', name: 'Espalda torso', short: 'ET' },
  { id: 'espalda-basico', name: 'Espalda básico', short: 'EB' }
];
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function parseDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Fecha no válida');
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  if (dateKey(date) !== key) throw new Error('Fecha no válida');
  return date;
}
export function shiftDay(key, amount) {
  const date = parseDate(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}
export function habitStart(habit) {
  // Existing custom habits had only a creation date. Their monthly tracker
  // should still allow filling earlier days within that month.
  return habit.start || `${habit.created.slice(0, 7)}-01`;
}
export function scheduled(habit, key) {
  return key >= habitStart(habit) && habit.days.includes(parseDate(key).getDay());
}
export function numberValue(state, id, key) { return state.numberLogs?.[key]?.[id]; }
export function textValue(state, id, key) { return state.textLogs?.[key]?.[id]; }
export function timeValue(state, id, key) { return state.timeLogs?.[key]?.[id]; }
export function parseTime(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Elige una hora válida en formato de 24 horas.');
  return value;
}
export function meetsTimeTarget(habit, value) { return parseTime(value) <= parseTime(habit.targetTime); }
export function meetsTarget(habit, value) {
  if (habit.comparison === 'range') return value >= habit.target && value <= habit.targetMax;
  return habit.comparison === 'at-most' ? value <= habit.target : value >= habit.target;
}
export function isDone(state, id, key) {
  const habit = state.habits.find(h => h.id === id);
  const amount = habit?.kind === 'number' ? numberValue(state, id, key) : undefined;
  if (typeof amount === 'number') return meetsTarget(habit, amount);
  const text = habit?.kind === 'text' ? textValue(state, id, key) : undefined;
  if (text) return text.done && !!text.text.trim();
  const time = habit?.kind === 'time' ? timeValue(state, id, key) : undefined;
  if (time !== undefined) return meetsTimeTarget(habit, time);
  return state.entries[key]?.includes(id) ?? false;
}
export function parseQuantity(value) {
  if (typeof value === 'string') {
    value = value.trim();
    if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value)) throw new Error('Escribe una cantidad válida, por ejemplo 4,5.');
    value = Number(value.replace(',', '.'));
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('La cantidad debe ser un número igual o mayor que cero.');
  return value;
}
function recordableHabit(state, id, key, kind, today) {
  parseDate(key);
  const habit = state.habits.find(h => h.id === id);
  if (!habit || habit.kind !== kind || !scheduled(habit, key) || key > today) throw new Error('No se puede registrar este hábito para ese día.');
  return habit;
}
function setDone(state, id, key, done) {
  const list = state.entries[key] || [];
  state.entries[key] = done ? [...new Set([...list, id])] : list.filter(value => value !== id);
}
function putLog(state, collection, id, key, value) {
  if (!state[collection]) state[collection] = {};
  if (!state[collection][key]) state[collection][key] = {};
  Object.defineProperty(state[collection][key], id, { value, enumerable: true, writable: true, configurable: true });
}
export function recordNumber(state, id, key, amount, today = dateKey()) {
  const habit = recordableHabit(state, id, key, 'number', today);
  const value = parseQuantity(amount);
  putLog(state, 'numberLogs', id, key, value);
  setDone(state, id, key, meetsTarget(habit, value));
}
export function recordText(state, id, key, phrase, done = false, today = dateKey(), note = '') {
  recordableHabit(state, id, key, 'text', today);
  if (typeof phrase !== 'string' || !phrase.trim() || phrase.trim().length > 500) throw new Error('Escribe la entrega del día, con un máximo de 500 caracteres.');
  if (typeof done !== 'boolean') throw new Error('El estado de la entrega no es válido.');
  if (typeof note !== 'string' || note.trim().length > 1000) throw new Error('La nota del día admite un máximo de 1000 caracteres.');
  putLog(state, 'textLogs', id, key, { text: phrase.trim(), done, ...(note.trim() ? { note: note.trim() } : {}) });
  setDone(state, id, key, done);
}
export function recordTime(state, id, key, time, today = dateKey()) {
  const habit = recordableHabit(state, id, key, 'time', today);
  const value = parseTime(time), done = meetsTimeTarget(habit, value);
  putLog(state, 'timeLogs', id, key, value);
  setDone(state, id, key, done);
}
export function hasHabitRecords(state, id) {
  return Object.values(state.entries).some(list => list.includes(id)) || ['exerciseLogs', 'numberLogs', 'textLogs', 'timeLogs'].some(collection => Object.values(state[collection] || {}).some(record => Object.hasOwn(record, id)));
}
export function assertKindChange(state, habit, nextKind) {
  if (habit && (habit.kind || 'check') !== (nextKind || 'check') && hasHabitRecords(state, habit.id)) throw new Error('Este hábito ya tiene registros. Crea otro hábito para usar un tipo distinto y conservar el historial.');
}
export function habitHistory(state, id, year, month, today = dateKey()) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return [];
  return monthRows(year, month).filter(key => key <= today && (scheduled(habit, key) || state.entries[key]?.includes(id) || ['exerciseLogs', 'numberLogs', 'textLogs', 'timeLogs'].some(collection => Object.hasOwn(state[collection]?.[key] || {}, id)))).map(key => {
    const number = numberValue(state, id, key);
    const text = textValue(state, id, key);
    const time = timeValue(state, id, key);
    return { date: key, done: isDone(state, id, key), recorded: typeof number === 'number' || !!text || time !== undefined || state.entries[key]?.includes(id) || false, ...(typeof number === 'number' ? { value: number } : {}), ...(text ? { text: text.text, ...(text.note ? { note: text.note } : {}) } : {}), ...(time !== undefined ? { time } : {}), ...(habit.kind === 'exercise' && exerciseType(state, id, key) ? { exercise: exerciseType(state, id, key).name } : {}) };
  });
}
export function exerciseType(state, id, key) {
  if (!isDone(state, id, key)) return undefined;
  return EXERCISE_TYPES.find(type => type.id === state.exerciseLogs?.[key]?.[id]);
}
export function recordExercise(state, id, key, type, today = dateKey()) {
  parseDate(key);
  const habit = state.habits.find(h => h.id === id);
  if (!habit || habit.kind !== 'exercise' || !scheduled(habit, key) || key > today) throw new Error('No se puede registrar ejercicio para este día.');
  if (!EXERCISE_TYPES.some(option => option.id === type)) throw new Error('Selecciona un tipo de ejercicio.');
  if (!state.entries[key]) state.entries[key] = [];
  if (!state.entries[key].includes(id)) state.entries[key].push(id);
  if (!state.exerciseLogs) state.exerciseLogs = {};
  if (!state.exerciseLogs[key]) state.exerciseLogs[key] = {};
  Object.defineProperty(state.exerciseLogs[key], id, { value: type, enumerable: true, writable: true, configurable: true });
}
export function removeCompletion(state, id, key) {
  if (state.entries[key]) state.entries[key] = state.entries[key].filter(value => value !== id);
  for (const collection of ['exerciseLogs', 'numberLogs', 'textLogs', 'timeLogs']) {
    if (state[collection]?.[key]) {
      delete state[collection][key][id];
      if (!Object.keys(state[collection][key]).length) delete state[collection][key];
    }
  }
}
export function progress(state, key) {
  const habits = state.habits.filter(h => scheduled(h, key));
  return { total: habits.length, done: habits.filter(h => isDone(state, h.id, key)).length };
}
export function streak(state, habit, today = dateKey()) {
  let count = 0;
  let day = today;
  // An unfinished current day does not break yesterday's streak.
  if (!isDone(state, habit.id, day)) day = shiftDay(day, -1);
  while (day >= habitStart(habit)) {
    if (scheduled(habit, day)) {
      if (!isDone(state, habit.id, day)) break;
      count++;
    }
    day = shiftDay(day, -1);
  }
  return count;
}
export function monthCells(year, month) {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const length = Math.ceil((offset + count) / 7) * 7;
  return Array.from({ length }, (_, i) => i >= offset && i < offset + count ? dateKey(new Date(year, month, i - offset + 1, 12)) : null);
}
export function monthRows(year, month) {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => dateKey(new Date(year, month, i + 1, 12)));
}
export function createCategory(groups, name, id) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 60) throw new Error('Escribe un nombre de hasta 60 caracteres.');
  if (groups.some(g => g.name.trim().toLocaleLowerCase('es') === trimmed.toLocaleLowerCase('es'))) throw new Error('Esa categoría ya existe.');
  if (groups.length >= 100) throw new Error('Puedes crear hasta 100 categorías.');
  return { id, name: trimmed };
}
export function updateCategories(state, groups, moves = []) {
  const names = groups.map(group => group.name.trim().toLocaleLowerCase('es'));
  if (new Set(names).size !== names.length) throw new Error('Cada categoría necesita un nombre distinto.');
  const habits = state.habits.map(habit => {
    if (groups.some(group => group.id === habit.group)) return habit;
    const destination = moves.find(move => move.from === habit.group)?.to;
    if (!groups.some(group => group.id === destination)) throw new Error('Elige dónde mover los hábitos de las categorías eliminadas.');
    return { ...habit, group: destination };
  });
  return validateState({ ...state, groups, habits });
}
export function createInitialState(today = dateKey()) {
  return {
    version: 4,
    groups: [{ id: 'salud', name: 'Salud y bienestar' }, { id: 'mente', name: 'Un poco para mí' }, { id: 'casa', name: 'Mi espacio' }],
    habits: [
      { id: 'agua', name: 'Beber agua', note: '8 vasos · a sorbitos', group: 'salud', color: COLORS[4], icon: 'water' },
      { id: 'mover', name: 'Ejercicio', note: 'Al menos 20 minutos', group: 'salud', color: COLORS[0], icon: 'exercise', kind: 'exercise' },
      { id: 'dormir', name: 'Dormir a mi hora', note: 'Desconectar antes de las 23:00', group: 'salud', color: COLORS[2], icon: 'moon' },
      { id: 'leer', name: 'Leer un ratito', note: '10 páginas, otro mundo', group: 'mente', color: COLORS[1], icon: 'book' },
      { id: 'escribir', name: 'Un momento de gratitud', note: 'Escribir 3 cosas bonitas', group: 'mente', color: COLORS[3], icon: 'sun' },
      { id: 'orden', name: 'Poner un poquito de orden', note: '5 minutos para mi espacio', group: 'casa', color: COLORS[6], icon: 'home' }
    ].map(h => ({ ...h, days: [0, 1, 2, 3, 4, 5, 6], created: today, start: today })),
    entries: {},
    exerciseLogs: {},
    numberLogs: {},
    textLogs: {},
    timeLogs: {}
  };
}
export function validateState(value, today = dateKey()) {
  if (!value || ![1, 2, 3, 4].includes(value.version) || !Array.isArray(value.groups) || !Array.isArray(value.habits) || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries)) throw new Error('El archivo no es un cuaderno válido.');
  if (value.groups.length > 100 || value.habits.length > 200) throw new Error('El cuaderno es demasiado grande.');
  const ids = new Set();
  const groups = value.groups.map(g => {
    if (!g || typeof g.id !== 'string' || !g.id.length || ids.has(g.id) || typeof g.name !== 'string' || !g.name.trim() || g.name.length > 60) throw new Error('Hay un grupo no válido.');
    ids.add(g.id);
    if (g.color !== undefined && (typeof g.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(g.color))) throw new Error('El color de la categoría no es válido.');
    return { id: g.id, name: g.name.trim(), ...(g.color !== undefined ? { color: g.color.toLowerCase() } : {}) };
  });
  const habitIds = new Set();
  const habits = value.habits.map(h => {
    if (!h || typeof h.id !== 'string' || !h.id.length || habitIds.has(h.id) || typeof h.name !== 'string' || !h.name.trim() || h.name.length > 80 || typeof h.note !== 'string' || h.note.length > 160 || !ids.has(h.group) || (!COLORS.includes(h.color) && !LEGACY_COLORS.includes(h.color)) || !ICONS.includes(h.icon) || !Array.isArray(h.days) || !h.days.length || h.days.some(d => !Number.isInteger(d) || d < 0 || d > 6)) throw new Error('Hay un hábito no válido.');
    parseDate(h.created);
    if (h.start !== undefined) parseDate(h.start);
    if (h.kind !== undefined && !['exercise', 'number', 'text', 'time'].includes(h.kind)) throw new Error('El tipo de hábito no es válido.');
    if (h.kind === 'time') parseTime(h.targetTime);
    if (h.kind === 'number' && (typeof h.target !== 'number' || !Number.isFinite(h.target) || h.target < 0 || !['at-least', 'at-most', 'range'].includes(h.comparison) || typeof h.unit !== 'string' || !h.unit.trim() || h.unit.trim().length > 30)) throw new Error('El objetivo numérico no es válido.');
    if (h.kind === 'number' && h.comparison === 'range') {
      if (typeof h.targetMax !== 'number' || !Number.isFinite(h.targetMax)) throw new Error('Indica un máximo válido para el rango.');
      if (h.targetMax < h.target) throw new Error('El máximo debe ser igual o mayor que el mínimo.');
    }
    habitIds.add(h.id);
    const color = COLORS.includes(h.color) ? h.color : COLORS[LEGACY_COLORS.indexOf(h.color)];
    return { id: h.id, name: h.name.trim(), note: h.note, group: h.group, color, icon: h.icon, days: [...new Set(h.days)], created: h.created, ...(h.start !== undefined ? { start: h.start } : {}), ...(h.kind ? { kind: h.kind } : {}), ...(h.kind === 'number' ? { target: h.target, comparison: h.comparison, unit: h.unit.trim(), ...(h.comparison === 'range' ? { targetMax: h.targetMax } : {}) } : {}), ...(h.kind === 'time' ? { targetTime: h.targetTime } : {}) };
  });
  const entries = {};
  for (const [key, list] of Object.entries(value.entries)) {
    parseDate(key);
    if (!Array.isArray(list) || list.some(id => !habitIds.has(id))) throw new Error('El registro de progreso no es válido.');
    entries[key] = [...new Set(list)];
  }
  const exerciseLogs = {};
  if (value.exerciseLogs !== undefined) {
    if (!value.exerciseLogs || typeof value.exerciseLogs !== 'object' || Array.isArray(value.exerciseLogs)) throw new Error('El registro de ejercicio no es válido.');
    for (const [key, record] of Object.entries(value.exerciseLogs)) {
      parseDate(key);
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('El registro de ejercicio no es válido.');
      exerciseLogs[key] = {};
      for (const [id, type] of Object.entries(record)) {
        if (!habits.some(h => h.id === id && h.kind === 'exercise') || !entries[key]?.includes(id) || !EXERCISE_TYPES.some(option => option.id === type)) throw new Error('Hay un tipo de ejercicio no válido.');
        Object.defineProperty(exerciseLogs[key], id, { value: type, enumerable: true, writable: true, configurable: true });
      }
    }
  }
  const numberLogs = {}, textLogs = {}, timeLogs = {};
  for (const [collection, target, kind] of [['numberLogs', numberLogs, 'number'], ['textLogs', textLogs, 'text'], ['timeLogs', timeLogs, 'time']]) {
    const source = value[collection];
    if (source === undefined) continue;
    if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('El historial no es válido.');
    for (const [key, record] of Object.entries(source)) {
      parseDate(key);
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('El historial no es válido.');
      target[key] = {};
      for (const [id, log] of Object.entries(record)) {
        if (!habits.some(h => h.id === id && h.kind === kind)) throw new Error('El registro no corresponde a ese tipo de hábito.');
        let cleaned;
        if (kind === 'number') {
          if (typeof log !== 'number') throw new Error('Hay una cantidad no válida.');
          cleaned = parseQuantity(log);
        } else if (kind === 'time') {
          cleaned = parseTime(log);
        } else {
          if (!log || typeof log !== 'object' || typeof log.text !== 'string' || !log.text.trim() || log.text.trim().length > 500 || typeof log.done !== 'boolean') throw new Error('Hay una entrega no válida.');
          if (log.note !== undefined && (typeof log.note !== 'string' || log.note.trim().length > 1000)) throw new Error('Hay una nota del día no válida.');
          cleaned = { text: log.text.trim(), done: log.done, ...(log.note?.trim() ? { note: log.note.trim() } : {}) };
        }
        Object.defineProperty(target[key], id, { value: cleaned, enumerable: true, writable: true, configurable: true });
      }
    }
  }
  const notebook = { version: 4, groups, habits, entries, exerciseLogs, numberLogs, textLogs, timeLogs };
  for (const habit of habits) {
    const logs = habit.kind === 'number' ? numberLogs : habit.kind === 'text' ? textLogs : habit.kind === 'time' ? timeLogs : {};
    for (const [key, record] of Object.entries(logs)) if (Object.hasOwn(record, habit.id)) setDone(notebook, habit.id, key, isDone(notebook, habit.id, key));
  }
  if (value.version === 1) addExerciseToLegacyNotebook(notebook, today);
  return notebook;
}

// Upgrade once. Keep the original habit ID and all completed days; never invent
// training types for records made before this feature existed.
function addExerciseToLegacyNotebook(notebook, today) {
  let health = notebook.groups.find(g => /^salud\b/i.test(g.name));
  if (!health) {
    if (notebook.groups.length >= 100) return;
    let id = 'salud', suffix = 1;
    while (notebook.groups.some(g => g.id === id)) id = `salud-${suffix++}`;
    health = { id, name: 'Salud' };
    notebook.groups.push(health);
  }
  const existing = notebook.habits.find(h => h.group === health.id && (h.kind === 'exercise' || h.name.toLocaleLowerCase('es') === 'ejercicio'))
    || notebook.habits.find(h => h.group === health.id && h.id === 'mover' && h.name === 'Mover el cuerpo');
  if (existing) {
    if (existing.name === 'Mover el cuerpo') existing.name = 'Ejercicio';
    existing.kind = 'exercise';
    existing.icon = 'exercise';
    return;
  }
  if (notebook.habits.length >= 200) return;
  let id = 'ejercicio', suffix = 1;
  while (notebook.habits.some(h => h.id === id)) id = `ejercicio-${suffix++}`;
  notebook.habits.push({ id, name: 'Ejercicio', note: '', group: health.id, color: COLORS[0], icon: 'exercise', kind: 'exercise', days: [0,1,2,3,4,5,6], created: today });
}
