import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import worker, { configured, redirectTarget } from '../worker/index.js';
import { getAvailability as browserAvailability, submitBooking as browserBooking } from '../js/api.js';

const sheetSource = await readFile(new URL('../integration/Code.gs', import.meta.url), 'utf8');
const context = vm.createContext({ Date, Set, Map, Error, JSON, String, Number, Array, isNaN, ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ text, setMimeType() { return this; } }) } });
vm.runInContext(`${sheetSource}\nglobalThis.probe = { validate_, doPost, enabledSlots_, future_, safe_, booking_, availability_, setupSpreadsheet, onEdit };`, context);

function payload() {
  return { schemaVersion: 1, submissionId: '12345678-1234-4234-8234-123456789abc', teacher: { fullName: 'Docente Ficticio', whatsapp: '+51 900 123 456' }, answers: { professionalContext: 'Primaria', aiExperience: 'other_ai', otherAiTool: 'Gemini', activities: ['unknown'], otherActivity: '', frequency: null, timeSpent: null, programs: [], otherPrograms: '', expectations: '' }, booking: { slotId: '2026-12-18T15:00', date: '2026-12-18', startTime: '15:00', endTime: '15:50', timeZone: 'America/Lima' } };
}

test('Apps Script valida el payload y rechaza horarios o respuestas incompatibles', () => {
  const valid = context.probe.validate_(payload());
  assert.equal(valid.teacher.whatsapp, '+51900123456');
  for (const change of [
    data => { data.booking.endTime = '15:40'; },
    data => { data.answers.activities = ['unknown', 'materials']; },
    data => { data.answers.aiExperience = 'invalid'; },
    data => { data.answers.frequency = '1_day'; },
    data => { data.answers.p08 = 'valor no esperado'; },
  ]) {
    const data = payload(); change(data);
    assert.throws(() => context.probe.validate_(data));
  }
  assert.equal(context.probe.safe_('=IMPORTXML("x")'), "'=IMPORTXML(\"x\")");
});

test('Apps Script no devuelve detalles internos al faltar credencial', () => {
  context.PropertiesService = { getScriptProperties: () => ({ getProperty: () => 'secret-from-properties' }) };
  const response = context.probe.doPost({ postData: { contents: JSON.stringify({ operation: 'availability', secret: 'wrong' }) } });
  assert.equal(JSON.parse(response.text).error.code, 'UNAUTHORIZED');
  assert.equal(response.text.includes('secret-from-properties'), false);
});

test('setupSpreadsheet completa columnas técnicas parciales sin duplicarlas', () => {
  const answers = ['ID de reserva','Fecha de registro','Nombre y apellido','WhatsApp','Nivel y área','Experiencia con IA','Otra herramienta de IA','Actividades a facilitar','Otra actividad','Frecuencia','Tiempo invertido','Programas habituales','Otros programas','Expectativas','Fecha de sesión','Hora de inicio','Hora de finalización','Estado de reserva','Contactado por WhatsApp','slotId'];
  const availability = ['Fecha','Inicio','Fin','Estado'];
  const sheet = headers => ({
    getLastColumn: () => headers.length, getLastRow: () => 1, getMaxRows: () => 10,
    getRange: (_row, column, _count = 1, width = 1) => ({
      getDisplayValues: () => [headers.slice(column - 1, column - 1 + width)],
      setValue: value => { headers[column - 1] = value; },
      setNumberFormat() {},
    }),
  });
  const book = { getSheetByName: name => name === 'Respuestas' ? sheet(answers) : sheet(availability), getName: () => 'Hoja ficticia' };
  context.SpreadsheetApp = { openById: () => book, flush() {} };
  context.PropertiesService = { getScriptProperties: () => ({ getProperty: () => 'fictitious-id' }) };
  context.probe.setupSpreadsheet();
  context.probe.setupSpreadsheet();
  assert.deepEqual(answers.slice(19), ['slotId','submissionId','schemaVersion','payloadHash']);
  assert.deepEqual(availability, ['Fecha','Inicio','Fin','Estado']);
});

test('Una disponibilidad nueva se convierte en estado calculado en la misma columna', () => {
  const headers = ['ID de reserva','Fecha de registro','Nombre y apellido','WhatsApp','Nivel y área','Experiencia con IA','Otra herramienta de IA','Actividades a facilitar','Otra actividad','Frecuencia','Tiempo invertido','Programas habituales','Otros programas','Expectativas','Fecha de sesión','Hora de inicio','Hora de finalización','Estado de reserva','Contactado por WhatsApp','submissionId','slotId','schemaVersion','payloadHash'];
  let formula = '';
  const cell = { getValue: () => 'DISPONIBLE', setFormula: value => { formula = value; } };
  const sheet = { getName: () => 'Disponibilidad', getRange: () => cell };
  const answers = { getLastColumn: () => headers.length, getRange: () => ({ getDisplayValues: () => [headers] }) };
  context.probe.onEdit({ range: { getSheet: () => sheet, getColumn: () => 4, getLastColumn: () => 4, getRow: () => 8, getLastRow: () => 8 }, source: { getSheetByName: () => answers } });
  assert.match(formula, /Respuestas!\$U\$2:\$U/);
  assert.match(formula, /"RESERVADO"/);
  assert.match(formula, /"PASADO"/);
});

