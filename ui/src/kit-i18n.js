import { getLearnerPreferences, setLearnerPreferences, LEARNER_PREFERENCE_KEY } from './learner-storage.js';
import { KIT_NOTES, CHORD_NOTE_LABELS, INTERVAL_NAMES, identifyChord } from './kit-model.js';

// English is the source language. Note naming is deliberately independent of locale.
export const KIT_MESSAGES = [
  ['{note} · highlighted','{note} · выделена','{note} · resaltada'],
  ['Nota — The interface workshop','Nota — Мастерская интерфейса','Nota — El taller de la interfaz'],
  ['Skip to controls','К контролам','Ir a los controles'],
  ['Back to Nota lessons','К урокам Nota','Volver a las lecciones de Nota'],
  ['THE INSTRUMENT WORKSHOP','МАСТЕРСКАЯ ИНСТРУМЕНТОВ','EL TALLER DE INSTRUMENTOS'],
  ['Back to lessons','К урокам','Volver a las lecciones'],
  ['A TACTILE LANGUAGE FOR MUSIC','МУЗЫКА НА КОНЧИКАХ ПАЛЬЦЕВ','LA MÚSICA EN TUS MANOS'],
  ['Made to be played','Создано для игры','Hecho para tocar'],
  ['A small collection of things to press, turn, slide, and hear.','Нажимай, поворачивай, двигай — и слушай.','Una colección para pulsar, girar, deslizar y escuchar.'],
  ['INTERFACE','ЭЛЕМЕНТЫ','ELEMENTOS'],['COMPONENTS','ИНТЕРФЕЙСА','DE INTERFAZ'],
  ['ASH BLUE / WALNUT / IVORY','ПЕПЕЛЬНО-СИНИЙ / ОРЕХ / АЙВОРИ','AZUL CENIZA / NOGAL / MARFIL'],
  ['LANGUAGE','ЯЗЫК','IDIOMA'],['NOTE NAMES','ОБОЗНАЧЕНИЕ НОТ','NOMBRES DE NOTAS'],
  ['Interface language','Язык интерфейса','Idioma de la interfaz'],['Note naming','Обозначение нот','Nombres de notas'],
  ['Language and note preferences','Язык и обозначение нот','Idioma y nombres de notas'],
  ['Saved on this device','Сохранено на устройстве','Guardado en este dispositivo'],
  ['For this session','На время этого сеанса','Para esta sesión'],
  ['Do · Re · Mi','До · Ре · Ми','Do · Re · Mi'],
  ['Interface sizing and feedback settings','Размер контролов и обратная связь','Tamaño de controles y respuesta'],
  ['INPUT FEEL','УПРАВЛЕНИЕ','CONTROL'],['Input target mode','Способ управления','Modo de control'],
  ['Auto','Авто','Auto'],['PC','ПК','PC'],['Touch','Касание','Táctil'],
  ['CONTROL SIZE','РАЗМЕР','TAMAÑO'],['Control size','Размер контролов','Tamaño de los controles'],
  ['Show hit areas','Зоны нажатия','Áreas de pulsación'],['Sound on','Звук вкл.','Sonido activo'],['Sound off','Звук выкл.','Sin sonido'],
  ['{size} px minimum · {target}','Мин. {size} px · {target}','Mín. {size} px · {target}'],['touch','касание','táctil'],['pointer','мышь','ratón'],
  ['Press & switch','Нажимай и переключай','Pulsa y cambia'],['A little resistance. A satisfying response.','Чуть сопротивления. Приятный отклик.','Un poco de resistencia. Una respuesta agradable.'],
  ['Play chord','Играть аккорд','Tocar acorde'],['Stop','Стоп','Parar'],['Replay','Повтор','Repetir'],['Unavailable','Недоступно','No disponible'],
  ['TOGGLE SWITCHES','ПЕРЕКЛЮЧАТЕЛИ','INTERRUPTORES'],['UI sounds','Звуки кнопок','Sonidos de controles'],['Note labels','Названия нот','Nombres de notas'],['Metronome','Метроном','Metrónomo'],
  ['ON','ВКЛ','SÍ'],['OFF','ВЫКЛ','NO'],['Soft clicks. Clear state. No guesswork.','Мягкие щелчки. Понятное состояние.','Clics suaves. Un estado claro. Sin dudas.'],
  ['Choose a position','Выбери положение','Elige una posición'],['Two, three, or four. One clear choice.','Два, три или четыре. Один понятный выбор.','Dos, tres o cuatro. Una elección clara.'],
  ['DEMO VOICE','ТЕМБР','TIMBRE'],['Demo voice','Тембр','Timbre'],['02 POSITIONS','02 ПОЗИЦИИ','02 POSICIONES'],['04 POSITIONS','04 ПОЗИЦИИ','04 POSICIONES'],
  ['Piano','Фортепиано','Piano'],['Guitar','Гитара','Guitarra'],['METRONOME TEMPO','ТЕМП МЕТРОНОМА','TEMPO DEL METRÓNOMO'],['Metronome tempo','Темп метронома','Tempo del metrónomo'],
  ['CHORD PREVIEW','ПРОСЛУШАТЬ АККОРД','ESCUCHAR ACORDE'],['Chord preview','Прослушать аккорд','Escuchar acorde'],['Arrow keys move between positions.','Переключай позиции стрелками.','Cambia de posición con las flechas.'],
  ['Turn & slide','Вращай и двигай','Gira y desliza'],['Fine control, right at your fingertips.','Точные настройки — под рукой.','Control preciso al alcance de tus dedos.'],
  ['TONE','ТЕМБР','TIMBRE'],['Tone','Тембр','Timbre'],['PITCH','ВЫСОТА','ALTURA'],['Pitch, 25 positions','Высота, 25 позиций','Altura, 25 posiciones'],
  ['LEVEL','УРОВЕНЬ','NIVEL'],['Output level','Громкость','Volumen'],['OUTPUT LEVEL','ГРОМКОСТЬ','VOLUMEN'],
  ['Free position','Плавное вращение','Giro continuo'],['25 detents','25 делений','25 posiciones'],['Linear fader','Линейный фейдер','Fader lineal'],['CONTINUOUS','ПЛАВНО','CONTINUO'],
  ['Drag up to increase. Hold','Тяни вверх для увеличения. Зажми','Arrastra hacia arriba para aumentar. Mantén'],['for finer knob control.','для точной настройки.','para un ajuste más preciso.'],
  ['The piano','Фортепиано','El piano'],['Ivory, ebony, and a little possibility.','Белые и чёрные клавиши. Начни с одной ноты.','Teclas blancas, negras y muchas posibilidades.'],
  ['25 NOTES · {from}—{to}','25 НОТ · {from}—{to}','25 NOTAS · {from}—{to}'],['READY','ГОТОВО','LISTO'],
  ['white keys ·','белые клавиши ·','teclas blancas ·'],['black keys','чёрные клавиши','teclas negras'],
  ['Press & hold · Play chords · Slide between notes','Нажимай и удерживай · Играй аккорды · Скользи по клавишам','Mantén pulsado · Toca acordes · Desliza entre notas'],
  ['The fretboard','Гриф гитары','El diapasón'],['Six strings. Twelve frets. Find your way around.','Шесть струн. Двенадцать ладов. Исследуй гриф.','Seis cuerdas. Doce trastes. Encuentra tu camino.'],
  ['STANDARD TUNING · {notes}','СТАНДАРТНЫЙ СТРОЙ · {notes}','AFINACIÓN ESTÁNDAR · {notes}'],
  ['0 = open string · Fret 12 = one octave above','0 = открытая струна · 12-й лад = октава выше','0 = cuerda al aire · Traste 12 = una octava más alta'],
  ['Arrow keys to move · Space to pluck · Multi-touch ready','Стрелки — выбор · Пробел — звук · Мультитач','Flechas para moverte · Espacio para tocar · Multitáctil'],
  ['Piano keyboard horizontal position','Прокрутка клавиатуры','Desplazamiento del teclado'],['Guitar fretboard horizontal position','Прокрутка грифа','Desplazamiento del diapasón'],
  ['SLIDE TO EXPLORE','ДВИГАЙ, ЧТОБЫ ИССЛЕДОВАТЬ','DESLIZA PARA EXPLORAR'],['0 · OPEN','0 · ОТКР.','0 · AIRE'],
  ['Play {note}','Играть {note}','Tocar {note}'],['Play {note}, string {string}, {fret}','Играть {note}, струна {string}, {fret}','Tocar {note}, cuerda {string}, {fret}'],['open','открытая','al aire'],['fret {n}','лад {n}','traste {n}'],
  ['LEARN BY DOING','УЧИСЬ В ДЕЙСТВИИ','APRENDE TOCANDO'],['A pulse, a chord, a little distance.','Ритм, аккорд и расстояние между нотами.','Un pulso, un acorde, un pequeño intervalo.'],
  ['The learning display','Экран урока','La pantalla de aprendizaje'],['A small thought, a glowing screen, and room to listen.','Одна мысль, светящийся экран и время послушать.','Una idea, una pantalla luminosa y tiempo para escuchar.'],
  ['Find your pulse','Почувствуй ритм','Encuentra tu pulso'],['A soft pad. A steady beat. Your turn to join in.','Мягкий пэд. Ровный пульс. Подключайся.','Un pad suave. Un pulso constante. Tu turno.'],
  ['Build a little harmony','Собери созвучие','Construye una armonía'],['Pick three notes and hear what they become.','Выбери три ноты и послушай их вместе.','Elige tres notas y escucha cómo suenan juntas.'],
  ['A little distance','Расстояние между нотами','Un pequeño intervalo'],['Keep {root} still. Move the second note. Listen to the space between.','Оставь {root} на месте. Двигай вторую ноту и слушай расстояние между ними.','Mantén {root}. Mueve la segunda nota. Escucha la distancia entre ellas.'],
  ['A language of light','Язык света','Un lenguaje de luz'],['A quiet glow for your mouse. A clear outline for your keyboard. Words and symbols when you learn.','Свет при наведении. Контур при выборе с клавиатуры. Слова и символы, которые помогают учиться.','Un brillo al pasar el ratón. Un contorno para el teclado. Palabras y símbolos para aprender.'],
  ['01 / RESTING','01 / ПОКОЙ','01 / REPOSO'],['02 / HOVER','02 / НАВЕДЕНИЕ','02 / AL PASAR EL RATÓN'],['03 / PRESSED','03 / НАЖАТИЕ','03 / PULSADO'],['04 / SELECTED','04 / ВЫБОР','04 / SELECCIONADO'],['05 / UNAVAILABLE','05 / НЕДОСТУПНО','05 / NO DISPONIBLE'],['06 / KEYBOARD FOCUS','06 / ФОКУС КЛАВИАТУРЫ','06 / FOCO DEL TECLADO'],['07 / CORRECT','07 / ВЕРНО','07 / CORRECTO'],['08 / TRY AGAIN','08 / ЕЩЁ РАЗ','08 / OTRO INTENTO'],
  ['Ready','Готово','Listo'],['Come closer','Наведи мышь','Acércate'],['Pressed','Нажато','Pulsado'],['Selected','Выбрано','Seleccionado'],['Your place','Ты здесь','Tu lugar'],['Check answer','Проверить','Comprobar'],
  ['Waiting for a first touch.','Ждёт первого касания.','Esperando el primer toque.'],['A warm edge. No sound.','Тёплая подсветка. Без звука.','Un borde cálido. Sin sonido.'],['The surface sinks in.','Поверхность утапливается.','La superficie se hunde.'],['A light that stays on. Tap to toggle.','Свет остаётся. Нажми для переключения.','La luz permanece. Pulsa para cambiar.'],['Quiet, dimmed, inactive.','Приглушённый, неактивный.','Apagado, tenue, inactivo.'],['A solid outline marks your place.','Чёткий контур показывает выбор.','Un contorno claro indica tu posición.'],['A check mark, light, and text.','Галочка, свет и текст.','Una marca, luz y texto.'],['A gentle invitation to explore.','Мягкое приглашение попробовать ещё.','Una invitación a seguir explorando.'],
  ['Correct. You found it.','Верно. Получилось!','Correcto. ¡Lo has encontrado!'],['Try again. Take your time.','Попробуй ещё. Не торопись.','Inténtalo de nuevo. Sin prisa.'],['Correct','Верно','Correcto'],['Try again','Ещё раз','Inténtalo de nuevo'],
  ['These samples hold their states for comparison. The controls above respond as you use them.','Эти образцы показывают состояния для сравнения. Контролы выше реагируют на твои действия.','Estas muestras mantienen su estado para compararlas. Los controles de arriba responden al usarlos.'],
  ['Room to play.','Место для игры.','Espacio para tocar.'],['Touch mode gives each target more space. Instruments scroll to keep their proportions.','В режиме касания зоны нажатия больше. Инструменты прокручиваются, сохраняя пропорции.','El modo táctil amplía cada área. Los instrumentos se desplazan para conservar sus proporciones.'],
  ['Sound with a purpose.','Звук со смыслом.','Sonido con intención.'],['Switches click. Detents tick. Hover stays silent. Notes play their actual pitches.','Переключатели щёлкают. Деления тикают. Наведение беззвучно. Каждая нота звучит на своей высоте.','Los interruptores hacen clic. Las posiciones marcan el paso. El ratón no suena. Cada nota tiene su altura real.'],
  ['One small vocabulary.','Единый язык.','Un pequeño vocabulario.'],['Reusable controls with keyboard input, visible focus, and scalable hit areas.','Контролы с управлением с клавиатуры, видимым фокусом и масштабируемыми зонами нажатия.','Controles con teclado, foco visible y áreas de pulsación adaptables.'],
  ['MADE FOR YOUR FIRST NOTE','ДЛЯ ТВОЕЙ ПЕРВОЙ НОТЫ','PARA TU PRIMERA NOTA'],['Everything here is yours to try.','Здесь можно пробовать всё.','Todo está aquí para que lo pruebes.'],['NOTA / INTERFACE KIT 002','NOTA / НАБОР КОНТРОЛОВ 002','NOTA / KIT DE INTERFAZ 002'],
  ['LESSON 01 / BUILD A CHORD','УРОК 01 / СОБЕРИ АККОРД','LECCIÓN 01 / CONSTRUYE UN ACORDE'],['NOTA / LEARNING UNIT','NOTA / УЧЕБНЫЙ МОДУЛЬ','NOTA / MÓDULO DE APRENDIZAJE'],
  ['STEP {step} OF {total}','ШАГ {step} ИЗ {total}','PASO {step} DE {total}'],['Lesson progress','Прогресс урока','Progreso de la lección'],['Step {step} of {total}','Шаг {step} из {total}','Paso {step} de {total}'],
  ['A chord is a group of notes played together.','Аккорд — это несколько нот, сыгранных одновременно.','Un acorde es un conjunto de notas que suenan a la vez.'],
  ['Start with {C}: this is the root of your chord.','Начни с {C}: это основной тон твоего аккорда.','Empieza con {C}: es la nota fundamental de tu acorde.'],
  ['Add {E}, four semitones above {C}, to make a major third.','Добавь {E} — на четыре полутона выше {C}, чтобы получить большую терцию.','Añade {E}, cuatro semitonos por encima de {C}, para formar una tercera mayor.'],
  ['Add {G}, seven semitones above {C}, to make a perfect fifth.','Добавь {G} — на семь полутонов выше {C}, чтобы получить чистую квинту.','Añade {G}, siete semitonos por encima de {C}, para formar una quinta justa.'],
  ['Play {C}, {E}, and {G} together: you have built {chord}.','Сыграй {C}, {E} и {G} вместе: получился {chord}.','Toca {C}, {E} y {G} a la vez: has construido {chord}.'],
  ['INTERVAL','ИНТЕРВАЛ','INTERVALO'],['Current interval','Текущий интервал','Intervalo actual'],['SEMITONES','ПОЛУТОНЫ','SEMITONOS'],['NOW PLAYING','СЕЙЧАС ЗВУЧИТ','SONANDO AHORA'],['Currently sounding chord','Звучащий аккорд','Acorde que suena'],['Waiting for your notes','Ждём твои ноты','Esperando tus notas'],['● IDLE','● ОЖИДАНИЕ','● EN ESPERA'],['● SOUNDING','● ЗВУЧИТ','● SONANDO'],['LIVE','ВЖИВУЮ','EN VIVO'],['EXPLORING','ИССЛЕДУЕМ','EXPLORANDO'],
  ['One sentence at a time. The readouts follow what you play.','По одному предложению. На дисплее — то, что ты играешь.','Una frase cada vez. La pantalla sigue lo que tocas.'],['▶ Hear example','▶ Послушать пример','▶ Escuchar ejemplo'],['← Previous','← Назад','← Anterior'],['Next →','Далее →','Siguiente →'],['Start again ↺','Сначала ↺','Empezar de nuevo ↺'],
  ['Current interval: {distance}, {name}','Текущий интервал: {distance}, {name}','Intervalo actual: {distance}, {name}'],['Notes: {n}','Нот: {n}','Notas: {n}'],
  ['PULSE /','ПУЛЬС /','PULSO /'],['FREE PLAY','СВОБОДНАЯ ИГРА','TOQUE LIBRE'],['Four count-in beats','Четыре удара отсчёта','Cuatro pulsos de entrada'],['Rhythm pad','Ритм-пэд','Pad de ritmo'],['TAP','БЕЙ','TOCA'],['CLICK · TOUCH · SPACE','МЫШЬ · ПАЛЕЦ · ПРОБЕЛ','CLIC · TOQUE · ESPACIO'],['EARLY','РАНО','ANTES'],['LATE','ПОЗДНО','DESPUÉS'],
  ['Your beat, your pace. Try a tap.','Твой ритм, твой темп. Попробуй ударить.','Tu ritmo, tu tempo. Prueba un toque.'],['Eight practice beats','Восемь ударов упражнения','Ocho pulsos de práctica'],['Beat {n}, {timing}','Удар {n}, {timing}','Pulso {n}, {timing}'],['waiting','ожидание','en espera'],['missed','пропущен','omitido'],
  ['▶ Start 8 beats','▶ Начать 8 ударов','▶ Empezar 8 pulsos'],['■ Stop','■ Стоп','■ Parar'],['↺ Restart','↺ Заново','↺ Reiniciar'],
  ['Four clicks to count in. Then tap on each click.','Четыре щелчка для отсчёта. Затем бей на каждый щелчок.','Cuatro clics de entrada. Después toca con cada clic.'],['Use the tempo selector above to change the pace.','Темп меняется переключателем выше.','Cambia el tempo con el selector de arriba.'],
  ['COUNT IN','ОТСЧЁТ','ENTRADA'],['COUNT IN · {n} / 4','ОТСЧЁТ · {n} / 4','ENTRADA · {n} / 4'],['YOUR TURN · {n} / 8','ТВОЙ ХОД · {n} / 8','TU TURNO · {n} / 8'],['Listen to four clicks, then join in.','Послушай четыре щелчка, затем вступай.','Escucha cuatro clics y empieza a tocar.'],['● Tap received · free play','● Удар принят · свободная игра','● Toque recibido · toque libre'],['Listen first — join after the count-in.','Сначала послушай, вступай после отсчёта.','Escucha primero; empieza después de la entrada.'],['Aim for the next click.','Попади в следующий щелчок.','Busca el siguiente clic.'],['One tap per beat. Listen for the next click.','Один удар на долю. Дождись следующего щелчка.','Un toque por pulso. Espera al siguiente clic.'],
  ['On time','Вовремя','A tiempo'],['Early','Рано','Antes'],['Late','Поздно','Después'],['{mark} {timing} · {ms} ms {side} the click','{mark} {timing} · {ms} мс {side} щелчка','{mark} {timing} · {ms} ms {side} del clic'],['before','до','antes'],['after','после','después'],
  ['ROUND COMPLETE','РАУНД ЗАВЕРШЁН','RONDA COMPLETA'],['{played} of 8 beats played · {good} on time','Сыграно {played} из 8 · вовремя: {good}','{played} de 8 pulsos tocados · {good} a tiempo'],['Steady pulse. Keep that feeling.','Ровный пульс. Запомни это ощущение.','Pulso constante. Conserva esa sensación.'],['Try again. Listen for the click and stay relaxed.','Попробуй ещё. Слушай щелчки и не напрягайся.','Inténtalo de nuevo. Escucha el clic y relájate.'],['Stopped. Tap freely or start a new round.','Остановлено. Играй свободно или начни новый раунд.','Detenido. Toca libremente o empieza otra ronda.'],
  ['BUILD A CHORD','СОБЕРИ АККОРД','CONSTRUYE UN ACORDE'],['Chord exercise','Упражнение с аккордом','Ejercicio de acordes'],['Choose chord notes','Выбери ноты аккорда','Elige las notas del acorde'],['Selected notes','Выбранные ноты','Notas elegidas'],['Choose three notes for {chord}.','Выбери три ноты для аккорда {chord}.','Elige tres notas para {chord}.'],
  ['Add {note} to chord','Добавить {note} в аккорд','Añadir {note} al acorde'],['Remove {note} from chord','Убрать {note} из аккорда','Quitar {note} del acorde'],['Three notes. One new sound.','Три ноты. Новое звучание.','Tres notas. Un nuevo sonido.'],['An unexpected combination','Неожиданное сочетание','Una combinación inesperada'],['{n} / 3 notes selected','Выбрано нот: {n} / 3','{n} / 3 notas elegidas'],
  ['▶ Hear chord','▶ Слушать аккорд','▶ Escuchar acorde'],['✓ Check','✓ Проверить','✓ Comprobar'],['↺ Clear','↺ Очистить','↺ Borrar'],['Tap a note to add it; tap again to remove it.','Нажми на ноту, чтобы добавить; ещё раз — чтобы убрать.','Pulsa una nota para añadirla; vuelve a pulsar para quitarla.'],['A major chord uses a root, a major third, and a fifth.','Мажорный аккорд: основной тон, большая терция и чистая квинта.','Un acorde mayor tiene una fundamental, una tercera mayor y una quinta justa.'],['A minor chord uses a root, a minor third, and a fifth.','Минорный аккорд: основной тон, малая терция и чистая квинта.','Un acorde menor tiene una fundamental, una tercera menor y una quinta justa.'],['Three notes at a time. Remove one to try another.','Не больше трёх нот. Убери одну, чтобы выбрать другую.','Tres notas a la vez. Quita una para probar otra.'],['{chord} · {notes}. You built it!','{chord} · {notes}. Получилось!','{chord} · {notes}. ¡Lo has construido!'],['Try {notes}. Change one note, then listen again.','Попробуй {notes}. Замени одну ноту и послушай ещё.','Prueba {notes}. Cambia una nota y vuelve a escuchar.'],
  ['ROOT','ОСНОВНОЙ ТОН','FUNDAMENTAL'],['SECOND NOTE','ВТОРАЯ НОТА','SEGUNDA NOTA'],['▶ Listen','▶ Слушать','▶ Escuchar'],['DISTANCE IN SEMITONES','РАССТОЯНИЕ В ПОЛУТОНАХ','DISTANCIA EN SEMITONOS'],['Interval in semitones','Интервал в полутонах','Intervalo en semitonos'],['▶ One after another','▶ По очереди','▶ Una tras otra'],['♫ Together','♫ Вместе','♫ Juntas'],['Try it: find a perfect fifth.','Попробуй найти чистую квинту.','Prueba: encuentra una quinta justa.'],['✓ Check interval','✓ Проверить интервал','✓ Comprobar intervalo'],['Play interval root {note}','Играть основной тон {note}','Tocar la fundamental {note}'],['Play interval second note {note}','Играть вторую ноту {note}','Tocar la segunda nota {note}'],['{distance}, {name}','{distance}, {name}','{distance}, {name}'],['Perfect fifth · {notes}, seven semitones.','Чистая квинта · {notes}, семь полутонов.','Quinta justa · {notes}, siete semitonos.'],['Try again. A perfect fifth spans seven semitones.','Попробуй ещё. В чистой квинте семь полутонов.','Inténtalo de nuevo. Una quinta justa abarca siete semitonos.'],
  ['Unison','Прима','Unísono'],['Minor second','Малая секунда','Segunda menor'],['Major second','Большая секунда','Segunda mayor'],['Minor third','Малая терция','Tercera menor'],['Major third','Большая терция','Tercera mayor'],['Perfect fourth','Чистая кварта','Cuarta justa'],['Tritone','Тритон','Tritono'],['Perfect fifth','Чистая квинта','Quinta justa'],['Minor sixth','Малая секста','Sexta menor'],['Major sixth','Большая секста','Sexta mayor'],['Minor seventh','Малая септима','Séptima menor'],['Major seventh','Большая септима','Séptima mayor'],['Octave','Октава','Octava'],['Two octaves','Две октавы','Dos octavas'],
  ['major','мажор','mayor'],['minor','минор','menor'],['diminished','уменьшенный','disminuido'],['augmented','увеличенный','aumentado'],
  ['{chord} chord · {voice} voice','Аккорд {chord} · {voice}','Acorde {chord} · timbre {voice}'],['Sound is off. Visual feedback stays on.','Звук выключен. Подсветка работает.','Sonido desactivado. La respuesta visual sigue activa.'],['Sound is on. Try any control.','Звук включён. Попробуй любой контрол.','Sonido activado. Prueba cualquier control.'],['All notes and the metronome stopped.','Все ноты и метроном остановлены.','Todas las notas y el metrónomo se han detenido.'],['{notes} · a little arpeggio.','{notes} · небольшое арпеджио.','{notes} · un pequeño arpegio.'],['Tone {value}% · play a note to hear its color.','Тембр {value}% · сыграй ноту, чтобы услышать оттенок.','Timbre {value}% · toca una nota para escuchar su color.'],['Pitch position {position} of 25 · {note}','Высота: позиция {position} из 25 · {note}','Altura: posición {position} de 25 · {note}'],['Output level {value}%','Громкость {value}%','Volumen {value}%'],['Interface clicks are on.','Щелчки интерфейса включены.','Clics de interfaz activados.'],['Interface clicks are off. Instruments still play.','Щелчки выключены. Инструменты звучат.','Clics desactivados. Los instrumentos siguen sonando.'],['Note names are visible.','Названия нот видны.','Los nombres de notas están visibles.'],['Note names are hidden.','Названия нот скрыты.','Los nombres de notas están ocultos.'],['Metronome running at {tempo} BPM.','Метроном: {tempo} BPM.','Metrónomo activo a {tempo} BPM.'],['Metronome stopped.','Метроном остановлен.','Metrónomo detenido.'],['{voice} voice selected for previews.','Для прослушивания выбран тембр: {voice}.','Timbre {voice} seleccionado para las muestras.'],['Metronome set to {tempo} BPM.','Темп метронома: {tempo} BPM.','Metrónomo ajustado a {tempo} BPM.'],['Tempo {tempo} BPM','Темп {tempo} BPM','Tempo {tempo} BPM'],['✓ Correct. Keep exploring.','✓ Верно. Продолжай исследовать.','✓ Correcto. Sigue explorando.'],['↺ Try again. The hint is beside the exercise.','↺ Попробуй ещё. Подсказка рядом с упражнением.','↺ Inténtalo de nuevo. La pista está junto al ejercicio.'],['Audio is unavailable in this browser. The visual controls still work.','Звук недоступен в этом браузере. Визуальные контролы работают.','El audio no está disponible en este navegador. Los controles visuales siguen funcionando.']
];
KIT_MESSAGES.push(
  ['Nota — Your first chord','Nota — Твой первый аккорд','Nota — Tu primer acorde'],
  ['Go to instrument','К инструменту','Ir al instrumento'],['FOUNDATIONS / 01','ОСНОВЫ / 01','FUNDAMENTOS / 01'],['Your first chord','Твой первый аккорд','Tu primer acorde'],
  ['UI workshop','Мастерская UI','Taller de interfaz'],['Lesson and practice','Урок и практика','Lección y práctica'],['YOUR TURN','ТВОЙ ХОД','TU TURNO'],
  ['Hear my chord','Мой аккорд','Mi acorde'],['THE CONTROL DESK','ПУЛЬТ УПРАВЛЕНИЯ','PANEL DE CONTROL'],['Instrument controls','Настройки инструмента','Controles del instrumento'],['INSTRUMENT','ИНСТРУМЕНТ','INSTRUMENTO'],['Instrument','Инструмент','Instrumento'],['Sound','Звук','Sonido'],
  ['Take your time. Every note is a small discovery.','Не торопись. Каждая нота — маленькое открытие.','Sin prisa. Cada nota es un pequeño descubrimiento.'],
  ['Playable instrument','Музыкальный инструмент','Instrumento para tocar'],['Ready to play','Готов к игре','Listo para tocar'],['Playing','Звучит','Sonando'],['LESSON 01 / HARMONY','УРОК 01 / ГАРМОНИЯ','LECCIÓN 01 / ARMONÍA'],
  ['Tap three notes below, one at a time. We will remember them.','Нажми три ноты внизу, по одной. Мы их запомним.','Toca tres notas abajo, una a una. Las recordaremos.'],['Build {chord}','Собери {chord}','Construye {chord}'],['6 STRINGS / FRETS 0—12','6 СТРУН / ЛАДЫ 0—12','6 CUERDAS / TRASTES 0—12'],
  ['Mouse or A–K · Hold to sustain · Release to stop','Мышь или A–K · Удерживай для звука · Отпусти для тишины','Ratón o A–K · Mantén para sostener · Suelta para parar'],['Click a fret · 0 = open string · Use any octave','Нажми на лад · 0 = открытая струна · Играй в любой октаве','Pulsa un traste · 0 = cuerda al aire · Usa cualquier octava'],
  ['Language & note names saved','Язык и обозначения сохранены','Idioma y nombres guardados'],['Three notes collected. Listen, then check your chord.','Три ноты собраны. Послушай и проверь аккорд.','Ya tienes tres notas. Escucha y comprueba tu acorde.'],['Keep going. Add another different note.','Продолжай. Добавь ещё одну, другую ноту.','Sigue. Añade otra nota diferente.'],
  ['✓ You built {chord}. Three notes, one new sound.','✓ Получился {chord}. Три ноты, новое звучание.','✓ Has construido {chord}. Tres notas, un nuevo sonido.'],['↺ Try {notes}. Clear the notes or play a different one.','↺ Попробуй {notes}. Очисти ноты или сыграй другую.','↺ Prueba {notes}. Borra las notas o toca una diferente.']
);
const kitDictionary = new Map(KIT_MESSAGES.map(([en,ru,es])=>[en,{en,ru,es}]));
export const KIT_PREFERENCE_KEY=LEARNER_PREFERENCE_KEY;
export function normalizeKitPreferences(value={}) {
  return {language:['en','ru','es'].includes(value?.language)?value.language:'en', notation:['letters','solfege'].includes(value?.notation)?value.notation:'letters'};
}
function parseKitPreferences(value) {
  try{return normalizeKitPreferences(JSON.parse(value));}catch{return normalizeKitPreferences();}
}
export function readKitPreferences(storage) {
  try{return parseKitPreferences(storage.getItem(KIT_PREFERENCE_KEY));}catch{return normalizeKitPreferences();}
}
let kitPreferences;
function currentKitPreferences() {
  return kitPreferences ??= normalizeKitPreferences(getLearnerPreferences());
}
export function getKitPreferences(){return {...currentKitPreferences()};}
export function refreshKitPreferences() {
  kitPreferences=normalizeKitPreferences(getLearnerPreferences());
  return getKitPreferences();
}
function dispatchKitPreferences(saved) {
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('nota-preferences',{detail:{...getKitPreferences(),saved}}));
}
export function setKitPreferences(patch) {
  const saved=setLearnerPreferences(normalizeKitPreferences({...getLearnerPreferences(),...patch}));
  refreshKitPreferences();
  dispatchKitPreferences(saved);
  return saved;
}
if(typeof window!=='undefined')window.addEventListener('nota-learner-storage',event=>{
  if(!event.detail.keys.includes(KIT_PREFERENCE_KEY))return;
  const before=getKitPreferences();
  const after=refreshKitPreferences();
  if(before.language!==after.language||before.notation!==after.notation)dispatchKitPreferences(true);
});
export function kitText(source,values={},language=currentKitPreferences().language) {
  return (kitDictionary.get(source)?.[language]||source).replace(/\{(\w+)\}/g,(match,key)=>values[key]??match);
}
export function kitSpelling(spelling,preferences=currentKitPreferences()) {
  if(preferences.notation!=='solfege')return spelling;
  const syllables=preferences.language==='ru'?['До','Ре','Ми','Фа','Соль','Ля','Си']:['Do','Re','Mi','Fa','Sol','La','Si'];
  return String(spelling).replace(/^([CDEFGAB])/,(_,letter)=>syllables['CDEFGAB'.indexOf(letter)]);
}
export function kitNote(midi,{octave=true,flat=false}={}) {
  return kitSpelling((flat?CHORD_NOTE_LABELS:KIT_NOTES)[((midi%12)+12)%12]+(octave?Math.floor(midi/12)-1:''));
}
export function kitChord(notes) {
  const chordName=identifyChord(notes);
  if(!chordName)return null;
  const [root,quality]=chordName.split(' ');
  return `${kitSpelling(root)} ${kitText(quality)}`;
}
export function kitSemitones(n,language=currentKitPreferences().language) {
  if(language==='ru')return `${n} ${n%10===1&&n%100!==11?'полутон':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'полутона':'полутонов'}`;
  return `${n} ${language==='es'?(n===1?'semitono':'semitonos'):(n===1?'semitone':'semitones')}`;
}
export function kitInterval(n){return INTERVAL_NAMES[n]?kitText(INTERVAL_NAMES[n]):n===24?kitText('Two octaves'):kitSemitones(n);}

// Bind only known, static copy once. Updating text nodes in place preserves focus,
// pointer capture, active audio, and the current exercise state.
export function bindKitText(root) {
  const bindings=[];
  const visit=node=>{
    if(node.nodeType===3){const source=node.textContent.trim();if(kitDictionary.has(source)){const leading=node.textContent.match(/^\s*/)[0],trailing=node.textContent.match(/\s*$/)[0];bindings.push(()=>{node.textContent=leading+kitText(source)+trailing;});}return;}
    if(node.nodeType!==1&&node.nodeType!==9)return;
    if(node!==root&&(node.localName?.startsWith('nota-')||['script','style'].includes(node.localName)))return;
    for(const attr of ['aria-label','title']){const source=node.getAttribute?.(attr);if(kitDictionary.has(source))bindings.push(()=>node.setAttribute(attr,kitText(source)));}
    node.childNodes.forEach(visit);
  };
  visit(root);
  return ()=>bindings.forEach(update=>update());
}
