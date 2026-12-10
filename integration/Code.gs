/* Copiar en el proyecto Apps Script vinculado a la hoja existente. Zona: America/Lima. */
const TZ = 'America/Lima';
const RESP_HEADERS = ['ID de reserva','Fecha de registro','Nombre y apellido','WhatsApp','Nivel y área','Experiencia con IA','Otra herramienta de IA','Actividades a facilitar','Otra actividad','Frecuencia','Tiempo invertido','Programas habituales','Otros programas','Expectativas','Fecha de sesión','Hora de inicio','Hora de finalización','Estado de reserva','Contactado por WhatsApp'];
const AVAIL_HEADERS = ['Fecha','Inicio','Fin','Estado'];
const TECH_HEADERS = ['submissionId','slotId','schemaVersion','payloadHash'];
const ACTIVITIES = ['materials','planning','slides','files','adapt','assessment','reports','other','unknown'];
const PROGRAMS = ['microsoft_office','google_workspace','canva','ai_chat'];
const EXPERIENCE = ['never','sometimes','frequently_work','chatgpt_only','other_ai'];
const FREQUENCY = ['5_plus_days','2_4_days','1_day','less_than_1_day','unknown'];
const TIME = ['up_to_30_min','30_to_60_min','1_to_2_hours','over_2_hours','unknown'];
const ANSWER_KEYS = ['professionalContext','aiExperience','otherAiTool','activities','otherActivity','frequency','timeSpent','programs','otherPrograms','expectations'];

function setupSpreadsheet() {
  const book = openBook_();
  const answers = requiredSheet_(book, 'Respuestas', RESP_HEADERS);
  const availability = requiredSheet_(book, 'Disponibilidad', AVAIL_HEADERS);
  const headers = answers.getRange(1, 1, 1, answers.getLastColumn()).getDisplayValues()[0];
  TECH_HEADERS.forEach(name => {
    if (!headers.includes(name)) {
      const column = answers.getLastColumn() + 1;
      answers.getRange(1, column).setValue(name);
      headers.push(name);
    }
  });
  answers.getRange(2, 4, answers.getMaxRows() - 1, 1).setNumberFormat('@');
  TECH_HEADERS.forEach(name => {
    answers.getRange(2, headers.indexOf(name) + 1, answers.getMaxRows() - 1, 1).setNumberFormat('@');
  });
  availability.getRange(2, 1, availability.getMaxRows() - 1, 3).setNumberFormat('@');
  syncAvailabilityStatus_(availability, columnMap_(answers).slotId + 1);
  SpreadsheetApp.flush();
  return { ok: true, spreadsheet: book.getName(), technicalColumns: TECH_HEADERS };
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 20000) return json_(false, null, 'INVALID_REQUEST', 'Solicitud inválida.');
    const request = JSON.parse(raw);
    const secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');
    if (!secret || typeof request.secret !== 'string' || request.secret !== secret) return json_(false, null, 'UNAUTHORIZED', 'Solicitud no autorizada.');
    if (request.operation === 'availability') return json_(true, availability_(request));
    if (request.operation === 'booking') return json_(true, booking_(request.payload));
    return json_(false, null, 'INVALID_REQUEST', 'Operación no admitida.');
  } catch (error) {
    if (error && error.publicCode) return json_(false, null, error.publicCode, error.publicMessage);
    return json_(false, null, 'SERVICE_ERROR', 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
}

function json_(ok, data, code, message) {
  return ContentService.createTextOutput(JSON.stringify(ok ? { ok: true, data: data } : { ok: false, error: { code: code, message: message } }))
    .setMimeType(ContentService.MimeType.JSON);
}

function fail_(code, message) {
  const error = new Error(message);
  error.publicCode = code;
  error.publicMessage = message;
  throw error;
}

function openBook_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) fail_('SERVICE_ERROR', 'Servicio no configurado.');
  return SpreadsheetApp.openById(id);
}

function requiredSheet_(book, name, expected) {
  const sheet = book.getSheetByName(name);
  if (!sheet || sheet.getLastColumn() < expected.length) fail_('SERVICE_ERROR', 'Estructura de hoja no disponible.');
  const headers = sheet.getRange(1, 1, 1, expected.length).getDisplayValues()[0];
  expected.forEach((value, index) => { if (headers[index] !== value) fail_('SERVICE_ERROR', 'Estructura de hoja no disponible.'); });
  return sheet;
}