test('Apps Script guarda una fila, devuelve el mismo resultado al reintentar y rechaza un horario ocupado', () => {
  const answerHeaders = ['ID de reserva','Fecha de registro','Nombre y apellido','WhatsApp','Nivel y área','Experiencia con IA','Otra herramienta de IA','Actividades a facilitar','Otra actividad','Frecuencia','Tiempo invertido','Programas habituales','Otros programas','Expectativas','Fecha de sesión','Hora de inicio','Hora de finalización','Estado de reserva','Contactado por WhatsApp','submissionId','slotId','schemaVersion','payloadHash'];
  const answerRows = [answerHeaders];
  const availabilityRows = [['Fecha','Inicio','Fin','Estado'], ['2099-12-18','15:00','15:50','DISPONIBLE'], ['2099-12-18','15:45','16:35','BLOQUEADO'], ['2099-12-18','16:30','17:20','RESERVADO']];
  function sheet(rows) {
    return {
      getLastColumn: () => rows[0].length, getLastRow: () => rows.length,
      getRange(r, c, count = 1, width = 1) {
        return {
          getDisplayValues: () => rows.slice(r - 1, r - 1 + count).map(row => row.slice(c - 1, c - 1 + width)),
          getValues: () => rows.slice(r - 1, r - 1 + count).map(row => row.slice(c - 1, c - 1 + width)),
          setNumberFormat: () => this,
          setValues(values) { rows[r - 1] = values[0]; return this; },
        };
      },
    };
  }
  const answers = sheet(answerRows), availability = sheet(availabilityRows);
  context.SpreadsheetApp = { openById: () => ({ getSheetByName: name => name === 'Respuestas' ? answers : availability }), flush() {} };
  context.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  context.PropertiesService = { getScriptProperties: () => ({ getProperty: key => key === 'SPREADSHEET_ID' ? 'fictitious-id' : 'x'.repeat(32) }) };
  context.Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256' },
    computeDigest: (_algorithm, value) => [...createHash('sha256').update(value).digest()].map(byte => byte > 127 ? byte - 256 : byte),
    formatDate: (date, _zone, pattern) => {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
      const part = key => parts.find(item => item.type === key).value;
      return pattern === 'HH:mm' ? `${part('hour')}:${part('minute')}` : `${part('year')}-${part('month')}-${part('day')}`;
    },
  };
  const data = payload();
  data.booking = { slotId: '2099-12-18T15:00', date: '2099-12-18', startTime: '15:00', endTime: '15:50', timeZone: 'America/Lima' };
  const first = context.probe.booking_(data);
  assert.equal(answerRows.length, 2);
  assert.equal(context.probe.booking_(data).bookingId, first.bookingId);
  assert.equal(answerRows.length, 2);
  const second = structuredClone(data); second.submissionId = '87654321-1234-4234-8234-123456789abc';
  assert.throws(() => context.probe.booking_(second), { publicCode: 'SLOT_UNAVAILABLE' });
  const altered = structuredClone(data); altered.teacher.fullName = 'Otro Docente';
  assert.throws(() => context.probe.booking_(altered), { publicCode: 'VALIDATION_ERROR' });
  const slots = context.probe.availability_({ month: '2099-12', timeZone: 'America/Lima' }).slots;
  assert.equal(slots.find(item => item.slotId === data.booking.slotId).status, 'reserved');
  assert.equal(slots.find(item => item.startTime === '15:45').status, 'blocked');
  assert.equal(slots.find(item => item.startTime === '16:30').status, 'reserved');
});

test('Worker valida origen y configuración de redirección', async () => {
  assert.equal(configured({ APPS_SCRIPT_URL: 'https://script.google.com/macros/s/ABC123/exec', API_SECRET: 'x'.repeat(32) }), true);
  assert.equal(redirectTarget('https://evil.example/path', 'https://script.google.com'), null);
  const response = await worker.fetch(new Request('https://docentes.valana.tech/api/bookings', { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' }), {});
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('Worker entrega el secreto solo a Apps Script y no sigue redirecciones arbitrarias', async () => {
  const oldFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return new Response(null, { status: 302, headers: { Location: 'https://evil.example/result' } });
  };
  try {
    const env = { APPS_SCRIPT_URL: 'https://script.google.com/macros/s/ABC123/exec', API_SECRET: 'x'.repeat(32) };
    const response = await worker.fetch(new Request('https://docentes.valana.tech/api/availability?month=2026-12&timeZone=America%2FLima'), env);
    assert.equal(response.status, 502);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url.includes(env.API_SECRET), false);
    assert.equal(JSON.parse(calls[0].options.body).secret, env.API_SECRET);
    assert.equal((await response.text()).includes(env.API_SECRET), false);
  } finally { globalThis.fetch = oldFetch; }
});

test('El frontend conserva el contrato de disponibilidad, reserva y conflicto HTTP', async () => {
  const oldFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    if (String(path).startsWith('/api/availability')) return Response.json({ ok: true, data: { mode: 'live', timeZone: 'America/Lima', slots: [] } });
    return Response.json({ ok: false, error: { code: 'SLOT_UNAVAILABLE', message: 'Horario ocupado.' } }, { status: 409 });
  };
  try {
    assert.equal((await browserAvailability()).mode, 'live');
    assert.match(calls[0].path, /month=2026-12/);
    await assert.rejects(browserBooking(payload()), { code: 'SLOT_UNAVAILABLE', message: 'Horario ocupado.' });
    assert.equal(calls[1].path, '/api/bookings');
    assert.equal(JSON.parse(calls[1].options.body).submissionId, payload().submissionId);
  } finally { globalThis.fetch = oldFetch; }
});
