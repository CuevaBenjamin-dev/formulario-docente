import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyAnswers, diagnosticRoute, selectActivity, updateMeasuredAnswers,
  measurementCopy, needsMeasurement,
} from '../js/questions.js';
import { configuredSlots, dayStatus, limaToday, mondayOffset } from '../js/calendar.js';
import { normalizeWhatsapp } from '../js/validation.js';
import { createDemoApi } from '../js/api.js';

const now = () => new Date('2026-12-05T18:00:00Z');
function fakeStorage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}
function payload(slot, id = 'op-1') {
  return {
    schemaVersion: 1, submissionId: id,
    teacher: { fullName: 'Docente de Prueba', whatsapp: '+51900000000' },
    answers: { ...createEmptyAnswers(), professionalContext: 'Primaria', activities: ['unknown'] },
    booking: { ...slot },
  };
}

test('identificación: WhatsApp local e internacional, y entradas inválidas', () => {
  assert.equal(normalizeWhatsapp('900 000 000'), '+51900000000');
  assert.equal(normalizeWhatsapp('+51 (900) 000-000'), '+51900000000');
  assert.equal(normalizeWhatsapp('0044 7700 900123'), '+447700900123');
  assert.equal(normalizeWhatsapp('+51'), null);
  assert.equal(normalizeWhatsapp('900abc000'), null);
  assert.equal(normalizeWhatsapp(''), null);
});