function columnMap_(sheet) {
  const names = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const map = {};
  names.forEach((name, index) => { map[name] = index; });
  TECH_HEADERS.forEach(name => { if (map[name] === undefined) fail_('SERVICE_ERROR', 'Ejecuta setupSpreadsheet antes de usar el servicio.'); });
  return map;
}

function sheetDate_(value) {
  return value instanceof Date ? Utilities.formatDate(value, TZ, 'yyyy-MM-dd') : String(value || '').trim();
}
function sheetTime_(value) {
  return value instanceof Date ? Utilities.formatDate(value, TZ, 'HH:mm') : String(value || '').trim();
}
function future_(date, time) {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const current = Utilities.formatDate(new Date(), TZ, 'HH:mm');
  return date > today || (date === today && time > current);
}
function minutes_(time) { return Number(time.slice(0, 2)) * 60 + Number(time.slice(3)); }
function validDate_(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validTime_(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }

function columnLetter_(number) {
  let result = '';
  while (number > 0) {
    number--;
    result = String.fromCharCode(65 + number % 26) + result;
    number = Math.floor(number / 26);
  }
  return result;
}

function availabilityStatusFormula_(row, slotColumn) {
  const date = 'A' + row;
  const start = 'B' + row;
  const booked = 'COUNTIFS(Respuestas!$' + slotColumn + '$2:$' + slotColumn + ';' + date + '&"T"&' + start + ';Respuestas!$R$2:$R;"CONFIRMADA")>0';
  const started = 'DATE(VALUE(LEFT(' + date + ';4));VALUE(MID(' + date + ';6;2));VALUE(RIGHT(' + date + ';2)))+TIME(VALUE(LEFT(' + start + ';2));VALUE(RIGHT(' + start + ';2));0)<=NOW()';
  return '=IF(' + date + '="";"";IF(' + booked + ';"RESERVADO";IF(' + started + ';"PASADO";"DISPONIBLE")))';
}

function syncAvailabilityStatus_(sheet, slotColumnIndex) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const range = sheet.getRange(2, 4, lastRow - 1, 1);
  const values = range.getValues();
  const slotColumn = columnLetter_(slotColumnIndex);
  range.setValues(values.map((row, index) => {
    const status = String(row[0] || '').trim().toUpperCase();
    return [status === 'DISPONIBLE' || status === 'RESERVADO' || status === 'PASADO'
      ? availabilityStatusFormula_(index + 2, slotColumn) : row[0]];
  }));
}

function onEdit(e) {
  if (!e || !e.range || e.range.getSheet().getName() !== 'Disponibilidad' || e.range.getColumn() > 4 || e.range.getLastColumn() < 4) return;
  const answers = e.source.getSheetByName('Respuestas');
  if (!answers) return;
  const slotColumn = columnLetter_(columnMap_(answers).slotId + 1);
  const first = Math.max(2, e.range.getRow());
  const last = e.range.getLastRow();
  for (let row = first; row <= last; row++) {
    const cell = e.range.getSheet().getRange(row, 4);
    if (String(cell.getValue() || '').trim().toUpperCase() === 'DISPONIBLE') cell.setFormula(availabilityStatusFormula_(row, slotColumn));
  }
}

function enabledSlots_(book) {
  const sheet = requiredSheet_(book, 'Disponibilidad', AVAIL_HEADERS);
  if (sheet.getLastRow() < 2) return [];
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  const slots = new Map();
  rows.forEach(row => {
    const date = sheetDate_(row[0]);
    const startTime = sheetTime_(row[1]);
    const endTime = sheetTime_(row[2]);
    const state = String(row[3] || '').trim().toUpperCase();
    if (!validDate_(date) || !validTime_(startTime) || !validTime_(endTime) || minutes_(endTime) - minutes_(startTime) !== 35) return;
    const slotId = date + 'T' + startTime;
    const status = state === 'DISPONIBLE' ? 'available' : state === 'RESERVADO' ? 'reserved' : 'blocked';
    const prior = slots.get(slotId);
    slots.set(slotId, { slotId, date, startTime, endTime, timeZone: TZ, status: prior && prior.status === 'blocked' ? 'blocked' : status });
  });
  return Array.from(slots.values()).filter(slot => future_(slot.date, slot.startTime));
}

