// Teaching cards are independent of the live instrument and exercise state.
const explainCopy = (en, ru, es) => ({ en, ru, es });
export const EXPLAINER_SCENES = [
  {
    id:'pitch', name:explainCopy('Pitch','Высота звука','Altura'), mark:'01',
    title:explainCopy('The same note. A little higher.','Та же нота. Чуть выше.','La misma nota. Más arriba.'),
    steps:[
      explainCopy('A note can sound low or high. Listen to {C} in two different octaves.','Звук может быть низким или высоким. Послушай {C} в двух разных октавах.','Una nota puede sonar grave o aguda. Escucha {C} en dos octavas distintas.'),
      explainCopy('Move to the right on a piano and the pitch rises. Each note is a little higher.','Двигайся вправо по клавишам — звук становится выше. Каждая следующая нота звучит чуть выше.','Al moverte a la derecha en el piano, la altura sube. Cada nota suena un poco más aguda.'),
      explainCopy('From one {C} to the next {C} is an octave. The name repeats; the pitch changes.','От одной {C} до следующей {C} — октава. Название повторяется, а высота меняется.','De un {C} al siguiente {C} hay una octava. El nombre se repite; la altura cambia.')
    ],
    labels:[explainCopy('Low / high','Низко / высоко','Grave / agudo'),explainCopy('Upward','Поднимаемся','Ascendemos'),explainCopy('An octave','Октава','Una octava')],
    takeaway:explainCopy('Higher pitch does not mean louder.','Выше по звучанию — не значит громче.','Más agudo no significa más fuerte.')
  },
  {
    id:'semitone', name:explainCopy('Semitone','Полутон','Semitono'), mark:'02',
    title:explainCopy('One tiny step between notes.','Один маленький шаг между нотами.','Un pequeño paso entre notas.'),
    steps:[
      explainCopy('A semitone is the distance to the very next piano key. Black keys count too.','Полутон — расстояние до ближайшей соседней клавиши. Чёрные клавиши тоже считаются.','Un semitono es la distancia a la tecla vecina más cercana. Las teclas negras también cuentan.'),
      explainCopy('From {C} to {D} there are two semitones. Together they make one whole tone.','От {C} до {D} — два полутона. Вместе они составляют один тон.','De {C} a {D} hay dos semitonos. Juntos forman un tono.'),
      explainCopy('There is no black key between {E} and {F}. These two white keys are one semitone apart.','Между {E} и {F} нет чёрной клавиши. Эти две белые клавиши разделяет один полутон.','No hay tecla negra entre {E} y {F}. Estas dos teclas blancas están a un semitono de distancia.')
    ],
    labels:[explainCopy('One step','Один шаг','Un paso'),explainCopy('Two steps','Два шага','Dos pasos'),explainCopy('White neighbours','Белые соседи','Teclas blancas')],
    takeaway:explainCopy('Count every key, including the black ones.','Считай все клавиши, включая чёрные.','Cuenta todas las teclas, también las negras.')
  },
  {
    id:'interval', name:explainCopy('Interval','Интервал','Intervalo'), mark:'03',
    title:explainCopy('Hear the space between two notes.','Услышь расстояние между нотами.','Escucha la distancia entre notas.'),
    steps:[
      explainCopy('An interval is the distance between two notes. From {C} to {E}: four semitones, a major third.','Интервал — расстояние между двумя нотами. От {C} до {E}: четыре полутона, большая терция.','Un intervalo es la distancia entre dos notas. De {C} a {E}: cuatro semitonos, una tercera mayor.'),
      explainCopy('Play the same notes together. The distance stays the same, but now you hear their combination.','Сыграй те же ноты вместе. Расстояние остаётся прежним, но теперь слышно их сочетание.','Toca las mismas notas juntas. La distancia no cambia, pero ahora escuchas su combinación.'),
      explainCopy('Move the upper note to {G}. Seven semitones from {C} make a perfect fifth.','Перенеси верхнюю ноту на {G}. Семь полутонов от {C} образуют чистую квинту.','Mueve la nota superior a {G}. Siete semitonos desde {C} forman una quinta justa.')
    ],
    labels:[explainCopy('One after another','По очереди','Una tras otra'),explainCopy('Together','Вместе','Juntas'),explainCopy('A wider interval','Шире','Más distancia')],
    takeaway:explainCopy('Count the gaps between notes, not the starting note.','Считай промежутки между нотами, а не начальную ноту.','Cuenta los pasos entre notas, no la nota inicial.')
  },
  {
    id:'chord', name:explainCopy('Triad','Трезвучие','Tríada'), mark:'04',
    title:explainCopy('Three notes. One chord.','Три ноты. Один аккорд.','Tres notas. Un acorde.'),
    steps:[
      explainCopy('Start with {C}. This is the root: the note that gives the chord its name.','Начни с {C}. Это основной тон — нота, которая даёт аккорду имя.','Empieza con {C}. Es la fundamental: la nota que da nombre al acorde.'),
      explainCopy('Add {E}, four semitones above {C}. You have a major third.','Добавь {E}, на четыре полутона выше {C}. Получилась большая терция.','Añade {E}, cuatro semitonos por encima de {C}. Ya tienes una tercera mayor.'),
      explainCopy('Add {G}, three semitones above {E}. Play all three together: {C} major.','Добавь {G}, на три полутона выше {E}. Сыграй все три вместе: получился {C} мажор.','Añade {G}, tres semitonos por encima de {E}. Toca las tres juntas: {C} mayor.')
    ],
    labels:[explainCopy('Root','Основной тон','Fundamental'),explainCopy('Add the third','Добавляем терцию','Añade la tercera'),explainCopy('The whole chord','Аккорд целиком','El acorde completo')],
    takeaway:explainCopy('A major triad: 4 semitones + 3 semitones.','Мажорное трезвучие: 4 полутона + 3 полутона.','Tríada mayor: 4 semitonos + 3 semitonos.')
  },
  {
    id:'quality', name:explainCopy('Major / minor','Мажор / минор','Mayor / menor'), mark:'05',
    title:explainCopy('One note changes the colour.','Одна нота меняет характер.','Una nota cambia el color.'),
    steps:[
      explainCopy('Listen to {C} major: {C}, {E}, {G}. Notice the colour of these three notes together.','Послушай {C} мажор: {C}, {E}, {G}. Запомни, как звучат эти три ноты вместе.','Escucha {C} mayor: {C}, {E}, {G}. Fíjate en el color de estas tres notas juntas.'),
      explainCopy('Lower only the middle note by one semitone, to {Eb}. Now it is {C} minor.','Опусти только среднюю ноту на полутон, до {Eb}. Теперь это {C} минор.','Baja solo la nota central un semitono, hasta {Eb}. Ahora es {C} menor.'),
      explainCopy('Compare them. The root and fifth stay in place; the third changes the character.','Сравни их. Основной тон и квинта остаются на месте; характер меняет терция.','Compáralos. La fundamental y la quinta no se mueven; la tercera cambia el carácter.')
    ],
    labels:[explainCopy('Major','Мажор','Mayor'),explainCopy('Minor','Минор','Menor'),explainCopy('Compare','Сравниваем','Compara')],
    takeaway:explainCopy('Major: 4 + 3. Minor: 3 + 4.','Мажор: 4 + 3. Минор: 3 + 4.','Mayor: 4 + 3. Menor: 3 + 4.')
  },
  {
    id:'scale', name:explainCopy('Scale','Гамма','Escala'), mark:'06',
    title:explainCopy('A pattern that leads you home.','Маршрут, который ведёт домой.','Un camino de vuelta a casa.'),
    steps:[
      explainCopy('A scale puts notes in order. Begin {C} major with {C}, {D}, {E}, {F}.','Гамма собирает ноты по порядку. Начни {C} мажор с {C}, {D}, {E}, {F}.','Una escala ordena las notas. Empieza {C} mayor con {C}, {D}, {E}, {F}.'),
      explainCopy('The gaps are not all equal. There is only one semitone between {E}–{F} and {B}–{C}.','Шаги не одинаковы. Между {E}–{F} и {B}–{C} — всего по одному полутону.','Los pasos no son iguales. Entre {E}–{F} y {B}–{C} hay solo un semitono.'),
      explainCopy('Listen all the way up to the next {C}. The major-scale pattern is 2–2–1–2–2–2–1 semitones.','Послушай весь путь до следующей {C}. Формула мажорной гаммы: 2–2–1–2–2–2–1 полутонов.','Escucha el recorrido hasta el siguiente {C}. El patrón mayor es 2–2–1–2–2–2–1 semitonos.')
    ],
    labels:[explainCopy('First four notes','Первые четыре','Primeras cuatro'),explainCopy('Small steps','Маленькие шаги','Pasos pequeños'),explainCopy('A full octave','Целая октава','Una octava entera')],
    takeaway:explainCopy('The pattern stays the same when the starting note changes.','Начальную ноту можно менять — формула сохраняется.','Puedes cambiar la nota inicial; el patrón se mantiene.')
  },
  {
    id:'rhythm', name:explainCopy('Rhythm & rests','Ритм и паузы','Ritmo y silencios'), mark:'07',
    title:explainCopy('Sound has a place. So does silence.','У звука есть место. У тишины тоже.','El sonido tiene su lugar. El silencio también.'),
    steps:[
      explainCopy('In this 4/4 bar, count four steady beats. A quarter note lasts one beat.','В этом такте 4/4 считай четыре ровные доли. Четвертная нота длится одну долю.','En este compás de 4/4, cuenta cuatro pulsos regulares. Una negra dura un pulso.'),
      explainCopy('Split each beat in two. Two eighth notes fit into the same time as one quarter note.','Раздели каждую долю пополам. Две восьмые занимают столько же времени, сколько одна четверть.','Divide cada pulso en dos. Dos corcheas duran lo mismo que una negra.'),
      explainCopy('Leave beat two silent. A rest takes up time too: keep counting even when nothing sounds.','Оставь вторую долю без звука. Пауза тоже занимает время: продолжай считать в тишине.','Deja el segundo pulso en silencio. Un silencio también ocupa tiempo: sigue contando.')
    ],
    labels:[explainCopy('Quarter notes','Четверти','Negras'),explainCopy('Eighth notes','Восьмые','Corcheas'),explainCopy('A rest','Пауза','Un silencio')],
    takeaway:explainCopy('The beat keeps going through notes and rests.','Пульс продолжается и в нотах, и в паузах.','El pulso continúa entre notas y silencios.')
  },
  {
    id:'tempo', name:explainCopy('Tempo','Темп','Tempo'), mark:'08',
    title:explainCopy('The same pulse. A different pace.','Тот же пульс. Другая скорость.','El mismo pulso. Otra velocidad.'),
    steps:[
      explainCopy('Tempo tells us how fast the beat goes. At 60 BPM, there is one beat every second.','Темп задаёт скорость пульса. При 60 BPM одна доля звучит каждую секунду.','El tempo indica la velocidad del pulso. A 60 BPM, hay un pulso cada segundo.'),
      explainCopy('At 90 BPM the beats come closer together. Listen to the same four beats at a quicker pace.','При 90 BPM доли идут чаще. Послушай те же четыре доли в более быстром темпе.','A 90 BPM, los pulsos llegan más juntos. Escucha los mismos cuatro a un ritmo más rápido.'),
      explainCopy('At 120 BPM there are two beats per second. The tempo doubled; the rhythm did not change.','При 120 BPM за секунду звучат две доли. Темп удвоился, а ритм остался прежним.','A 120 BPM hay dos pulsos por segundo. El tempo se duplicó; el ritmo no cambió.')
    ],
    labels:[explainCopy('60 BPM','60 BPM','60 BPM'),explainCopy('90 BPM','90 BPM','90 BPM'),explainCopy('120 BPM','120 BPM','120 BPM')],
    takeaway:explainCopy('BPM = beats per minute.','BPM — число долей в минуту.','BPM = pulsos por minuto.')
  }
];

