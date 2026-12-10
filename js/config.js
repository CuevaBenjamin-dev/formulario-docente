// Agenda local de demostración. La disponibilidad real proviene de Google Sheets.
export const SCHEDULE = Object.freeze({
  year: 2026,
  month: 12,
  timeZone: 'America/Lima',
  firstDate: '2026-12-11',
  lastDate: '2026-12-20',
  weekdays: [0, 1, 2, 3, 4, 5, 6], // domingo = 0
  closedDates: [],
  extraDates: [],
  sessionMinutes: 35,
  breakMinutes: 10,
  weekdayBlocks: [{ startTime: '19:30', sessionCount: 4 }],
  weekendBlocks: [
    { startTime: '15:40', sessionCount: 4 },
    { startTime: '20:30', sessionCount: 3 },
  ],
  initiallyReservedSlotIds: [],
  maxDirectQuestionLength: 150,
});

export const DEMO_STORAGE_KEY = 'docente-demo-bookings-v1';
