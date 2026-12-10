import { SCHEDULE } from './config.js';

export function limaToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHEDULE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}

export function monthDates(year = SCHEDULE.year, month = SCHEDULE.month) {
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: count }, (_, index) =>
    `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`);
}

export function mondayOffset(date) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return (weekday + 6) % 7;
}

export function isConfiguredDay(date) {
  if (SCHEDULE.closedDates.includes(date)) return false;
  if (SCHEDULE.extraDates.includes(date)) return true;
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return date >= SCHEDULE.firstDate && date <= SCHEDULE.lastDate && SCHEDULE.weekdays.includes(weekday);
}

export function addMinutes(time, minutes) {
  const [hour, minute] = time.split(':').map(Number);
  const total = hour * 60 + minute + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function configuredSlots() {
  return monthDates().filter(isConfiguredDay).flatMap(date => {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const blocks = weekday === 0 || weekday === 6 ? SCHEDULE.weekendBlocks : SCHEDULE.weekdayBlocks;
    const startTimes = blocks.flatMap(block => Array.from({ length: block.sessionCount }, (_, index) =>
      addMinutes(block.startTime, index * (SCHEDULE.sessionMinutes + SCHEDULE.breakMinutes))));
    return startTimes.map(startTime => ({
    slotId: `${date}T${startTime}`,
    date, startTime,
    endTime: addMinutes(startTime, SCHEDULE.sessionMinutes),
    timeZone: SCHEDULE.timeZone,
    }));
  });
}

export function formatTime(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'a. m.' : 'p. m.'}`;
}

export function formatRange(slot) {
  return `${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`;
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${date}T12:00:00Z`));
}

export function dayStatus(date, slots, today = limaToday()) {
  if (date < today) return 'past';
  const daySlots = slots.filter(slot => slot.date === date);
  if (!daySlots.length) return 'closed';
  return daySlots.some(slot => slot.status === 'available') ? 'available' : 'full';
}
