import { DEMO_STORAGE_KEY, SCHEDULE } from './config.js';
import { configuredSlots, limaToday } from './calendar.js';

export class BookingError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'BookingError';
    this.code = code;
  }
}

// El adaptador guarda solo IDs opacos de operación y slots; jamás el payload personal.
export function createDemoApi({ storage = globalThis.localStorage, failureMode = '', now = () => new Date() } = {}) {
  let failureUsed = false;
  const inFlight = new Map();

  function readBookings() {
    try {
      const data = JSON.parse(storage.getItem(DEMO_STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data.filter(item =>
        typeof item?.slotId === 'string' && typeof item?.submissionId === 'string') : [];
    } catch {
      throw new BookingError('STORAGE_ERROR', 'No se pudo acceder al almacenamiento.');
    }
  }

  function writeBookings(bookings) {
    try {
      storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      throw new BookingError('STORAGE_ERROR', 'No se pudo guardar la reserva.');
    }
  }

  function allSlots() {
    const reserved = new Set([
      ...SCHEDULE.initiallyReservedSlotIds,
      ...readBookings().map(item => item.slotId),
    ]);
    return configuredSlots().map(slot => ({
      ...slot, status: reserved.has(slot.slotId) ? 'reserved' : 'available',
    }));
  }

  async function getAvailability({ month = SCHEDULE.month, timeZone = SCHEDULE.timeZone } = {}) {
    if (month !== SCHEDULE.month || timeZone !== SCHEDULE.timeZone) {
      throw new BookingError('VALIDATION_ERROR', 'Mes o zona horaria no admitidos.');
    }
    return { mode: 'demo', timeZone: SCHEDULE.timeZone, slots: allSlots() };
  }

  async function performBooking(payload) {
    const { submissionId, teacher, answers, booking } = payload || {};
    if (!submissionId || !teacher?.fullName || !teacher?.whatsapp || !answers || !booking?.slotId) {
      throw new BookingError('VALIDATION_ERROR', 'Faltan datos para confirmar la reserva.');
    }
    const existing = readBookings().find(item => item.submissionId === submissionId);
    if (existing) {
      if (existing.slotId !== booking.slotId) {
        throw new BookingError('VALIDATION_ERROR', 'El identificador ya pertenece a otro horario.');
      }
      const slot = configuredSlots().find(item => item.slotId === existing.slotId);
      return { mode: 'demo', submissionId, bookingId: `demo-${submissionId}`, slot };
    }
    const slot = allSlots().find(item => item.slotId === booking.slotId);
    if (!slot || slot.date < limaToday(now()) || slot.status !== 'available' ||
        slot.date !== booking.date || slot.startTime !== booking.startTime ||
        slot.endTime !== booking.endTime || booking.timeZone !== SCHEDULE.timeZone) {
      throw new BookingError('SLOT_UNAVAILABLE', 'Ese horario ya no está disponible. Elige otro.');
    }
    if (!failureUsed && failureMode === 'conflict-once') {
      failureUsed = true;
      writeBookings([...readBookings(), { slotId: slot.slotId, submissionId: `conflict-${crypto.randomUUID()}` }]);
      throw new BookingError('SLOT_UNAVAILABLE', 'Ese horario acaba de ocuparse. Elige otro.');
    }
    if (!failureUsed && failureMode === 'error-once') {
      failureUsed = true;
      throw new BookingError('NETWORK_ERROR', 'No pudimos confirmar la reserva. Inténtalo de nuevo.');
    }
    writeBookings([...readBookings(), { slotId: slot.slotId, submissionId }]);
    if (!failureUsed && failureMode === 'uncertain-once') {
      failureUsed = true;
      throw new BookingError('NETWORK_ERROR', 'La confirmación se interrumpió. Reintenta para comprobar el resultado.');
    }
    return { mode: 'demo', submissionId, bookingId: `demo-${submissionId}`, slot };
  }

  function submitBooking(payload) {
    const id = payload?.submissionId;
    if (inFlight.has(id)) return inFlight.get(id);
    const promise = performBooking(payload).finally(() => inFlight.delete(id));
    inFlight.set(id, promise);
    return promise;
  }

  return { getAvailability, submitBooking };
}

const demoMode = new URLSearchParams(globalThis.location?.search || '').get('demoFailure') || '';
const localDemo = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname) && new URLSearchParams(globalThis.location?.search || '').get('demo') === '1';
const demoApi = localDemo ? createDemoApi({ failureMode: demoMode }) : null;

async function requestApi(path, options = {}) {
  let response;
  try { response = await fetch(path, { ...options, cache: 'no-store' }); }
  catch { throw new BookingError('NETWORK_ERROR', 'No se pudo conectar. Inténtalo de nuevo.'); }
  let result;
  try { result = await response.json(); }
  catch { throw new BookingError('NETWORK_ERROR', 'La respuesta del servicio no fue válida. Inténtalo de nuevo.'); }
  if (!response.ok || result?.ok !== true) {
    const code = result?.error?.code || 'NETWORK_ERROR';
    throw new BookingError(code, result?.error?.message || 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
  return result.data;
}

export async function getAvailability({ month = SCHEDULE.month, timeZone = SCHEDULE.timeZone } = {}) {
  if (demoApi) return demoApi.getAvailability({ month, timeZone });
  const yearMonth = `${SCHEDULE.year}-${String(month).padStart(2, '0')}`;
  return requestApi(`/api/availability?month=${encodeURIComponent(yearMonth)}&timeZone=${encodeURIComponent(timeZone)}`);
}

export async function submitBooking(payload) {
  if (demoApi) return demoApi.submitBooking(payload);
  return requestApi('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
}
