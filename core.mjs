export const COLORS = ['#654b3e', '#967158', '#ae8069', '#81705f', '#b39879', '#895c50', '#a28c78', '#c2aa90'];
const LEGACY_COLORS = ['#6b8f71', '#bd795e', '#9291b6', '#d2a74e', '#6b9baf', '#c38197', '#8e9b61', '#9c8272'];
export const ICONS = ['leaf', 'water', 'book', 'sun', 'moon', 'heart', 'walk', 'home', 'exercise', 'brush'];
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
export function isDone(state, id, key) { return state.entries[key]?.includes(id) ?? false; }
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
  if (state.exerciseLogs?.[key]) {
    delete state.exerciseLogs[key][id];
    if (!Object.keys(state.exerciseLogs[key]).length) delete state.exerciseLogs[key];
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
export function createInitialState(today = dateKey()) {
  return {
    version: 2,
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
    exerciseLogs: {}
  };
}
export function validateState(value, today = dateKey()) {
  if (!value || ![1, 2].includes(value.version) || !Array.isArray(value.groups) || !Array.isArray(value.habits) || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries)) throw new Error('El archivo no es un cuaderno válido.');
  if (value.groups.length > 100 || value.habits.length > 200) throw new Error('El cuaderno es demasiado grande.');
  const ids = new Set();
  const groups = value.groups.map(g => {
    if (!g || typeof g.id !== 'string' || !g.id.length || ids.has(g.id) || typeof g.name !== 'string' || !g.name.trim() || g.name.length > 60) throw new Error('Hay un grupo no válido.');
    ids.add(g.id);
    return { id: g.id, name: g.name.trim() };
  });
  const habitIds = new Set();
  const habits = value.habits.map(h => {
    if (!h || typeof h.id !== 'string' || !h.id.length || habitIds.has(h.id) || typeof h.name !== 'string' || !h.name.trim() || h.name.length > 80 || typeof h.note !== 'string' || h.note.length > 160 || !ids.has(h.group) || (!COLORS.includes(h.color) && !LEGACY_COLORS.includes(h.color)) || !ICONS.includes(h.icon) || !Array.isArray(h.days) || !h.days.length || h.days.some(d => !Number.isInteger(d) || d < 0 || d > 6)) throw new Error('Hay un hábito no válido.');
    parseDate(h.created);
    if (h.start !== undefined) parseDate(h.start);
    if (h.kind !== undefined && h.kind !== 'exercise') throw new Error('El tipo de hábito no es válido.');
    habitIds.add(h.id);
    const color = COLORS.includes(h.color) ? h.color : COLORS[LEGACY_COLORS.indexOf(h.color)];
    return { id: h.id, name: h.name.trim(), note: h.note, group: h.group, color, icon: h.kind === 'exercise' ? 'exercise' : h.icon, days: [...new Set(h.days)], created: h.created, ...(h.start !== undefined ? { start: h.start } : {}), ...(h.kind ? { kind: h.kind } : {}) };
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
  const notebook = { version: 2, groups, habits, entries, exerciseLogs };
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
