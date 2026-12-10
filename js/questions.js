import { SCHEDULE } from './config.js';

export const ACTIVITY_OPTIONS = Object.freeze([
  { id: 'materials', label: 'Crear fichas y materiales didácticos.', frequency: 'creas fichas y materiales didácticos', infinitive: 'crear fichas y materiales didácticos' },
  { id: 'planning', label: 'Preparar sesiones o unidades de aprendizaje.', frequency: 'preparas sesiones o unidades de aprendizaje', infinitive: 'preparar sesiones o unidades de aprendizaje' },
  { id: 'slides', label: 'Crear diapositivas.', frequency: 'creas diapositivas', infinitive: 'crear diapositivas' },
  { id: 'files', label: 'Organizar mis archivos.', frequency: 'organizas tus archivos', infinitive: 'organizar tus archivos' },
  { id: 'adapt', label: 'Adaptar materiales que ya tengo.', frequency: 'adaptas materiales que ya tienes', infinitive: 'adaptar materiales que ya tienes' },
  { id: 'assessment', label: 'Preparar evaluaciones.', frequency: 'preparas evaluaciones', infinitive: 'preparar evaluaciones' },
  { id: 'reports', label: 'Elaborar informes o registros.', frequency: 'elaboras informes o registros', infinitive: 'elaborar informes o registros' },
  { id: 'other', label: 'Otra actividad.' },
  { id: 'unknown', label: 'Aún no lo sé.' },
]);

export const EXPERIENCE_OPTIONS = Object.freeze([
  { id: 'never', label: 'Nunca.' },
  { id: 'sometimes', label: 'Algunas veces.' },
  { id: 'frequently_work', label: 'Frecuentemente en mi trabajo.' },
  { id: 'chatgpt_only', label: 'Solo ChatGPT.' },
  { id: 'other_ai', label: 'He utilizado otra herramienta de IA.' },
]);

export const FREQUENCY_OPTIONS = Object.freeze([
  { id: '5_plus_days', label: '5 o más días por semana.' },
  { id: '2_4_days', label: '2 a 4 días por semana.' },
  { id: '1_day', label: '1 día por semana.' },
  { id: 'less_than_1_day', label: 'Menos de 1 día por semana.' },
  { id: 'unknown', label: 'No lo sé.' },
]);

export const TIME_OPTIONS = Object.freeze([
  { id: 'up_to_30_min', label: 'Hasta 30 minutos.' },
  { id: '30_to_60_min', label: 'Más de 30 minutos y hasta 1 hora.' },
  { id: '1_to_2_hours', label: 'Más de 1 y hasta 2 horas.' },
  { id: 'over_2_hours', label: 'Más de 2 horas.' },
  { id: 'unknown', label: 'No lo sé.' },
]);

export const PROGRAM_OPTIONS = Object.freeze([
  { id: 'microsoft_office', label: 'Microsoft Word, PowerPoint o Excel.' },
  { id: 'google_workspace', label: 'Google Drive, Docs o Slides.' },
  { id: 'canva', label: 'Canva.' },
  { id: 'ai_chat', label: 'ChatGPT o Claude.' },
]);

export const QUESTION_IDS = Object.freeze(['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07']);

export function createEmptyAnswers() {
  return {
    professionalContext: '', aiExperience: null, otherAiTool: '', activities: [], otherActivity: '',
    frequency: null, timeSpent: null, programs: [], otherPrograms: '', expectations: '',
  };
}

export function selectActivity(activities, id) {
  if (id === 'unknown') return activities.includes('unknown') ? [] : ['unknown'];
  const next = activities.filter(item => item !== 'unknown');
  return next.includes(id) ? next.filter(item => item !== id) : [...next, id];
}

export function measuredActivities(answers) {
  const concrete = ACTIVITY_OPTIONS.filter(option =>
    option.frequency && answers.activities.includes(option.id));
  const otherText = answers.activities.includes('other') ? answers.otherActivity.trim() : '';
  return { concrete, otherText };
}

export function measurementKey(answers) {
  const { concrete, otherText } = measuredActivities(answers);
  return JSON.stringify({ ids: concrete.map(item => item.id).sort(), otherText });
}

export function needsMeasurement(answers) {
  const { concrete, otherText } = measuredActivities(answers);
  return concrete.length > 0 || otherText.length > 0;
}

export function diagnosticRoute(answers) {
  return needsMeasurement(answers) ? [...QUESTION_IDS] : ['p01', 'p02', 'p03', 'p06', 'p07'];
}

export function updateMeasuredAnswers(answers, change) {
  const before = measurementKey(answers);
  Object.assign(answers, change);
  if (measurementKey(answers) !== before) {
    answers.frequency = null;
    answers.timeSpent = null;
  }
  if (!needsMeasurement(answers)) {
    answers.frequency = null;
    answers.timeSpent = null;
  }
}

export function measurementCopy(answers) {
  const { concrete, otherText } = measuredActivities(answers);
  const labels = concrete.map(item => item.label.replace(/\.$/, ''));
  if (otherText) labels.push(otherText);
  if (concrete.length === 1 && !otherText) {
    const item = concrete[0];
    return {
      frequency: `¿Con qué frecuencia ${item.frequency}?`,
      time: item.id === 'materials'
        ? '¿Cuánto tiempo dedicas a crear fichas y materiales didácticos en un día en que los preparas?'
        : `¿Cuánto tiempo dedicas a ${item.infinitive} en un día en que realizas esa tarea?`,
      labels: [],
    };
  }
  if (concrete.length === 0 && otherText) {
    return {
      frequency: '¿Con qué frecuencia realizas esta tarea?',
      time: '¿Cuánto tiempo dedicas a esta tarea en un día en que la realizas?',
      labels,
    };
  }
  if (concrete.length === 2 && !otherText) {
    const frequency = `¿Con qué frecuencia ${concrete.map(item => item.frequency).join(' o ')}?`;
    const time = `¿Cuánto tiempo dedicas en total a ${concrete.map(item => item.infinitive).join(' o ')} en un día en que realizas alguna de ellas?`;
    if (frequency.length <= SCHEDULE.maxDirectQuestionLength && time.length <= SCHEDULE.maxDirectQuestionLength) {
      return { frequency, time, labels: [] };
    }
  }
  return {
    frequency: '¿En cuántos días de una semana habitual realizas al menos una de estas tareas?',
    time: 'En un día en que realizas alguna de estas tareas, ¿cuánto tiempo les dedicas en total?',
    labels,
  };
}
