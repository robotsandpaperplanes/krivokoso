import { kitSemitones, kitText } from '@nota/ui-kit/locale';
import type { Preferences } from '@nota/platform/learner';

const copy = {
  about: ['About Nota', 'О Nota', 'Acerca de Nota'],
  exportStudy: ['Export earlier Pilot data', 'Скачать данные пилотного исследования', 'Exportar datos del piloto anterior'],
  courses: ['Courses', 'Курсы', 'Cursos'],
  workspace: ['Student workspace', 'Учебное пространство', 'Espacio de estudio'],
  startCourse: ['Start course', 'Начать курс', 'Empezar curso'],
  continueCourse: ['Continue course', 'Продолжить курс', 'Continuar curso'],
  reviewCourse: ['Review course', 'Повторить курс', 'Repasar curso'],
  backToCourses: ['Back to courses', 'К списку курсов', 'Volver a los cursos'],
  backToCourse: ['Back to course', 'К курсу', 'Volver al curso'],
  returnToCourse: ['Return to course', 'Вернуться к курсу', 'Volver al curso'],
  repeatLesson: ['Repeat lesson', 'Повторить урок', 'Repetir lección'],
  resumeLesson: ['Resume lesson', 'Продолжить урок', 'Reanudar lección'],
  listenToClip: ['Listen: {label}', 'Послушать: {label}', 'Escuchar: {label}'],
  listenToRoot: ['Listen to root', 'Послушать основной тон', 'Escuchar la fundamental'],
  semitones: ['semitones', 'пт', 'semitonos'],
  skipToContent: ['Skip to content', 'К содержанию', 'Ir al contenido'],
  preferences: ['Preferences', 'Настройки', 'Preferencias'],
  accountSignOut: ['Sign out', 'Выйти', 'Cerrar sesión'],
  accountSyncError: ['Sync needs attention', 'Проверьте синхронизацию', 'Revisar la sincronización'],
  accountOfflinePending: ['Sync paused', 'Синхронизация приостановлена', 'Sincronización en pausa'],
  theme: ['Theme', 'Тема', 'Tema'],
  dark: ['Dark', 'Тёмная', 'Oscuro'],
  light: ['Light', 'Светлая', 'Claro'],
  language: ['Language', 'Язык', 'Idioma'],
  noteNames: ['Note names', 'Названия нот', 'Nombres de notas'],
  letters: ['Letters', 'Буквы', 'Letras'],
  solfege: ['Solfege', 'Сольфеджио', 'Solfeo'],
  interfaceSounds: ['Interface sounds', 'Звуки интерфейса', 'Sonidos de la interfaz'],
  close: ['Close', 'Закрыть', 'Cerrar'],
  loadingNota: ['Loading Nota…', 'Nota загружается…', 'Cargando Nota…'],
  pageUnavailable: ['Page unavailable', 'Страница недоступна', 'Página no disponible'],
  pageLoadError: ['Nota could not open this page.', 'Nota не удалось открыть страницу.', 'Nota no pudo abrir esta página.'],
  tryAgain: ['Try again', 'Попробовать снова', 'Intentar de nuevo'],
  sessionRestoreError: ['A saved session could not be restored.', 'Не удалось восстановить сохранённый урок.', 'No se pudo restaurar la sesión guardada.'],
  restartSession: ['Start a new session', 'Начать новый урок', 'Empezar una nueva sesión'],
  lessonStep: ['Step {current} of {total}', 'Шаг {current} из {total}', 'Paso {current} de {total}'],
  lessonNavigation: ['Lesson navigation', 'Навигация по уроку', 'Navegación de la lección'],
  lessonProgress: ['Lesson progress', 'Прогресс урока', 'Progreso de la lección'],
  previous: ['Previous', 'Назад', 'Anterior'],
  next: ['Next', 'Далее', 'Siguiente'],
  finishLesson: ['Finish lesson', 'Завершить урок', 'Finalizar lección'],
  lessonComplete: ['Lesson complete', 'Урок завершён', 'Lección completada'],
  progressSaved: ['Progress saved', 'Прогресс сохранён', 'Progreso guardado'],
  saving: ['Saving…', 'Сохраняется…', 'Guardando…'],
  progressQuota: ['Storage is full. Free up space and try again.', 'Хранилище заполнено. Освободите место и повторите попытку.', 'El almacenamiento está lleno. Libera espacio y vuelve a intentarlo.'],
  storageUnavailable: ['Storage is unavailable. Reload to return to saved progress.', 'Хранилище недоступно. Перезагрузите страницу, чтобы вернуться к сохранённому прогрессу.', 'El almacenamiento no está disponible. Recarga para volver al progreso guardado.'],
  unsavedWarning: ['Unsaved changes in this tab will be lost on reload.', 'При перезагрузке несохранённые изменения в этой вкладке пропадут.', 'Se perderán los cambios sin guardar en esta pestaña al recargar.'],
  damagedLesson: ['This lesson could not be restored. Your stored data was left unchanged.', 'Не удалось восстановить урок. Сохранённые данные остались без изменений.', 'No se pudo restaurar esta lección. Los datos guardados no se han modificado.'],
  progressSaveError: ['Could not save your progress.', 'Не удалось сохранить прогресс.', 'No se pudo guardar tu progreso.'],
  progressConflict: ['This lesson changed in another tab. Reload to continue from its saved progress.',
    'Урок изменился в другой вкладке. Перезагрузите страницу, чтобы продолжить с сохранённого места.',
    'La lección cambió en otra pestaña. Recarga para retomar el progreso guardado.',
  ],
  preferencesSaveError: ['Preferences could not be saved.', 'Не удалось сохранить настройки.', 'No se pudieron guardar las preferencias.'],
  exploreFurther: ['Explore further', 'Подробнее', 'Más información'],
  checkAnswer: ['Check answer', 'Проверить ответ', 'Comprobar respuesta'],
  clearAnswer: ['Clear answer', 'Очистить ответ', 'Borrar respuesta'],
  hint: ['Hint', 'Подсказка', 'Pista'],
  listen: ['Listen', 'Послушать', 'Escuchar'],
  selectedChoice: ['Selected: {choice}', 'Выбрано: {choice}', 'Selección: {choice}'],
  selectedNotes: ['Selected ({count}/{total}): {notes}', 'Выбрано ({count}/{total}): {notes}', 'Selección ({count}/{total}): {notes}'],
  sound: ['Sound'],
  instrument: ['Instrument'],
  piano: ['Piano'],
  guitar: ['Guitar'],
  outputLevel: ['Output level'],
  enableAudio: ['Enable audio', 'Включить звук', 'Activar audio'],
  startingAudio: ['Starting audio…', 'Включаем звук…', 'Activando audio…'],
  retryAudio: ['Retry audio', 'Повторить запуск звука', 'Reintentar audio'],
} satisfies Record<string, [string, string?, string?]>;

export type MessageId = keyof typeof copy;
type Values = Readonly<Record<string, string | number>>;

export function initializeLocale({ language }: Preferences) {
  document.documentElement.lang = language;
}

export function translator(language: Preferences['language']) {
  const index = language === 'ru' ? 1 : language === 'es' ? 2 : 0;
  return (id: MessageId, values: Values = {}) => {
    const translations: [string, string?, string?] = copy[id];
    return kitText(translations[index] ?? translations[0], values, language);
  };
}

// The Kit's existing block callback identifies inherited UI strings by English source.
const blockMessages = new Map(Object.entries(copy).map(([id, [source]]) => [source, id as MessageId]));
export function blockTranslator(language: Preferences['language']) {
  const text = translator(language);
  return (source: string, values?: Values) => {
    if (source === '{count} semitones' && typeof values?.count === 'number') return kitSemitones(values.count, language);
    const id = blockMessages.get(source);
    return id ? text(id, values) : kitText(source, values, language);
  };
}