function responseRows_(book) {
  const sheet = requiredSheet_(book, 'Respuestas', RESP_HEADERS);
  const map = columnMap_(sheet);
  const rows = sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  return { sheet, map, rows };
}

function confirmedSlot_(row, map) {
  if (String(row[17] || '').trim().toUpperCase() !== 'CONFIRMADA') return '';
  const stored = String(row[map.slotId] || '').trim();
  if (stored) return stored;
  const date = sheetDate_(row[14]);
  const time = sheetTime_(row[15]);
  return validDate_(date) && validTime_(time) ? date + 'T' + time : '';
}

function availability_(request) {
  if (request.timeZone !== TZ || !/^\d{4}-\d{2}$/.test(request.month || '')) fail_('VALIDATION_ERROR', 'Mes o zona horaria no válidos.');
  const book = openBook_();
  const slots = enabledSlots_(book);
  const responses = responseRows_(book);
  const reserved = new Set(responses.rows.map(row => confirmedSlot_(row, responses.map)).filter(Boolean));
  return { mode: 'live', timeZone: TZ, slots: slots.filter(slot => slot.date.startsWith(request.month)).map(slot => ({ ...slot, status: slot.status === 'blocked' ? 'blocked' : slot.status === 'reserved' || reserved.has(slot.slotId) ? 'reserved' : 'available' })) };
}

function plain_(value, max, required) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail_('VALIDATION_ERROR', 'Revisa los datos del formulario.');
  return value.trim();
}
function choice_(value, options, required) {
  if (!required && value == null) return null;
  if (!options.includes(value)) fail_('VALIDATION_ERROR', 'Revisa las respuestas del formulario.');
  return value;
}
function choices_(value, options) {
  if (!Array.isArray(value) || value.length > options.length || new Set(value).size !== value.length || value.some(item => !options.includes(item))) fail_('VALIDATION_ERROR', 'Revisa las respuestas del formulario.');
  return value;
}
function phone_(value) {
  const raw = plain_(value, 35, true);
  if (!/^\+?[\d\s().-]+$/.test(raw) || (raw.match(/\+/g) || []).length > 1) fail_('VALIDATION_ERROR', 'Revisa el número de WhatsApp.');
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  else if (!raw.startsWith('+') && digits.length === 9 && digits.startsWith('9')) digits = '51' + digits;
  if (!/^[1-9]\d{7,14}$/.test(digits)) fail_('VALIDATION_ERROR', 'Revisa el número de WhatsApp.');
  return '+' + digits;
}

function validate_(input) {
  if (!input || input.schemaVersion !== 1 || !/^[a-f\d]{8}-[a-f\d-]{27,40}$/i.test(input.submissionId || '')) fail_('VALIDATION_ERROR', 'Solicitud inválida.');
  const teacher = input.teacher || {};
  const source = input.answers || {};
  const booking = input.booking || {};
  if (Array.isArray(source) || Object.keys(source).some(key => !ANSWER_KEYS.includes(key))) fail_('VALIDATION_ERROR', 'Revisa las respuestas del formulario.');
  const answers = {
    professionalContext: plain_(source.professionalContext, 220, true),
    aiExperience: choice_(source.aiExperience, EXPERIENCE, true),
    otherAiTool: plain_(source.otherAiTool || '', 180, false),
    activities: choices_(source.activities, ACTIVITIES),
    otherActivity: plain_(source.otherActivity || '', 180, false),
    frequency: choice_(source.frequency, FREQUENCY, false),
    timeSpent: choice_(source.timeSpent, TIME, false),
    programs: choices_(source.programs, PROGRAMS),
    otherPrograms: plain_(source.otherPrograms || '', 180, false),
    expectations: plain_(source.expectations || '', 500, false),
  };
  if (!answers.activities.length || (answers.activities.includes('unknown') && answers.activities.length !== 1)) fail_('VALIDATION_ERROR', 'Revisa las actividades seleccionadas.');
  if (answers.aiExperience !== 'other_ai' && answers.otherAiTool) fail_('VALIDATION_ERROR', 'Revisa la herramienta de IA.');
  if (!answers.activities.includes('other') && answers.otherActivity) fail_('VALIDATION_ERROR', 'Revisa las actividades seleccionadas.');
  const measured = answers.activities.some(item => item !== 'other' && item !== 'unknown') || !!answers.otherActivity;
  if (measured !== !!answers.frequency || measured !== !!answers.timeSpent) fail_('VALIDATION_ERROR', 'Revisa las respuestas de frecuencia y tiempo.');
  if (booking.timeZone !== TZ || !validDate_(booking.date) || !validTime_(booking.startTime) || !validTime_(booking.endTime) || minutes_(booking.endTime) - minutes_(booking.startTime) !== 35 || booking.slotId !== booking.date + 'T' + booking.startTime) fail_('VALIDATION_ERROR', 'Horario inválido.');
  return { schemaVersion: 1, submissionId: input.submissionId, teacher: { fullName: plain_(teacher.fullName, 120, true), whatsapp: phone_(teacher.whatsapp) }, answers, booking: { slotId: booking.slotId, date: booking.date, startTime: booking.startTime, endTime: booking.endTime, timeZone: TZ } };
}