export function explanationTimeline(topic, step = 0) {
  const s=Math.max(0,Math.min(2,Math.trunc(Number(step)||0)));
  const sequence=(notes, spacing=550)=>notes.map((note,i)=>({at:i*spacing,notes:[note],duration:spacing*.82}));
  let frames=[], duration;
  if(topic==='pitch') frames=sequence(s===1?[60,64,67,72]:[60,72],700);
  if(topic==='semitone') frames=sequence(s===0?[60,61]:s===1?[60,61,62]:[64,65],600);
  if(topic==='interval') frames=s===1?[{at:0,notes:[60,64],duration:1400}]:sequence([60,s===2?67:64],700);
  if(topic==='chord') frames=s===0?sequence([60]):s===1?sequence([60,64]):[...sequence([60,64,67],430),{at:1550,notes:[60,64,67],duration:1300}];
  if(topic==='quality') frames=s===2?[{at:0,notes:[60,64,67],duration:1100,group:'major'},{at:1600,notes:[60,63,67],duration:1100,group:'minor'}]:[{at:0,notes:s===0?[60,64,67]:[60,63,67],duration:1400,group:s===0?'major':'minor'}];
  if(topic==='scale') frames=sequence(s===0?[60,62,64,65]:s===1?[64,65,71,72]:[60,62,64,65,67,69,71,72],450);
  if(topic==='rhythm') {
    const beats=s===0?[0,1,2,3]:s===1?[0,.5,1,1.5,2,2.5,3,3.5]:[0,1,2,2.5,3];
    frames=beats.map(beat=>({at:beat*750,beat,notes:s===2&&beat===1?[]:[60],rest:s===2&&beat===1,accent:beat===0,duration:(s===1||s===2&&(beat===2||beat===2.5))?375:750}));
    duration=3000;
  }
  if(topic==='tempo') {
    const beatMs=60000/[60,90,120][s];
    frames=[0,1,2,3].map(beat=>({at:beat*beatMs,beat,percussion:true,accent:beat===0,duration:beatMs}));
    duration=beatMs*4;
  }
  return {frames,duration:duration??Math.max(0,...frames.map(frame=>frame.at+frame.duration))+180};
}