test('ruta normal y omisión condicional de P04/P05', () => {
  const answers = createEmptyAnswers();
  assert.deepEqual(diagnosticRoute(answers), ['p01', 'p02', 'p03', 'p06', 'p07']);
  updateMeasuredAnswers(answers, { activities: ['materials'] });
  assert.deepEqual(diagnosticRoute(answers), ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07']);
  updateMeasuredAnswers(answers, { activities: ['unknown'] });
  assert.equal(answers.frequency, null);
  assert.equal(answers.timeSpent, null);
  assert.deepEqual(diagnosticRoute(answers), ['p01', 'p02', 'p03', 'p06', 'p07']);
});

test('P03: selección excluyente y Otra sin texto', () => {
  assert.deepEqual(selectActivity(['materials'], 'unknown'), ['unknown']);
  assert.deepEqual(selectActivity(['unknown'], 'slides'), ['slides']);
  assert.deepEqual(selectActivity(['unknown'], 'unknown'), []);
  const answers = { ...createEmptyAnswers(), activities: ['other'] };
  assert.equal(needsMeasurement(answers), false);
  updateMeasuredAnswers(answers, { otherActivity: 'Diseñar rúbricas' });
  assert.equal(needsMeasurement(answers), true);
  assert.deepEqual(measurementCopy(answers).labels, ['Diseñar rúbricas']);
  updateMeasuredAnswers(answers, { activities: [], otherActivity: '' });
  assert.equal(answers.otherActivity, '');
  assert.equal(needsMeasurement(answers), false);
});

test('redacción dinámica para una, dos, varias y otra tarea', () => {
  const a = createEmptyAnswers();
  a.activities = ['materials'];
  assert.match(measurementCopy(a).frequency, /creas fichas y materiales didácticos/);
  assert.match(measurementCopy(a).time, /en un día en que los preparas/);
  a.activities = ['materials', 'slides'];
  assert.match(measurementCopy(a).frequency, / o creas diapositivas/);
  assert.match(measurementCopy(a).time, /en total/);
  a.activities = ['planning', 'materials'];
  assert.equal(measurementCopy(a).labels.length, 2); // texto largo: etiquetas visibles
  a.activities = ['materials', 'slides', 'files'];
  assert.equal(measurementCopy(a).labels.length, 3);
  a.activities = ['materials', 'other'];
  a.otherActivity = 'Diseñar rúbricas';
  assert.deepEqual(measurementCopy(a).labels, ['Crear fichas y materiales didácticos', 'Diseñar rúbricas']);
});

test('invalidación selectiva sin perder P06/P07 ni invalidar por orden', () => {
  const a = { ...createEmptyAnswers(), activities: ['materials', 'slides'], frequency: '1_day',
    timeSpent: 'up_to_30_min', programs: ['canva'], expectations: 'Aprender a planificar' };
  updateMeasuredAnswers(a, { activities: ['slides', 'materials'] });
  assert.equal(a.frequency, '1_day');
  assert.equal(a.timeSpent, 'up_to_30_min');
  updateMeasuredAnswers(a, { activities: ['slides', 'other'], otherActivity: 'Diseñar rúbricas' });
  assert.equal(a.frequency, null);
  assert.equal(a.timeSpent, null);
  assert.deepEqual(a.programs, ['canva']);
  assert.equal(a.expectations, 'Aprender a planificar');
  a.frequency = 'unknown';
  a.timeSpent = 'unknown';
  updateMeasuredAnswers(a, { otherActivity: 'Preparar rúbricas' });
  assert.equal(a.frequency, null);
  assert.equal(a.timeSpent, null);
});

test('calendario de diciembre, hora de Lima y días bloqueados', () => {
  assert.equal(limaToday(new Date('2026-12-06T02:00:00Z')), '2026-12-05');
  assert.equal(mondayOffset('2026-12-01'), 1);
  const slots = configuredSlots().map(slot => ({ ...slot, status: 'available' }));
  assert.deepEqual(slots.filter(slot => slot.date === '2026-12-07').map(slot => slot.startTime), ['15:00', '15:45', '16:30']);
  assert.equal(dayStatus('2026-12-04', slots, '2026-12-05'), 'past');
  assert.equal(dayStatus('2026-12-06', slots, '2026-12-05'), 'closed');
  assert.equal(dayStatus('2026-12-07', slots.map(slot => slot.date === '2026-12-07' ? { ...slot, status: 'reserved' } : slot), '2026-12-05'), 'full');
});

test('demo: disponibilidad, reserva única, recarga y mismo ID idempotente', async () => {
  const storage = fakeStorage();
  const api = createDemoApi({ storage, now });
  const slot = (await api.getAvailability()).slots.find(item => item.slotId === '2026-12-07T15:00');
  assert.equal(slot.status, 'available');
  assert.equal((await api.getAvailability()).slots.find(item => item.slotId === '2026-12-08T15:00').status, 'reserved');
  const [first, duplicate] = await Promise.all([api.submitBooking(payload(slot)), api.submitBooking(payload(slot))]);
  assert.equal(first.bookingId, duplicate.bookingId);
  assert.equal(JSON.parse(storage.getItem('docente-demo-bookings-v1')).length, 1);
  const reloaded = createDemoApi({ storage, now });
  assert.equal((await reloaded.getAvailability()).slots.find(item => item.slotId === slot.slotId).status, 'reserved');
  assert.equal((await reloaded.submitBooking(payload(slot))).bookingId, first.bookingId);
  await assert.rejects(reloaded.submitBooking(payload(slot, 'op-2')), error => error.code === 'SLOT_UNAVAILABLE');
  assert.doesNotMatch(storage.getItem('docente-demo-bookings-v1'), /Docente de Prueba|900000000/);
});

test('demo: error, reintento y resultado incierto', async () => {
  const slot = configuredSlots().find(item => item.slotId === '2026-12-07T15:45');
  for (const failureMode of ['error-once', 'uncertain-once']) {
    const storage = fakeStorage();
    const api = createDemoApi({ storage, now, failureMode });
    await assert.rejects(api.submitBooking(payload(slot)), error => error.code === 'NETWORK_ERROR');
    const result = await api.submitBooking(payload(slot));
    assert.equal(result.slot.slotId, slot.slotId);
    assert.equal(JSON.parse(storage.getItem('docente-demo-bookings-v1')).length, 1);
  }
});

test('demo: conflicto marca el slot y permite escoger otro', async () => {
  const storage = fakeStorage();
  const api = createDemoApi({ storage, now, failureMode: 'conflict-once' });
  const slot = configuredSlots().find(item => item.slotId === '2026-12-07T15:00');
  await assert.rejects(api.submitBooking(payload(slot)), error => error.code === 'SLOT_UNAVAILABLE');
  assert.equal((await api.getAvailability()).slots.find(item => item.slotId === slot.slotId).status, 'reserved');
  const next = configuredSlots().find(item => item.slotId === '2026-12-07T15:45');
  assert.equal((await api.submitBooking(payload(next, 'op-2'))).slot.slotId, next.slotId);
});
