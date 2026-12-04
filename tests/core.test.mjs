import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTime, timeValue, recordTime, updateCategories } from '../core.mjs';
import { renderHabitHistory } from '../history.mjs';
import { COLORS, ICONS, EXERCISE_TYPES, dateKey, parseDate, shiftDay, habitStart, scheduled, isDone, progress, streak, monthCells, monthRows, createCategory, createInitialState, validateState, exerciseType, recordExercise, recordNumber, recordText, numberValue, textValue, parseQuantity, assertKindChange, habitHistory, removeCompletion } from '../core.mjs';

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
test('el color de categoría se conserva al guardar y exportar, sin aceptar estilos arbitrarios', () => {
  const state = createInitialState('2026-12-01');
  state.groups[0].color = '#536F86';
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.groups[0].color, '#536f86');
  assert.deepEqual(restored.habits, state.habits);
  state.groups[0].color = 'url(https://example.com)';
  assert.throws(() => validateState(state), /color de la categoría/);
});
test('eliminar una categoría mueve sus hábitos sin borrar registros ni cambiar los colores de las otras', () => {
  const state = createInitialState('2026-12-01');
  state.groups[1].color = '#756584';
  state.entries['2026-12-02'] = ['agua'];
  recordExercise(state, 'mover', '2026-12-02', 'gac', '2026-12-04');
  const next = updateCategories(state, state.groups.slice(1), [{from:'salud',to:'mente'}]);
  assert.equal(next.groups.length, 2);
  assert.equal(next.groups[0].color, '#756584');
  assert.equal(next.habits.find(h => h.id === 'agua').group, 'mente');
  assert.deepEqual(next.entries, state.entries);
  assert.deepEqual(next.exerciseLogs, state.exerciseLogs);
  assert.equal(next.habits.length, state.habits.length);
  assert.equal(state.habits[0].group, 'salud');
});
test('no se puede eliminar una categoría con hábitos sin un destino válido ni repetir nombres', () => {
  const state = createInitialState('2026-12-01');
  assert.throws(() => updateCategories(state, state.groups.slice(1)), /dónde mover/);
  assert.throws(() => updateCategories(state, state.groups.slice(1), [{from:'salud',to:'salud'}]), /dónde mover/);
  assert.throws(() => updateCategories(state, state.groups.map(g => ({...g,name:'Iguales'}))), /nombre distinto/);
  assert.equal(state.groups.length, 3);
});
test('se puede eliminar una categoría vacía sin mover hábitos', () => {
  const state = createInitialState('2026-12-01');
  state.groups.push({id:'vacía',name:'Vacía',color:'#536f86'});
  const next = updateCategories(state, state.groups.filter(g => g.id !== 'vacía'));
  assert.deepEqual(next.habits, state.habits);
  assert.equal(next.groups.length, 3);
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
  assert.equal(migrated.version, 4);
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

function numericNotebook(comparison = 'at-least', target = 4) {
  const state = createInitialState('2026-11-01');
  state.habits.push({ id: 'horas', name: 'Horas trabajadas', note: '', group: 'mente', color: COLORS[0], icon: 'book', days: [0,1,2,3,4,5,6], created: '2026-11-01', start: '2026-11-01', kind: 'number', target, comparison, unit: 'horas' });
  return state;
}
test('las cantidades aceptan decimales en español, cero y rechazan valores inválidos', () => {
  assert.equal(parseQuantity('4,5'), 4.5);
  assert.equal(parseQuantity('.25'), .25);
  assert.equal(parseQuantity('0'), 0);
  for (const invalid of ['', ' ', '-2', '4,5,6', 'Infinity', NaN, Infinity, null]) assert.throws(() => parseQuantity(invalid));
});
test('el objetivo mínimo se completa por cantidad, conserva el valor y no duplica finalizaciones', () => {
  const state = numericNotebook();
  recordNumber(state, 'horas', '2026-11-28', '3,5', '2026-11-30');
  assert.equal(numberValue(state,'horas','2026-11-28'), 3.5);
  assert.equal(isDone(state,'horas','2026-11-28'), false);
  recordNumber(state,'horas','2026-11-28','4','2026-11-30');
  recordNumber(state,'horas','2026-11-28','4,5','2026-11-30');
  assert.equal(isDone(state,'horas','2026-11-28'), true);
  assert.deepEqual(state.entries['2026-11-28'], ['horas']);
  assert.deepEqual(progress(state,'2026-11-28'), { done:1,total:7 });
  recordNumber(state,'horas','2026-11-28','2','2026-11-30');
  assert.equal(isDone(state,'horas','2026-11-28'), false);
  assert.equal(numberValue(state,'horas','2026-11-28'), 2);
});
test('el máximo es inclusivo y un cero registrado se distingue de un día sin registro', () => {
  const state = numericNotebook('at-most', 0);
  assert.equal(isDone(state,'horas','2026-11-28'), false);
  recordNumber(state,'horas','2026-11-28',0,'2026-11-30');
  assert.equal(isDone(state,'horas','2026-11-28'), true);
  const rows = habitHistory(state,'horas',2026,10,'2026-11-30');
  assert.equal(rows.find(r => r.date === '2026-11-28').value,0);
  assert.equal(rows.find(r => r.date === '2026-11-27').recorded,false);
  recordNumber(state,'horas','2026-11-28',1,'2026-11-30');
  assert.equal(isDone(state,'horas','2026-11-28'), false);
});
test('las entregas pendientes y completadas conservan un texto independiente por día', () => {
  const state = numericNotebook();
  state.habits.push({ ...state.habits.at(-1), id:'entrega', name:'Entrega diaria', kind:'text', icon:'art' });
  recordText(state,'entrega','2026-11-28','  Entregar el boceto  ',false,'2026-11-30');
  recordText(state,'entrega','2026-11-29','Enviar el presupuesto',true,'2026-11-30');
  assert.equal(isDone(state,'entrega','2026-11-28'), false);
  assert.equal(isDone(state,'entrega','2026-11-29'), true);
  recordText(state,'entrega','2026-11-28','Entregar el boceto',true,'2026-11-30');
  assert.equal(textValue(state,'entrega','2026-11-29').text,'Enviar el presupuesto');
  recordText(state,'entrega','2026-11-28','Entregar el boceto',false,'2026-11-30');
  const rows = habitHistory(state,'entrega',2026,10,'2026-11-30').filter(row=>row.recorded);
  assert.deepEqual(rows.map(row=>({date:row.date,text:row.text,done:row.done})),[
    {date:'2026-11-28',text:'Entregar el boceto',done:false},
    {date:'2026-11-29',text:'Enviar el presupuesto',done:true}
  ]);
});
test('el formato nuevo guarda e importa cantidades y textos sin perder las marcas antiguas', () => {
  const state = numericNotebook();
  state.habits.push({ ...state.habits.at(-1),id:'entrega',name:'Entrega',kind:'text',icon:'beauty' });
  state.entries['2026-11-01'] = ['agua'];
  recordNumber(state,'horas','2026-11-28','3,25','2026-11-30');
  recordText(state,'entrega','2026-11-29','Preparar la entrega',false,'2026-11-30');
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(numberValue(restored,'horas','2026-11-28'),3.25);
  assert.deepEqual(textValue(restored,'entrega','2026-11-29'), {text:'Preparar la entrega',done:false});
  assert.deepEqual(restored.entries['2026-11-01'], ['agua']);
  const old = createInitialState('2026-11-01'); old.version=2; delete old.numberLogs; delete old.textLogs;
  old.entries['2026-11-29'] = ['leer'];
  const migrated = validateState(old);
  assert.equal(migrated.version,4);
  assert.deepEqual(migrated.entries['2026-11-29'],['leer']);
  assert.deepEqual(migrated.numberLogs,{});
  assert.deepEqual(migrated.textLogs,{});
});
test('borrar cantidades o entregas limpia solo el registro elegido y bloquea cambios de tipo con historial', () => {
  const state = numericNotebook();
  recordNumber(state,'horas','2026-11-28',0,'2026-11-30');
  recordNumber(state,'horas','2026-11-29',6,'2026-11-30');
  assert.throws(()=>assertKindChange(state,state.habits.at(-1),'text'), /registros/);
  removeCompletion(state,'horas','2026-11-28');
  assert.equal(numberValue(state,'horas','2026-11-28'),undefined);
  assert.equal(numberValue(state,'horas','2026-11-29'),6);
  assert.equal(isDone(state,'horas','2026-11-29'),true);
  const before = structuredClone(state);
  assert.throws(()=>recordNumber(state,'horas','2026-12-01',4,'2026-11-30'));
  assert.throws(()=>recordNumber(state,'horas','2026-11-29','-1','2026-11-30'));
  assert.deepEqual(state,before);
});
test('los archivos con cantidades, objetivos o entregas corruptos se rechazan', () => {
  const state = numericNotebook();
  const badGoal = structuredClone(state); badGoal.habits.at(-1).target = -1;
  assert.throws(()=>validateState(badGoal));
  const badValue = structuredClone(state); badValue.numberLogs['2026-11-28'] = {horas:'3,5'};
  assert.throws(()=>validateState(badValue));
  const wrongHabit = structuredClone(state); wrongHabit.numberLogs['2026-11-28'] = {agua:3};
  assert.throws(()=>validateState(wrongHabit));
  const badText = structuredClone(state); badText.habits.push({...state.habits.at(-1),id:'texto',kind:'text'}); badText.textLogs['2026-11-28']={texto:{text:'',done:true}};
  assert.throws(()=>validateState(badText));
});

function timeNotebook(targetTime = '09:00') {
  const state = createInitialState('2026-12-01');
  state.habits.push({ ...state.habits[0], id:'inicio', name:'Empezar a trabajar', kind:'time', targetTime, icon:'neck' });
  return state;
}

test('la hora límite incluye el objetivo y distingue antes, después y ausencia de registro', () => {
  const state = timeNotebook();
  assert.equal(isDone(state,'inicio','2026-12-01'),false);
  for (const [time,done] of [['08:59',true],['09:00',true],['09:01',false]]) {
    recordTime(state,'inicio','2026-12-01',time,'2026-12-02');
    assert.equal(isDone(state,'inicio','2026-12-01'),done);
    assert.equal(timeValue(state,'inicio','2026-12-01'),time);
    assert.equal(state.entries['2026-12-01'].filter(id=>id==='inicio').length,Number(done));
  }
  assert.equal(habitHistory(state,'inicio',2026,11,'2026-12-02')[0].time,'09:01');
});

test('las horas se comparan como horas del mismo día, incluso a medianoche y al final del día', () => {
  const midnight = timeNotebook('00:00');
  recordTime(midnight,'inicio','2026-12-01','00:00','2026-12-02');
  assert.equal(isDone(midnight,'inicio','2026-12-01'),true);
  recordTime(midnight,'inicio','2026-12-02','00:01','2026-12-02');
  assert.equal(isDone(midnight,'inicio','2026-12-02'),false);
  const end = timeNotebook('23:59');
  recordTime(end,'inicio','2026-12-01','23:59','2026-12-02');
  assert.equal(isDone(end,'inicio','2026-12-01'),true);
});

test('los registros de hora inválidos, futuros o sin programación no modifican el cuaderno', () => {
  const state = timeNotebook();
  const before = structuredClone(state);
  for (const invalid of ['', '9:00', '24:00', '09:60', '09:00:30', 900, null]) {
    assert.throws(()=>parseTime(invalid));
    assert.throws(()=>recordTime(state,'inicio','2026-12-01',invalid,'2026-12-02'));
  }
  assert.throws(()=>recordTime(state,'inicio','2026-12-03','09:00','2026-12-02'));
  assert.throws(()=>recordTime(state,'inicio','2026-11-30','09:00','2026-12-02'));
  assert.deepEqual(state,before);
});

test('guardar, cambiar el objetivo e importar conserva las horas y recalcula su cumplimiento', () => {
  const state = timeNotebook();
  state.entries['2026-12-01'] = ['agua'];
  recordTime(state,'inicio','2026-12-01','08:45','2026-12-02');
  recordTime(state,'inicio','2026-12-02','09:15','2026-12-02');
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(timeValue(restored,'inicio','2026-12-01'),'08:45');
  assert.equal(timeValue(restored,'inicio','2026-12-02'),'09:15');
  assert.equal(restored.habits.at(-1).icon,'neck');
  restored.habits.at(-1).targetTime = '08:30';
  const updated = validateState(restored);
  assert.equal(isDone(updated,'inicio','2026-12-01'),false);
  assert.deepEqual(updated.entries['2026-12-01'],['agua']);
  assert.equal(timeValue(updated,'inicio','2026-12-01'),'08:45');
  assert.throws(()=>assertKindChange(updated,updated.habits.at(-1),'check'),/registros/);
  removeCompletion(updated,'inicio','2026-12-02');
  assert.equal(timeValue(updated,'inicio','2026-12-02'),undefined);
  assert.equal(timeValue(updated,'inicio','2026-12-01'),'08:45');
});

test('se migran los datos de la versión 3 y se rechazan horas u objetivos corruptos', () => {
  const old = numericNotebook(); old.version=3; delete old.timeLogs;
  recordNumber(old,'horas','2026-11-28','4,5','2026-12-02');
  const migrated = validateState(JSON.parse(JSON.stringify(old)));
  assert.equal(migrated.version,4);
  assert.deepEqual(migrated.timeLogs,{});
  assert.equal(numberValue(migrated,'horas','2026-11-28'),4.5);
  const badGoal = timeNotebook('24:00');
  assert.throws(()=>validateState(badGoal));
  const badRecord = timeNotebook(); badRecord.timeLogs['2026-12-01']={inicio:'09:70'};
  assert.throws(()=>validateState(badRecord));
  const wrongHabit = timeNotebook(); wrongHabit.timeLogs['2026-12-01']={agua:'09:00'};
  assert.throws(()=>validateState(wrongHabit));
});

test('el historial muestra las horas guardadas y no ofrece acciones de registro', () => {
  const state = timeNotebook();
  recordTime(state,'inicio','2026-12-01','09:15','2026-12-02');
  const html = renderHabitHistory(state,state.habits.at(-1),new Date(2026,11,1,12),'2026-12-02');
  assert.match(html,/09:15/);
  assert.match(html,/09:00 o antes/);
  assert.match(html,/>NC<\/abbr>/);
  assert.match(html,/<time datetime="2026-12-01"[^>]*>1<\/time>/);
  assert.doesNotMatch(html,/detail-date|record-form|Registrar/);
});

test('las notas diarias se guardan por fecha para entregas completadas y pendientes', () => {
  const state = createInitialState('2026-12-01');
  state.habits.push({...state.habits[0],id:'entrega-notas',kind:'text'});
  recordText(state,'entrega-notas','2026-12-01','Preparar el boceto',false,'2026-12-04','  Me faltó tiempo.  ');
  recordText(state,'entrega-notas','2026-12-02','Enviar el boceto',true,'2026-12-04','Reservé una hora sin interrupciones.');
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(textValue(restored,'entrega-notas','2026-12-01').note,'Me faltó tiempo.');
  assert.equal(isDone(restored,'entrega-notas','2026-12-01'),false);
  assert.equal(isDone(restored,'entrega-notas','2026-12-02'),true);
  assert.deepEqual(habitHistory(restored,'entrega-notas',2026,11,'2026-12-04').filter(r=>r.recorded).map(r=>r.note),['Me faltó tiempo.','Reservé una hora sin interrupciones.']);
  recordText(restored,'entrega-notas','2026-12-01','Preparar el boceto',true,'2026-12-04','');
  assert.equal(textValue(restored,'entrega-notas','2026-12-01').note,undefined);
  assert.equal(textValue(restored,'entrega-notas','2026-12-02').note,'Reservé una hora sin interrupciones.');
});

test('las notas son opcionales, se validan antes de guardar y se muestran como texto en el historial', () => {
  const state = createInitialState('2026-12-01');
  state.habits.push({...state.habits[0],id:'entrega-notas',kind:'text'});
  recordText(state,'entrega-notas','2026-12-01','Boceto',false,'2026-12-04');
  const before = structuredClone(state);
  for (const note of [null, 123, 'x'.repeat(1001)]) assert.throws(()=>recordText(state,'entrega-notas','2026-12-01','Boceto',true,'2026-12-04',note));
  assert.deepEqual(state,before);
  const invalid = structuredClone(state); invalid.textLogs['2026-12-01']['entrega-notas'].note={};
  assert.throws(()=>validateState(invalid));
  recordText(state,'entrega-notas','2026-12-01','Boceto',true,'2026-12-04','Una pausa\n<script>alert(1)</script>');
  const html = renderHabitHistory(state,state.habits.at(-1),new Date(2026,11,1,12),'2026-12-04');
  assert.match(html,/Notas/);
  assert.match(html,/Una pausa\n&lt;script&gt;/);
  assert.doesNotMatch(html,/<script>/);
});

test('editar el símbolo de ejercicio conserva el tipo y los registros guardados', () => {
  const state = createInitialState('2026-12-01');
  const exercise = state.habits.find(h=>h.kind==='exercise');
  recordExercise(state,exercise.id,'2026-12-01','gac','2026-12-04');
  exercise.icon = 'neck';
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.habits.find(h=>h.id===exercise.id).icon,'neck');
  assert.equal(exerciseType(restored,exercise.id,'2026-12-01').short,'GAC');
  assert.equal(isDone(restored,exercise.id,'2026-12-01'),true);
});

test('el historial incluye los días sin registrar de todos los tipos, con hoy pendiente y ayer no completado', () => {
  const types = [undefined,'number','text','time','exercise'];
  for (const kind of types) {
    const state = createInitialState('2026-12-01');
    const habit = {...state.habits[0],id:'historial-diario',...(kind ? {kind} : {}),...(kind==='number' ? {target:0,comparison:'at-most',unit:'horas'} : {}),...(kind==='time' ? {targetTime:'09:00'} : {})};
    state.habits.push(habit);
    if (!kind) state.entries['2026-12-02']=[habit.id];
    if (kind==='number') recordNumber(state,habit.id,'2026-12-02',0,'2026-12-04');
    if (kind==='text') recordText(state,habit.id,'2026-12-02','Enviar el trabajo',true,'2026-12-04','Pude concentrarme.');
    if (kind==='time') recordTime(state,habit.id,'2026-12-02','09:00','2026-12-04');
    if (kind==='exercise') recordExercise(state,habit.id,'2026-12-02','gac','2026-12-04');
    const before = structuredClone(state);
    const html = renderHabitHistory(state,habit,new Date(2026,11,1,12),'2026-12-04');
    assert.equal((html.match(/<time datetime=/g)||[]).length,4,kind||'check');
    assert.equal((html.match(/>NC<\/abbr>/g)||[]).length,2,kind||'check');
    assert.equal((html.match(/>C<\/abbr>/g)||[]).length,1,kind||'check');
    assert.equal((html.match(/>P<\/abbr>/g)||[]).length,1,kind||'check');
    assert.doesNotMatch(html,/datetime="2026-12-05"/);
    assert.deepEqual(state,before);
  }
});

test('el cambio de día y año reclasifica lo pendiente sin inventar cantidades ni borrar notas', () => {
  const state = createInitialState('2026-12-31');
  const habit = {...state.habits[0],id:'cierre',kind:'text'};
  state.habits.push(habit);
  recordText(state,habit.id,'2026-12-31','Terminar el informe',false,'2026-12-31','Faltaron datos.');
  const month = new Date(2026,11,1,12);
  const current = renderHabitHistory(state,habit,month,'2026-12-31');
  const next = renderHabitHistory(state,habit,month,'2027-01-01');
  assert.match(current,/>P<\/abbr>/);
  assert.doesNotMatch(current,/>NC<\/abbr>/);
  assert.match(next,/>NC<\/abbr>/);
  assert.match(next,/class="history-notes"/);
  assert.match(next,/Notas del día/);
  assert.match(next,/Faltaron datos\./);
  assert.equal(textValue(state,habit.id,'2026-12-31').note,'Faltaron datos.');
  const numeric = {...habit,id:'cantidad',kind:'number',target:0,comparison:'at-most',unit:'horas'};
  state.habits.push(numeric);
  const numericHtml = renderHabitHistory(state,numeric,month,'2027-01-01');
  assert.match(numericHtml,/>NC<\/abbr>/);
  assert.match(numericHtml,/<td class="history-value">—<\/td>/);
  assert.doesNotMatch(numericHtml,/<rect class="chart-bar/);
});

test('los días de descanso, anteriores al inicio y futuros no figuran como incumplidos', () => {
  const state = createInitialState('2026-12-01');
  const habit = {...state.habits[0],id:'solo-miercoles',kind:'text',start:'2026-12-02',days:[3]};
  state.habits.push(habit);
  const html = renderHabitHistory(state,habit,new Date(2026,11,1,12),'2026-12-04');
  assert.equal((html.match(/<time datetime=/g)||[]).length,1);
  assert.match(html,/datetime="2026-12-02"/);
  for (const date of ['2026-12-01','2026-12-03','2026-12-04','2026-12-09']) assert.equal(html.includes('datetime="'+date+'"'),false);
  assert.match(html,/>NC<\/abbr>/);
});

test('el historial compacto mantiene objetivo, nota y estado en una sola fila por día', () => {
  const state = createInitialState('2026-12-01');
  const habit = {...state.habits[0],id:'historial-compacto',kind:'text'};
  state.habits.push(habit);
  recordText(state,habit.id,'2026-12-03','Hacer el boceto',false,'2026-12-04','Faltó tiempo.');
  recordText(state,habit.id,'2026-12-04','Enviar el boceto',true,'2026-12-04','Reservé dos horas.');
  const html = renderHabitHistory(state,habit,new Date(2026,11,1,12),'2026-12-04');
  const rows = [...html.matchAll(/<tr class="history-entry">([\s\S]*?)<\/tr>/g)].map(match=>match[1]);
  assert.equal(rows.length,4);
  for (const row of rows) assert.equal((row.match(/<td[ >]/g)||[]).length,4);
  const missed = rows.find(row=>row.includes('datetime="2026-12-03"'));
  assert.match(missed,/>3<\/time>/);
  assert.match(missed,/Hacer el boceto/);
  assert.match(missed,/<td class="history-notes">Faltó tiempo\.<\/td>/);
  assert.match(missed,/>NC<\/abbr>/);
  const completed = rows.find(row=>row.includes('datetime="2026-12-04"'));
  assert.match(completed,/Enviar el boceto/);
  assert.match(completed,/Reservé dos horas\./);
  assert.match(completed,/>C<\/abbr>/);
  assert.doesNotMatch(html,/history-note-row|colspan=/);
});

test('el rango numérico incluye ambos límites y excluye las cantidades que quedan fuera', () => {
  const state = numericNotebook('range',4);
  state.habits.at(-1).targetMax=6;
  for (const [amount,done] of [['3,99',false],['4',true],['5,5',true],['6',true],['6,01',false]]) {
    recordNumber(state,'horas','2026-11-28',amount,'2026-11-30');
    assert.equal(isDone(state,'horas','2026-11-28'),done,amount);
    assert.equal((state.entries['2026-11-28']||[]).filter(id=>id==='horas').length,Number(done));
  }
  assert.equal(numberValue(state,'horas','2026-11-28'),6.01);
  assert.equal(isDone(state,'horas','2026-11-29'),false);
});

test('los rangos admiten decimales y cero sin confundir un día sin registro con un objetivo completado', () => {
  const state = numericNotebook('range',1.5);
  state.habits.at(-1).targetMax=2.75;
  for (const [amount,done] of [['1,49',false],['1,5',true],['2,75',true],['2,76',false]]) {
    recordNumber(state,'horas','2026-11-28',amount,'2026-11-30');
    assert.equal(isDone(state,'horas','2026-11-28'),done);
  }
  const zero = numericNotebook('range',0); zero.habits.at(-1).targetMax=0;
  assert.equal(isDone(zero,'horas','2026-11-28'),false);
  recordNumber(zero,'horas','2026-11-28',0,'2026-11-30');
  assert.equal(isDone(zero,'horas','2026-11-28'),true);
  recordNumber(zero,'horas','2026-11-28',1,'2026-11-30');
  assert.equal(isDone(zero,'horas','2026-11-28'),false);
});

test('se validan los límites del rango y las copias anteriores conservan sus objetivos', () => {
  for (const invalid of [undefined,null,'6',NaN,Infinity,-1,3]) {
    const state = numericNotebook('range',4); state.habits.at(-1).targetMax=invalid;
    const before = structuredClone(state);
    assert.throws(()=>validateState(state));
    assert.deepEqual(state,before);
  }
  for (const comparison of ['at-least','at-most']) {
    const original = numericNotebook(comparison,4);
    recordNumber(original,'horas','2026-11-28',5,'2026-11-30');
    const restored = validateState(JSON.parse(JSON.stringify(original)));
    assert.equal(restored.habits.at(-1).comparison,comparison);
    assert.equal(restored.habits.at(-1).target,4);
    assert.equal(restored.habits.at(-1).targetMax,undefined);
    assert.equal(numberValue(restored,'horas','2026-11-28'),5);
    assert.equal(isDone(restored,'horas','2026-11-28'),comparison==='at-least');
  }
});

test('el rango se exporta, importa y representa en el gráfico sin perder los registros al editarlo', () => {
  const state = numericNotebook('range',4); state.habits.at(-1).targetMax=6;
  recordNumber(state,'horas','2026-11-28',5,'2026-11-30');
  recordNumber(state,'horas','2026-11-29',7,'2026-11-30');
  const restored = validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.habits.at(-1).targetMax,6);
  assert.equal(isDone(restored,'horas','2026-11-28'),true);
  assert.equal(isDone(restored,'horas','2026-11-29'),false);
  const html = renderHabitHistory(restored,restored.habits.at(-1),new Date(2026,10,1,12),'2026-11-30');
  assert.match(html,/Entre 4 y 6 horas/);
  assert.match(html,/class="chart-range"/);
  assert.equal((html.match(/<rect class="chart-bar/g)||[]).length,2);
  restored.habits.at(-1).targetMax=8;
  const wider = validateState(restored);
  assert.equal(isDone(wider,'horas','2026-11-29'),true);
  assert.equal(wider.entries['2026-11-29'].includes('horas'),true);
  assert.equal(numberValue(wider,'horas','2026-11-29'),7);
  wider.habits.at(-1).comparison='at-most';
  const single = validateState(wider);
  assert.equal(single.habits.at(-1).targetMax,undefined);
  assert.equal(numberValue(single,'horas','2026-11-29'),7);
  assert.equal(isDone(single,'horas','2026-11-29'),false);
});