function hash_(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(value));
  return bytes.map(byte => ('0' + (byte & 255).toString(16)).slice(-2)).join('');
}
function safe_(value) {
  const text = String(value == null ? '' : value);
  return /^[=+\-@]/.test(text.trimStart()) ? "'" + text : text;
}

function booking_(raw) {
  const payload = validate_(raw);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) fail_('BUSY', 'El servicio está ocupado. Inténtalo de nuevo.');
  try {
    const book = openBook_();
    const responses = responseRows_(book);
    const fingerprint = hash_(payload);
    const existing = responses.rows.find(row => String(row[responses.map.submissionId] || '') === payload.submissionId);
    if (existing) {
      if (String(existing[responses.map.payloadHash] || '') !== fingerprint) fail_('VALIDATION_ERROR', 'El identificador ya corresponde a otra reserva.');
      return { mode: 'live', submissionId: payload.submissionId, bookingId: String(existing[0]), slot: payload.booking };
    }
    const slot = enabledSlots_(book).find(item => item.slotId === payload.booking.slotId);
    if (!slot || slot.status !== 'available' || slot.endTime !== payload.booking.endTime) fail_('SLOT_UNAVAILABLE', 'Ese horario ya no está disponible. Elige otro.');
    if (responses.rows.some(row => confirmedSlot_(row, responses.map) === slot.slotId)) fail_('SLOT_UNAVAILABLE', 'Ese horario ya no está disponible. Elige otro.');
    const row = Array(responses.sheet.getLastColumn()).fill('');
    const bookingId = 'FD-' + payload.submissionId;
    const a = payload.answers;
    const values = [bookingId, new Date(), safe_(payload.teacher.fullName), safe_(payload.teacher.whatsapp), safe_(a.professionalContext), a.aiExperience, safe_(a.otherAiTool), safe_(a.activities.join(', ')), safe_(a.otherActivity), a.frequency || '', a.timeSpent || '', safe_(a.programs.join(', ')), safe_(a.otherPrograms), safe_(a.expectations), slot.date, slot.startTime, slot.endTime, 'CONFIRMADA', 'NO'];
    values.forEach((value, index) => { row[index] = value; });
    row[responses.map.submissionId] = payload.submissionId;
    row[responses.map.slotId] = slot.slotId;
    row[responses.map.schemaVersion] = '1';
    row[responses.map.payloadHash] = fingerprint;
    const target = responses.sheet.getLastRow() + 1;
    responses.sheet.getRange(target, 4).setNumberFormat('@');
    TECH_HEADERS.forEach(name => responses.sheet.getRange(target, responses.map[name] + 1).setNumberFormat('@'));
    responses.sheet.getRange(target, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
    return { mode: 'live', submissionId: payload.submissionId, bookingId, slot: payload.booking };
  } finally {
    lock.releaseLock();
  }
}
