import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, ICONS, EXERCISE_TYPES, dateKey, parseDate, shiftDay, habitStart, scheduled, progress, streak, monthCells, monthRows, createCategory, createInitialState, validateState, exerciseType, recordExercise, removeCompletion } from '../core.mjs';

test('las fechas conservan el día local y cruzan meses y años', () => {
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2026-03-29', 1), '2026-03-30');
  assert.equal(shiftDay('2028-03-01', -1), '2028-02-29');
  assert.equal(dateKey(parseDate('2026-11-30')), '2026-11-30');
  assert.throws(() => parseDate('2026-02-30'));
});
test('el calendario empieza en lunes e incluye todos los días del mes', () => {
  const november = monthCells(2026, 10);
  assert.equal(november.length, 42);
  assert.equal(november[6], '2026-11-01');
  assert.equal(november.filter(Boolean).length, 30);
  const february = monthCells(2028, 1);
  assert.equal(february.filter(Boolean).length, 29);
  assert.equal(february[1], '2028-02-01');
});
test('un hábito solo aparece en sus días programados y desde su fecha de inicio', () => {
  const state = createInitialState('2026-11-23');
  const h = state.habits[0];
  h.days = [1, 3, 5];
  assert.equal(scheduled(h, '2026-11-20'), false);
  assert.equal(scheduled(h, '2026-11-23'), true);
  assert.equal(scheduled(h, '2026-11-24'), false);
  assert.equal(scheduled(h, '2026-11-25'), true);
});
test('el progreso cuenta únicamente hábitos programados', () => {
  const state = createInitialState('2026-11-23');
  state.habits = state.habits.slice(0, 2);
  state.habits[1].days = [3];
  state.entries['2026-11-23'] = ['agua', 'mover'];
  assert.deepEqual(progress(state, '2026-11-23'), { total: 1, done: 1 });
  assert.deepEqual(progress(state, '2026-11-22'), { total: 0, done: 0 });
});
test('la racha salta descansos y permite completar el día actual', () => {
  const state = createInitialState('2026-11-23');
  const h = state.habits[0];
  h.days = [1, 2, 3, 4, 5];
  for (const day of ['23','24','25','26','27']) state.entries[`2026-11-${day}`] = [h.id];
  assert.equal(streak(state, h, '2026-11-30'), 5);
  state.entries['2026-11-30'] = [h.id];
  assert.equal(streak(state, h, '2026-11-30'), 6);
  delete state.entries['2026-11-26'];
  assert.equal(streak(state, h, '2026-11-30'), 2);
});
test('las copias válidas se importan y las corruptas se rechazan', () => {
  const state = createInitialState('2026-11-30');
  state.entries['2026-11-30'] = ['agua'];
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(state))), state);
  const bad = structuredClone(state);
  bad.habits[0].color = 'url(javascript:bad)';
  assert.throws(() => validateState(bad));
  const orphan = structuredClone(state);
  orphan.entries['2026-11-30'] = ['missing'];
  assert.throws(() => validateState(orphan));
  const duplicate = structuredClone(state);
  duplicate.habits[1].id = duplicate.habits[0].id;
  assert.throws(() => validateState(duplicate));
  const noDays = structuredClone(state);
  noDays.habits[0].days = [];
  assert.throws(() => validateState(noDays));
});
test('la tabla mensual tiene una fila por día sin relleno de otros meses', () => {
  const rows = monthRows(2028, 1);
  assert.equal(rows.length, 29);
  assert.equal(rows[0], '2028-02-01');
  assert.equal(rows.at(-1), '2028-02-29');
  assert.equal(monthRows(2026, 10).length, 30);
  assert.equal(monthRows(2026, 11).length, 31);
});
test('las categorías nuevas rechazan nombres vacíos y duplicados sin modificar las existentes', () => {
  const groups = [{ id: 'salud', name: 'Salud' }];
  assert.deepEqual(createCategory(groups, '  Trabajo  ', 'trabajo'), { id: 'trabajo', name: 'Trabajo' });
  assert.throws(() => createCategory(groups, ' SALUD ', 'otra'), /ya existe/);
  assert.throws(() => createCategory(groups, '  ', 'otra'));
  assert.equal(groups.length, 1);
});
test('el cambio de paleta conserva hábitos, categorías y progreso de la versión anterior', () => {
  const previous = createInitialState('2026-11-01');
  previous.habits[0].color = '#6b9baf';
  previous.habits[1].color = '#6b8f71';
  previous.entries['2026-11-30'] = ['agua', 'mover'];
  const migrated = validateState(previous);
  assert.equal(migrated.habits[0].color, COLORS[4]);
  assert.equal(migrated.habits[1].color, COLORS[0]);
  assert.deepEqual(migrated.entries, previous.entries);
  assert.deepEqual(migrated.groups, previous.groups);
  assert.equal(migrated.habits[0].name, previous.habits[0].name);
  assert.equal(previous.habits[0].color, '#6b9baf');
});
test('cambiar el tipo de ejercicio conserva una única finalización y un registro independiente por día', () => {
  const state = createInitialState('2026-11-01');
  recordExercise(state, 'mover', '2026-11-29', 'running', '2026-11-30');
  recordExercise(state, 'mover', '2026-11-30', 'gac', '2026-11-30');
  recordExercise(state, 'mover', '2026-11-30', 'body-pump', '2026-11-30');
  assert.equal(exerciseType(state, 'mover', '2026-11-29').short, 'R');
  assert.equal(exerciseType(state, 'mover', '2026-11-30').short, 'BP');
  assert.deepEqual(state.entries['2026-11-30'], ['mover']);
  assert.deepEqual(progress(state, '2026-11-30'), { done: 1, total: 6 });
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(state))), state);
});
test('todos los tipos de ejercicio tienen iniciales distintas y se guardan sin perder datos', () => {
  const state = createInitialState('2026-11-01');
  assert.equal(new Set(EXERCISE_TYPES.map(t => t.short)).size, 6);
  for (const [i, type] of EXERCISE_TYPES.entries()) {
    const key = `2026-11-${String(i + 1).padStart(2, '0')}`;
    recordExercise(state, 'mover', key, type.id, '2026-11-30');
  }
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  for (const [i, type] of EXERCISE_TYPES.entries()) {
    assert.equal(exerciseType(restored, 'mover', `2026-11-0${i + 1}`).short, type.short);
  }
});
test('desmarcar ejercicio elimina su tipo y conserva los demás hábitos y días', () => {
  const state = createInitialState('2026-11-01');
  state.entries['2026-11-30'] = ['agua'];
  recordExercise(state, 'mover', '2026-11-29', 'piernas', '2026-11-30');
  recordExercise(state, 'mover', '2026-11-30', 'espalda-torso', '2026-11-30');
  removeCompletion(state, 'mover', '2026-11-30');
  assert.deepEqual(state.entries['2026-11-30'], ['agua']);
  assert.equal(exerciseType(state, 'mover', '2026-11-30'), undefined);
  assert.equal(state.exerciseLogs['2026-11-30'], undefined);
  assert.equal(exerciseType(state, 'mover', '2026-11-29').short, 'P');
});
test('los registros de ejercicio inválidos y futuros se rechazan antes de modificar el cuaderno', () => {
  const state = createInitialState('2026-11-01');
  const original = structuredClone(state);
  assert.throws(() => recordExercise(state, 'mover', '2026-12-01', 'running', '2026-11-30'));
  assert.throws(() => recordExercise(state, 'agua', '2026-11-30', 'running', '2026-11-30'));
  assert.throws(() => recordExercise(state, 'mover', '2026-11-30', 'inexistente', '2026-11-30'));
  assert.deepEqual(state, original);
  const corrupted = structuredClone(state);
  corrupted.entries['2026-11-30'] = ['mover'];
  corrupted.exerciseLogs['2026-11-30'] = { mover: 'inexistente' };
  assert.throws(() => validateState(corrupted));
  corrupted.exerciseLogs['2026-11-30'] = { agua: 'running' };
  assert.throws(() => validateState(corrupted));
});
test('la versión anterior se actualiza una sola vez conservando registros sin inventar tipos', () => {
  const previous = createInitialState('2026-11-01');
  previous.version = 1;
  delete previous.exerciseLogs;
  Object.assign(previous.habits[1], { name: 'Mover el cuerpo', icon: 'walk' });
  delete previous.habits[1].kind;
  previous.entries['2026-11-30'] = ['agua', 'mover'];
  const migrated = validateState(previous, '2026-11-30');
  assert.equal(migrated.version, 2);
  assert.equal(migrated.habits.length, 6);
  assert.equal(migrated.habits[1].id, 'mover');
  assert.equal(migrated.habits[1].name, 'Ejercicio');
  assert.equal(migrated.habits[1].icon, 'exercise');
  assert.equal(migrated.habits[1].kind, 'exercise');
  assert.deepEqual(migrated.entries, previous.entries);
  assert.deepEqual(migrated.exerciseLogs, {});
  assert.deepEqual(validateState(migrated), migrated);
  migrated.habits = migrated.habits.filter(h => h.id !== 'mover');
  removeCompletion(migrated, 'mover', '2026-11-30');
  assert.equal(validateState(migrated).habits.length, 5);
});
test('la actualización añade Ejercicio sin reemplazar un hábito personalizado', () => {
  const previous = createInitialState('2026-11-01');
  previous.version = 1;
  delete previous.exerciseLogs;
  delete previous.habits[1].kind;
  previous.habits[1].name = 'Mi paseo';
  previous.habits[1].icon = 'walk';
  previous.entries['2026-11-29'] = ['mover'];
  const migrated = validateState(previous, '2026-11-30');
  assert.equal(migrated.habits.length, 7);
  assert.equal(migrated.habits[1].name, 'Mi paseo');
  assert.deepEqual(migrated.entries['2026-11-29'], ['mover']);
  assert.equal(migrated.habits.at(-1).name, 'Ejercicio');
  assert.equal(migrated.habits.at(-1).created, '2026-11-30');
});
test('los hábitos ya guardados en categorías nuevas permiten rellenar su mes de creación', () => {
  const state = createInitialState('2026-11-01');
  const category = createCategory(state.groups, 'Arte', 'arte-nueva');
  state.groups.push(category);
  const habit = { id: 'arte-personalizado', name: 'Pintar', note: '', group: category.id, days: [0,1,2,3,4,5,6], color: COLORS[1], icon: 'brush', created: '2026-11-30' };
  state.habits.push(habit);
  state.entries['2026-11-30'] = [habit.id];
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  const restoredHabit = restored.habits.find(h => h.id === habit.id);
  assert.equal(habitStart(restoredHabit), '2026-11-01');
  assert.equal(scheduled(restoredHabit, '2026-11-10'), true);
  assert.equal(scheduled(restoredHabit, '2026-10-31'), false);
  assert.equal(restoredHabit.created, '2026-11-30');
  assert.deepEqual(restored.entries['2026-11-30'], [habit.id]);
  assert.equal(restoredHabit.icon, 'brush');
  assert.equal(ICONS.includes('brush'), true);
});
test('la fecha de inicio elegida se conserva y permite registrar meses anteriores a la creación', () => {
  const state = createInitialState('2026-12-01');
  const habit = state.habits[1];
  habit.start = '2026-11-10';
  habit.days = [1,2,3,4,5];
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  const restoredHabit = restored.habits[1];
  assert.equal(habitStart(restoredHabit), '2026-11-10');
  assert.equal(scheduled(restoredHabit, '2026-11-09'), false);
  assert.equal(scheduled(restoredHabit, '2026-11-10'), true);
  assert.equal(scheduled(restoredHabit, '2026-11-14'), false);
  recordExercise(restored, habit.id, '2026-11-10', 'running', '2026-12-01');
  assert.equal(exerciseType(restored, habit.id, '2026-11-10').short, 'R');
  assert.equal(restoredHabit.created, '2026-12-01');
  const invalid = structuredClone(restored);
  invalid.habits[1].start = '2026-02-30';
  assert.throws(() => validateState(invalid));
});
