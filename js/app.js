import { SCHEDULE } from './config.js';
import {
  ACTIVITY_OPTIONS, EXPERIENCE_OPTIONS, FREQUENCY_OPTIONS, TIME_OPTIONS, PROGRAM_OPTIONS,
  createEmptyAnswers, selectActivity, updateMeasuredAnswers, diagnosticRoute, measurementCopy, QUESTION_IDS,
} from './questions.js';
import { getAvailability, submitBooking } from './api.js';
import { dayStatus, formatDate, formatRange, limaToday, mondayOffset, monthDates } from './calendar.js';
import { normalizeWhatsapp } from './validation.js';

const app = document.querySelector('#app');
const state = {
  screen: 'welcome', question: null, teacher: { fullName: '', whatsapp: '' },
  answers: createEmptyAnswers(), availability: [], loadingAvailability: false, availabilityFailed: false,
  date: null, slotId: null, operationId: null, isSubmitting: false,
  notice: '', confirmed: null,
};
let currentStepKey = '';
let restoringHistory = false;
let renderedDepth = 0;
let transitionDirection = 'forward';
let previousProgress = 0;

function focusScreen(selector = 'h1') {
  requestAnimationFrame(() => {
    const target = app.querySelector(selector) || app.querySelector('h1');
    if (target) {
      if (!target.matches('button, input, textarea')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });
}

const inputTrace = '<svg class="input-trace" aria-hidden="true"><rect class="trace-track" fill="none"></rect><path class="trace-line" pathLength="100" fill="none"></path></svg>';

function guideFollowup(field) {
  requestAnimationFrame(() => {
    if (!field.isConnected) return;
    const guide = field.querySelector('.input-guide');
    const svg = guide.querySelector('svg');
    const { width, height } = guide.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.querySelectorAll('rect').forEach(rect => {
      rect.setAttribute('x', '2');
      rect.setAttribute('y', '2');
      rect.setAttribute('width', String(width - 4));
      rect.setAttribute('height', String(height - 4));
      rect.setAttribute('rx', '9');
    });
    svg.querySelector('.trace-line').setAttribute('d', `M ${width / 2} 2 H ${width - 11} Q ${width - 2} 2 ${width - 2} 11 V ${height - 11} Q ${width - 2} ${height - 2} ${width - 11} ${height - 2} H 11 Q 2 ${height - 2} 2 ${height - 11} V 11 Q 2 2 11 2 H ${width / 2}`);
    field.classList.add('guided-followup');
    const footerHeight = document.querySelector('.site-footer')?.getBoundingClientRect().height || 0;
    const needed = field.getBoundingClientRect().bottom - (window.innerHeight - footerHeight - 16);
    if (needed > 0) window.scrollBy({ top: needed, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
}

function renderWelcome() {
  app.innerHTML = `
    <section class="hero" aria-labelledby="welcome-title">
      <div class="hero-graphic" aria-hidden="true"></div>
      <div class="hero-inner"><div class="hero-presentation">
        <p class="eyebrow">INTELIGENCIA ARTIFICIAL PARA DOCENTES</p>
        <h1 id="welcome-title">¡Personalicemos tu <em>primera sesión!</em></h1>
        <p class="lead">Me gustaría conocer un poco sobre ti y tu forma de trabajar para preparar una sesión enfocada en lo que realmente necesitas.</p>
        </div><div class="hero-actions">
          <p class="hero-time"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 6v6l4 3"></path></svg><span>1–2 minutos aprox.</span></p>
          <button class="button button-accent" id="start" type="button"><span>Comenzar</span><span class="hero-arrow" aria-hidden="true">→</span></button>
          <p class="hero-note">No necesitas conocimientos previos de IA.</p>
        </div>
      </div>
    </section>`;
  app.querySelector('#start').addEventListener('click', () => {
    state.screen = 'identify';
    render();
  });
}

function flowTop(stage, progress = null) {
  return `<div class="topline"><button class="back" id="back" type="button"><span aria-hidden="true">←</span> Volver</button><span class="stage">${stage}</span></div>${progress === null ? '' : `<div class="progress-track" role="progressbar" aria-label="Progreso del diagnóstico" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><div class="progress-fill" style="width:${progress}%"></div></div>`}`;
}

function wireBack() {
  app.querySelector('#back')?.addEventListener('click', goBack);
}

function showFieldError(input, output, message) {
  input.setAttribute('aria-invalid', 'true');
  output.textContent = message;
  input.focus();
}

function renderIdentify() {
  app.innerHTML = `<section class="flow" aria-labelledby="screen-title">
    ${flowTop('01 / Identificación')}
    <h1 id="screen-title">Primero, cuéntame quién eres.</h1>
    <p class="lead">Así podré preparar tu sesión y comunicarme contigo.</p>
    <form id="identify-form" class="question-body" novalidate>
      <div class="field"><label for="full-name">Nombre y apellido</label>
        <input class="text-input" id="full-name" name="fullName" autocomplete="name" maxlength="120" required>
        <p class="field-error" id="name-error" aria-live="polite"></p></div>
      <div class="field"><label for="whatsapp">Número de WhatsApp</label>
        <input class="text-input" id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+51 900 000 000" maxlength="35" required>
        <p class="field-error" id="phone-error" aria-live="polite"></p></div>
      <div class="actions"><button class="button" type="submit">Continuar <span aria-hidden="true">→</span></button></div>
    </form>
  </section>`;
  const name = app.querySelector('#full-name');
  const phone = app.querySelector('#whatsapp');
  name.value = state.teacher.fullName;
  phone.value = state.teacher.whatsapp || '+51 ';
  phone.addEventListener('paste', event => {
    if (phone.value.trim() !== '+51') return;
    const pasted = event.clipboardData.getData('text').trim();
    const digits = pasted.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(pasted) || digits.length < 8) return;
    event.preventDefault();
    phone.value = pasted.startsWith('+') || pasted.startsWith('00') ? pasted : digits.length === 9 && digits.startsWith('9') ? `+51 ${pasted}` : digits.startsWith('51') ? `+${pasted}` : pasted;
    phone.dispatchEvent(new Event('input', { bubbles: true }));
  });
  name.addEventListener('input', () => { state.teacher.fullName = name.value; name.removeAttribute('aria-invalid'); app.querySelector('#name-error').textContent = ''; state.operationId = null; });
  phone.addEventListener('input', () => { state.teacher.whatsapp = phone.value; phone.removeAttribute('aria-invalid'); app.querySelector('#phone-error').textContent = ''; state.operationId = null; });
  app.querySelector('#identify-form').addEventListener('submit', event => {
    event.preventDefault();
    const fullName = name.value.trim().replace(/\s+/g, ' ');
    const whatsapp = normalizeWhatsapp(phone.value);
    if (!fullName) return showFieldError(name, app.querySelector('#name-error'), 'Escribe tu nombre y apellido para continuar.');
    if (!whatsapp) return showFieldError(phone, app.querySelector('#phone-error'), 'Revisa el número. Incluye entre 8 y 15 dígitos y, si corresponde, el código de país.');
    state.teacher = { fullName, whatsapp };
    state.screen = 'question';
    state.question = 'p01';
    render();
  });
  wireBack();
}

function createChoices(options, selected, type, name, onChange) {
  const group = document.createElement('fieldset');
  group.className = 'choice-group';
  const legend = document.createElement('legend');
  legend.className = 'sr-only';
  legend.textContent = 'Opciones de respuesta';
  group.append(legend);
  for (const option of options) {
    const label = document.createElement('label');
    label.className = 'choice';
    const input = document.createElement('input');
    input.type = type;
    input.name = name;
    input.value = option.id;
    input.checked = Array.isArray(selected) ? selected.includes(option.id) : selected === option.id;
    const span = document.createElement('span');
    span.textContent = option.label;
    label.append(input, span);
    group.append(label);
    input.addEventListener('change', () => onChange(option.id));
  }
  return group;
}

function updateQuestionProgress() {
  const route = diagnosticRoute(state.answers);
  const step = route.indexOf(state.question) + 1;
  const total = ['p01', 'p02'].includes(state.question) || (state.question === 'p03' && !state.answers.activities.length) ? QUESTION_IDS.length : route.length;
  const percent = Math.round(100 * step / total);
  const stage = app.querySelector('.stage');
  const progress = app.querySelector('[role="progressbar"]');
  if (stage) stage.textContent = `Pregunta ${String(step).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  if (progress) {
    progress.setAttribute('aria-valuenow', String(percent));
    progress.querySelector('.progress-fill').style.width = `${percent}%`;
  }
  previousProgress = percent;
}

function nextQuestion() {
  const route = diagnosticRoute(state.answers);
  const index = route.indexOf(state.question);
  if (index < route.length - 1) {
    state.question = route[index + 1];
    render();
  } else {
    openCalendar();
  }
}

function goBack() {
  if (state.isSubmitting) return;
  if (history.state?.formStep && history.state.depth > 0) {
    history.back();
    return;
  }
  state.notice = '';
  if (state.screen === 'identify') state.screen = 'welcome';
  else if (state.screen === 'question') {
    const route = diagnosticRoute(state.answers);
    const index = route.indexOf(state.question);
    if (index <= 0) state.screen = 'identify';
    else state.question = route[index - 1];
  } else if (state.screen === 'calendar') {
    state.screen = 'question';
    state.question = 'p07';
  }
  render();
}

function renderQuestion() {
  const route = diagnosticRoute(state.answers);
  const step = route.indexOf(state.question) + 1;
  const total = ['p01', 'p02'].includes(state.question) || (state.question === 'p03' && !state.answers.activities.length) ? QUESTION_IDS.length : route.length;
  const progress = Math.round(100 * step / total);
  const titles = {
    p01: '¿En qué nivel y área enseñas?',
    p02: '¿Has utilizado inteligencia artificial, como ChatGPT o Gemini?',
    p03: '¿Qué actividades de tu trabajo te gustaría facilitar?',
    p06: '¿Qué programas utilizas normalmente en tu día a día?',
    p07: '¿Qué te gustaría aprender a hacer con inteligencia artificial?',
  };
  const copy = measurementCopy(state.answers);
  if (state.question === 'p04') titles.p04 = copy.frequency;
  if (state.question === 'p05') titles.p05 = copy.time;
  app.innerHTML = `<section class="flow" aria-labelledby="screen-title">
    ${flowTop(`Pregunta ${String(step).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, progress)}
    <h1 class="question-title" id="screen-title"></h1>
    <div class="question-body" id="question-body"></div>
  </section>`;
  const progressFill = app.querySelector('.progress-fill');
  progressFill.style.width = `${previousProgress}%`;
  requestAnimationFrame(() => {
    if (progressFill.isConnected) progressFill.style.width = `${progress}%`;
  });
  previousProgress = progress;
  app.querySelector('#screen-title').textContent = titles[state.question];
  const body = app.querySelector('#question-body');
  const q = state.question;
  if (q === 'p01') {
    body.innerHTML = `<form id="question-form" novalidate><div class="field"><label class="sr-only" for="context">Nivel y área</label><input class="text-input" id="context" placeholder="Ej. Primaria, 3.er grado, Matemática" maxlength="220" required><p class="field-error" id="context-error" aria-live="polite"></p></div><div class="actions"><button class="button" type="submit">Siguiente <span aria-hidden="true">→</span></button></div></form>`;
    const input = body.querySelector('#context');
    input.value = state.answers.professionalContext;
    input.addEventListener('input', () => { state.answers.professionalContext = input.value; input.removeAttribute('aria-invalid'); body.querySelector('#context-error').textContent = ''; state.operationId = null; });
    body.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) return showFieldError(input, body.querySelector('#context-error'), 'Cuéntame en qué nivel y área enseñas.');
      state.answers.professionalContext = value;
      nextQuestion();
    });
  } else if (q === 'p02' || q === 'p04' || q === 'p05') {
    if (q === 'p04' || q === 'p05') {
      if (copy.labels.length) {
        const context = document.createElement('div');
        context.className = 'task-context';
        context.innerHTML = '<p>ACTIVIDADES SELECCIONADAS</p>';
        const list = document.createElement('ul');
        for (const text of copy.labels) {
          const li = document.createElement('li');
          li.textContent = text;
          list.append(li);
        }
        context.append(list);
        body.append(context);
      }
      if (q === 'p05') {
        const hint = document.createElement('p');
        hint.className = 'choice-caption';
        hint.textContent = 'Incluye el tiempo de revisión, si corresponde';
        body.append(hint);
      }
    }
    const options = q === 'p02' ? EXPERIENCE_OPTIONS : q === 'p04' ? FREQUENCY_OPTIONS : TIME_OPTIONS;
    const key = q === 'p02' ? 'aiExperience' : q === 'p04' ? 'frequency' : 'timeSpent';
    const syncOtherAiTool = (guide = false) => {
      if (q !== 'p02') return;
      let field = body.querySelector('#other-ai-tool')?.closest('.field');
      if (state.answers.aiExperience !== 'other_ai') { field?.remove(); return; }
      if (field) return;
      field = document.createElement('div');
      field.className = 'field choice-followup';
      field.innerHTML = `<label for="other-ai-tool">¿Cuál herramienta de IA utilizaste?</label><div class="input-guide"><input class="text-input" id="other-ai-tool" maxlength="180" placeholder="Escribe cuál utilizaste">${inputTrace}</div>`;
      const input = field.querySelector('input');
      input.value = state.answers.otherAiTool;
      input.addEventListener('input', () => { state.answers.otherAiTool = input.value; state.operationId = null; });
      body.querySelector('.choice-group').after(field);
      if (guide) guideFollowup(field);
    };
    body.append(createChoices(options, state.answers[key], 'radio', q, id => {
      if (state.screen !== 'question' || state.question !== q) return;
      state.answers[key] = id;
      if (q === 'p02' && id !== 'other_ai') state.answers.otherAiTool = '';
      state.operationId = null;
      syncOtherAiTool(true);
      const next = document.querySelector('#footer-next');
      next.hidden = false;
      next.disabled = false;
    }));
    syncOtherAiTool();
  } else if (q === 'p03') {
    body.innerHTML = `<p class="choice-caption">Puedes seleccionar varias opciones</p>`;
    const syncOtherActivity = (guide = false) => {
      let field = body.querySelector('#other-activity')?.closest('.field');
      if (!state.answers.activities.includes('other')) { field?.remove(); return; }
      if (field) return;
      field = document.createElement('div');
      field.className = 'field choice-followup';
      field.innerHTML = `<label for="other-activity">¿Qué otra actividad?</label><div class="input-guide"><input class="text-input" id="other-activity" placeholder="¿Qué otra actividad?" maxlength="180">${inputTrace}</div><span class="field-hint">Opcional</span>`;
      const input = field.querySelector('input');
      input.value = state.answers.otherActivity;
      input.addEventListener('input', () => {
        updateMeasuredAnswers(state.answers, { otherActivity: input.value });
        state.operationId = null;
        updateQuestionProgress();
      });
      body.querySelector('.choice-group').after(field);
      if (guide) guideFollowup(field);
    };
    body.append(createChoices(ACTIVITY_OPTIONS, state.answers.activities, 'checkbox', 'activities', id => {
      if (state.screen !== 'question' || state.question !== 'p03') return;
      const activities = selectActivity(state.answers.activities, id);
      updateMeasuredAnswers(state.answers, { activities, otherActivity: activities.includes('other') ? state.answers.otherActivity : '' });
      state.operationId = null;
      body.querySelectorAll('.choice-group input').forEach(input => { input.checked = state.answers.activities.includes(input.value); });
      syncOtherActivity(true);
      body.querySelector('.form-error').textContent = '';
      updateQuestionProgress();
    }));
    syncOtherActivity();
    const error = document.createElement('p');
    error.className = 'form-error';
    error.setAttribute('aria-live', 'polite');
    body.append(error);
  } else if (q === 'p06') {
    body.innerHTML = `<p class="choice-caption">Puedes seleccionar varias opciones</p>`;
    body.append(createChoices(PROGRAM_OPTIONS, state.answers.programs, 'checkbox', 'programs', id => {
      state.answers.programs = state.answers.programs.includes(id)
        ? state.answers.programs.filter(item => item !== id)
        : [...state.answers.programs, id];
      state.operationId = null;
    }));
    const field = document.createElement('div');
    field.className = 'field choice-followup';
    field.innerHTML = `<label for="other-programs">¿Utilizas algún otro programa? <span class="label-optional">Opcional</span></label><input class="text-input" id="other-programs" placeholder="Ej. WhatsApp, Gemini, Zoom…" maxlength="180">`;
    const input = field.querySelector('input');
    input.value = state.answers.otherPrograms;
    input.addEventListener('input', () => { state.answers.otherPrograms = input.value; state.operationId = null; });
    body.append(field);
  } else if (q === 'p07') {
    body.innerHTML = `<p class="choice-caption">Opcional · Puedes contármelo con tus propias palabras</p><div class="field"><label class="sr-only" for="expectations">Expectativas de aprendizaje</label><textarea class="text-input" id="expectations" rows="4" maxlength="500" placeholder="Ej. Crear fichas con imágenes para mis estudiantes…"></textarea></div>`;
    const input = body.querySelector('#expectations');
    input.value = state.answers.expectations;
    input.addEventListener('input', () => { state.answers.expectations = input.value; state.operationId = null; });
    addActions(body, 'Elegir fecha', nextQuestion, 'Omitir', () => {
      state.answers.expectations = '';
      state.operationId = null;
      openCalendar();
    });
  }
  const footerNext = document.querySelector('#footer-next');
  const singleChoice = q === 'p02' || q === 'p04' || q === 'p05';
  document.body.dataset.question = q;
  footerNext.textContent = 'Siguiente →';
  footerNext.hidden = singleChoice && !state.answers[q === 'p02' ? 'aiExperience' : q === 'p04' ? 'frequency' : 'timeSpent'];
  footerNext.disabled = singleChoice && !state.answers[q === 'p02' ? 'aiExperience' : q === 'p04' ? 'frequency' : 'timeSpent'];
  footerNext.onclick = () => {
    if (q === 'p01') {
      body.querySelector('#question-form').requestSubmit();
      return;
    }
    if (q === 'p03' && !state.answers.activities.length) {
      body.querySelector('.form-error').textContent = 'Selecciona al menos una opción para continuar.';
      body.querySelector('input[type="checkbox"]')?.focus();
      return;
    }
    if (singleChoice && !state.answers[q === 'p02' ? 'aiExperience' : q === 'p04' ? 'frequency' : 'timeSpent']) return;
    nextQuestion();
  };
  wireBack();
}

function addActions(parent, primaryText, primaryAction, secondaryText, secondaryAction) {
  const actions = document.createElement('div');
  actions.className = 'actions';
  const primary = document.createElement('button');
  primary.type = 'button';
  primary.className = 'button';
  primary.textContent = primaryText;
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';
  primary.append(arrow);
  primary.addEventListener('click', primaryAction);
  actions.append(primary);
  if (secondaryText) {
    const secondary = document.createElement('button');
    secondary.type = 'button';
    secondary.className = 'button button-light';
    secondary.textContent = secondaryText;
    secondary.addEventListener('click', secondaryAction);
    actions.append(secondary);
  }
  parent.append(actions);
}

async function openCalendar() {
  state.screen = 'calendar';
  state.loadingAvailability = true;
  state.availabilityFailed = false;
  state.availability = [];
  state.notice = '';
  render();
  try {
    const result = await getAvailability({ month: SCHEDULE.month, timeZone: SCHEDULE.timeZone });
    if (state.screen !== 'calendar') return;
    state.availability = result.slots;
    if (state.slotId && !result.slots.some(slot => slot.slotId === state.slotId && slot.status === 'available')) {
      state.slotId = null;
      state.operationId = null;
      state.notice = 'El horario que habías elegido ya no está disponible. Selecciona otro.';
    }
  } catch (error) {
    state.availabilityFailed = true;
    state.notice = error.message || 'No se pudo consultar la disponibilidad.';
  } finally {
    state.loadingAvailability = false;
    if (state.screen === 'calendar') render();
  }
}

function renderCalendar() {
  app.innerHTML = `<section class="flow flow-wide" aria-labelledby="screen-title">
    ${flowTop('02 / Reserva')}
    <h1 id="screen-title">Elige cuándo nos vemos.</h1>
    <p class="reservation-intro">Sesión individual · 35 minutos <span>· Hora de Perú</span></p>
    <div class="reservation-layout"><div class="panel" id="calendar-panel"></div><div class="panel" id="slots-panel"></div></div>
    <div id="booking-summary"></div>
    <p class="status-message" id="booking-status" role="status" aria-live="polite"></p>
    ${state.availabilityFailed ? '<button class="button button-light" id="retry-availability" type="button">Reintentar consulta</button>' : ''}
  </section>`;
  wireBack();
  app.querySelector('#retry-availability')?.addEventListener('click', openCalendar);
  app.querySelector('#back').disabled = state.isSubmitting;
  const calendarPanel = app.querySelector('#calendar-panel');
  const slotsPanel = app.querySelector('#slots-panel');
  if (state.loadingAvailability) {
    calendarPanel.innerHTML = '<h2>Diciembre 2026</h2><p>Consultando disponibilidad…</p>';
    slotsPanel.innerHTML = '<h2>Horarios</h2><p>Espera un momento.</p>';
    return;
  }
  calendarPanel.innerHTML = `<div class="calendar-head"><h2>Diciembre 2026</h2></div><div class="calendar-grid" id="calendar-grid" role="group" aria-label="Fechas de diciembre de 2026"></div><div class="calendar-legend"><span><i class="legend-dot" aria-hidden="true"></i>Disponible</span><span><i class="legend-dot muted" aria-hidden="true"></i>No disponible o reservado</span></div>`;
  const grid = calendarPanel.querySelector('#calendar-grid');
  for (const label of ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']) {
    const weekday = document.createElement('span');
    weekday.className = 'weekday';
    weekday.textContent = label;
    grid.append(weekday);
  }
  const dates = monthDates();
  for (let i = 0; i < mondayOffset(dates[0]); i++) grid.append(document.createElement('span'));
  const today = limaToday();
  for (const date of dates) {
    const status = dayStatus(date, state.availability, today);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'day';
    button.dataset.date = date;
    button.dataset.status = status;
    button.textContent = String(Number(date.slice(-2)));
    button.setAttribute('aria-label', `${formatDate(date)}: ${status === 'available' ? 'disponible' : status === 'full' ? 'sin horarios libres' : 'no disponible'}`);
    button.setAttribute('aria-pressed', String(state.date === date));
    button.disabled = status !== 'available';
    button.addEventListener('click', () => {
      if (state.date !== date) {
        state.date = date;
        state.slotId = null;
        state.operationId = null;
        state.notice = '';
      }
      renderCalendar();
      focusScreen(`[data-date="${date}"]`);
      requestAnimationFrame(() => {
        app.querySelector('#slots-panel')?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          block: 'start',
        });
      });
    });
    grid.append(button);
  }
  const heading = document.createElement('h2');
  heading.textContent = 'Horarios disponibles';
  slotsPanel.append(heading);
  if (state.date) {
    const selectedDate = document.createElement('p');
    selectedDate.className = 'small-note slot-date';
    selectedDate.textContent = formatDate(state.date);
    slotsPanel.append(selectedDate);
  }
  if (!state.date) {
    const note = document.createElement('p');
    note.className = 'small-note';
    note.textContent = 'Primero elige una fecha disponible en el calendario.';
    slotsPanel.append(note);
  } else {
    const list = document.createElement('div');
    list.className = 'slot-list';
    for (const slot of state.availability.filter(item => item.date === state.date)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'slot';
      button.dataset.slot = slot.slotId;
      button.setAttribute('aria-pressed', String(state.slotId === slot.slotId));
      button.disabled = slot.status !== 'available';
      const range = document.createElement('span');
      range.textContent = formatRange(slot);
      const status = document.createElement('span');
      status.className = 'slot-state';
      status.textContent = slot.status === 'reserved' ? 'Reservado' : slot.status === 'blocked' ? 'Bloqueado' : '';
      button.append(range, status);
      button.addEventListener('click', () => {
        state.slotId = slot.slotId;
        state.operationId = null;
        state.notice = '';
        renderCalendar();
        focusScreen('#booking-summary h2');
        requestAnimationFrame(() => {
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        });
      });
      list.append(button);
    }
    slotsPanel.append(list);
  }
  const selected = state.availability.find(item => item.slotId === state.slotId && item.status === 'available');
  if (selected) {
    const summary = app.querySelector('#booking-summary');
    summary.innerHTML = `<div class="booking-summary"><h2>Confirma tu elección</h2><p id="summary-teacher"></p><p id="summary-date"></p><p id="summary-time"></p><p>35 minutos · Hora de Perú</p><button class="button button-accent" id="confirm" type="button">Confirmar mi sesión</button></div>`;
    summary.querySelector('#summary-teacher').textContent = state.teacher.fullName;
    summary.querySelector('#summary-date').textContent = formatDate(selected.date);
    summary.querySelector('#summary-time').textContent = formatRange(selected);
    const confirm = summary.querySelector('#confirm');
    confirm.disabled = state.isSubmitting;
    confirm.textContent = state.isSubmitting ? 'Confirmando…' : 'Confirmar mi sesión';
    confirm.addEventListener('click', confirmBooking);
  }
  app.querySelector('#booking-status').textContent = state.notice;
}

async function confirmBooking() {
  if (state.isSubmitting || state.screen !== 'calendar') return;
  const slot = state.availability.find(item => item.slotId === state.slotId && item.status === 'available');
  if (!slot) return;
  if (!state.operationId) state.operationId = crypto.randomUUID();
  const payload = {
    schemaVersion: 1,
    submissionId: state.operationId,
    teacher: { ...state.teacher },
    answers: { ...state.answers, activities: [...state.answers.activities], programs: [...state.answers.programs] },
    booking: { slotId: slot.slotId, date: slot.date, startTime: slot.startTime, endTime: slot.endTime, timeZone: slot.timeZone },
  };
  state.isSubmitting = true;
  state.notice = '';
  renderCalendar();
  try {
    const result = await submitBooking(payload);
    if (state.screen !== 'calendar') return;
    state.confirmed = result;
    state.screen = 'thanks';
    render();
  } catch (error) {
    if (error.code === 'SLOT_UNAVAILABLE') {
      state.slotId = null;
      state.operationId = null;
      try {
        state.availability = (await getAvailability({ month: SCHEDULE.month, timeZone: SCHEDULE.timeZone })).slots;
        if (dayStatus(state.date, state.availability) !== 'available') state.date = null;
      } catch {
        state.availability = [];
        state.availabilityFailed = true;
        state.notice = 'Ese horario ya no está disponible. No pudimos actualizar la agenda. Reintenta la consulta.';
      }
    }
    if (!state.availabilityFailed) state.notice = error.message || 'No se pudo confirmar. Inténtalo de nuevo.';
  } finally {
    state.isSubmitting = false;
    if (state.screen === 'calendar') renderCalendar();
  }
}

function renderThanks() {
  const slot = state.confirmed.slot;
  app.innerHTML = `<section class="flow success" aria-labelledby="screen-title">
    <div class="success-symbol" aria-hidden="true">✓</div>
    <p class="eyebrow">Reserva registrada</p>
    <h1 id="screen-title">¡Tu clase personalizada está lista!</h1>
    <div class="booking-summary"><h2>Resumen de tu reserva</h2><p><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M7 3v4M17 3v4M3 10h18"></path></svg><span id="thanks-date"></span></p><p><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l4 2"></path></svg><span id="thanks-time"></span></p><p>35 minutos · Hora de Perú</p></div>
    <div class="success-quote"><p>Tus respuestas me ayudarán a preparar una clase enfocada en lo que realmente necesitas aprender.</p><p>Antes de tu clase, te escribiremos por WhatsApp para recordarte la fecha y el horario.</p><p>¡Nos vemos pronto!</p><p><strong>Benjamín Cueva</strong></p></div>
  </section>`;
  app.querySelector('#thanks-date').textContent = formatDate(slot.date);
  app.querySelector('#thanks-time').textContent = formatRange(slot);
}

function render() {
  const stepKey = `${state.screen}:${state.question || ''}`;
  const stepChanged = stepKey !== currentStepKey;
  if (stepChanged) {
    if (!currentStepKey) history.replaceState({ formStep: true, depth: 0, screen: state.screen, question: state.question }, '');
    else if (!restoringHistory) history.pushState({ formStep: true, depth: (history.state?.depth || 0) + 1, screen: state.screen, question: state.question }, '');
    currentStepKey = stepKey;
  }
  renderedDepth = history.state?.depth || 0;
  restoringHistory = false;
  document.body.dataset.screen = state.screen;
  if (state.screen === 'welcome') renderWelcome();
  else if (state.screen === 'identify') renderIdentify();
  else if (state.screen === 'question') renderQuestion();
  else if (state.screen === 'calendar') renderCalendar();
  else if (state.screen === 'thanks') renderThanks();
  if (stepChanged) {
    if (state.screen !== 'welcome') app.firstElementChild?.classList.add(`screen-enter-${transitionDirection}`);
    window.scrollTo(0, 0);
    focusScreen();
  }
}

window.addEventListener('popstate', event => {
  if (!event.state?.formStep) return;
  transitionDirection = event.state.depth < renderedDepth ? 'back' : 'forward';
  state.screen = event.state.screen;
  state.question = event.state.question;
  state.notice = '';
  restoringHistory = true;
  render();
});

render();
