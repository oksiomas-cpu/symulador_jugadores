// «Мафия» · ТАЙНАЯ КОМНАТА · подготовка к игре · уровень 1 (ser, estar, hay).
// Решения Оксаны 30.11.2026: тайная комната в здании курса глаголов (не окно-модуль), по уровням;
// четыре тайных дневника по ролям от первого лица; перекрёстные вопросы; упражнения по образцу
// живой книги и тренажёра времён; оформление — стиль «Мафии»; русского перевода в текстах нет —
// каждое слово нажимается (перевод и «+ Mi diccionario»). Канон текста — Notion,
// «Мафия · Подготовка · Уровень 1 · Тайные дневники».
// Подстановки: {NOMBRE} — имя игрока, {CIUDAD} — его город, {м|ж} — по роду говорящего.

export const PREP_ROLES = [
  { id: "civil", name: "Мирный", icon: "role-civil" },
  { id: "mafia", name: "Мафия", icon: "role-mafia" },
  { id: "doctor", name: "Доктор", icon: "role-doctor" },
  { id: "detective", name: "Детектив", icon: "role-detective" },
];

// ---------- 1 · Мой тайный дневник ----------
export const DIARY_START = [
  "Me llamo {NOMBRE}. Soy de {CIUDAD}. Hoy estoy en el casino de La Ciudad de los Sentidos. Hay una partida de Mafia.",
  "En la mesa hay siete jugadores. Hay una mafia, un doctor, un detective y cuatro ciudadanos. Nadie sabe quién es quién.",
  "Soy {nuevo|nueva} en el juego. Estoy un poco {nervioso|nerviosa}, pero estoy {contento|contenta}.",
  "Miro mi móvil. Ya sé mi rol.",
];
export const DIARY_END = {
  civil: [
    "Soy {ciudadano|ciudadana}. No tengo un poder especial: solo tengo mi voz y mi voto.",
    "Mi trabajo es importante: tengo que encontrar a la mafia. Escucho a todos y hago preguntas: «¿Eres de la mafia?», «¿Por qué hablas tan poco?».",
    "Si alguien es sospechoso, lo digo: «Creo que … es de la mafia, porque no responde a las preguntas».",
    "Si alguien me acusa, me defiendo: «No soy de la mafia, porque no tengo nada que esconder».",
    "Hoy la mafia está en la mesa. Y yo estoy aquí para encontrarla.",
  ],
  mafia: [
    "Soy de la mafia. Es mi secreto, y solo está aquí, en mi diario.",
    "En la mesa no digo la verdad. Digo: «No soy de la mafia. Soy una persona tranquila».",
    "Por fuera estoy {tranquilo|tranquila}. Por dentro, no.",
    "Mi plan es simple: hablo con calma, respondo rápido y ayudo a todos. Así nadie sospecha de mí.",
    "A veces acuso a otra persona: «Creo que … es de la mafia, porque cambia de opinión todo el tiempo».",
    "Si alguien me pregunta «¿Eres de la mafia?», sonrío y digo: «No, claro que no. ¿Y tú?».",
    "Es difícil mentir en español. Pero hoy es mi día.",
  ],
  doctor: [
    "Soy {el doctor|la doctora}. Mi trabajo es secreto: en cada acción protejo a una persona.",
    "Si la mafia dispara a esa persona, no pasa nada: está a salvo.",
    "En la mesa no digo mi rol. Si la mafia sabe quién es el doctor, soy su próximo objetivo.",
    "Por eso hablo como todos: «No soy de la mafia, porque quiero ayudar, no disparar».",
    "Escucho bien: ¿quién está en peligro? ¿Quién necesita protección?",
    "Al final del juego, puedo decir la verdad: «Soy {el doctor|la doctora}. He dado tres protecciones».",
    "Hoy no hay héroes. Solo hay {un doctor|una doctora} en silencio.",
  ],
  detective: [
    "Soy {el|la} detective. En cada acción pongo una marca negra a una persona: es mi sospecha.",
    "Tres marcas negras en la mafia, y la ciudad gana.",
    "Pero cuidado: en la mesa no digo mi rol. Si la mafia sabe quién soy, estoy en peligro.",
    "Por eso hago preguntas, como todos: «¿Tienes un rol especial?», «¿Sabes quién es la mafia?».",
    "Escucho las respuestas. La mafia miente, pero a veces sus respuestas no son lógicas.",
    "Al final del juego, digo: «Soy {el|la} detective. He puesto … sospechas».",
    "Hoy busco la verdad. Y la verdad está en la mesa.",
  ],
};

// ---------- 2 · Перекрёстный допрос ----------
// me: меня спрашивают (q) — мой ответ по роли (a); later: вопрос про выстрелы/метки — только после первого действия.
// ask: я спрашиваю — игрок за столом отвечает одним из вариантов (по своему роду {м|ж}).
export const CROSS = {
  civil: {
    me: [
      { q: "¿Eres de la mafia?", a: "No, no soy de la mafia, porque no tengo nada que esconder." },
      { q: "¿Tienes un rol especial?", a: "No, soy {ciudadano|ciudadana}. Solo tengo mi voto." },
      { q: "¿Estás bien?", a: "Sí, estoy bien, pero estoy un poco {nervioso|nerviosa}." },
      { q: "¿Hay alguien sospechoso aquí?", a: "Sí: … . Habla muy poco." },
    ],
    ask: ["¿Por qué hablas tan poco?", "¿Sabes quién es la mafia?", "¿Confías en Ana?"],
  },
  mafia: {
    me: [
      { q: "¿Eres de la mafia?", a: "No, claro que no. ¿Y tú?", note: "За столом мафия врёт." },
      { q: "¿Tienes un rol especial?", a: "No, soy {ciudadano|ciudadana}. Solo tengo mi voto.", note: "Тоже ложь: мафия прячется за мирного." },
      { q: "¿Estás bien?", a: "Sí, estoy muy {tranquilo|tranquila}.", note: "Спокойствие только снаружи." },
      { q: "¿Sabes quién es la mafia?", a: "Sí: … . Cambia de opinión todo el tiempo.", note: "Мафия подставляет другого." },
    ],
    ask: ["¿Tienes un rol especial?", "¿Puedes decir tu rol?", "¿Me acusas a mí?"],
  },
  doctor: {
    me: [
      { q: "¿Eres de la mafia?", a: "No, no soy de la mafia, porque quiero ayudar, no disparar." },
      { q: "¿Puedes decir tu rol?", a: "No, todavía no. Es pronto.", note: "Доктор роль не выдаёт." },
      { q: "¿Te han disparado?", a: "No, nadie me ha disparado.", later: true },
      { q: "¿Estás en peligro?", a: "No, estoy bien. ¿Y tú?", later: true },
    ],
    ask: ["¿Estás en peligro?", "¿Te han disparado?", "¿Estás bien?"],
  },
  detective: {
    me: [
      { q: "¿Eres de la mafia?", a: "No. Si soy de la mafia, ¿por qué hago tantas preguntas?" },
      { q: "¿Tienes un rol especial?", a: "No, solo tengo mi voto.", note: "Маленькая ложь: детектив себя бережёт." },
      { q: "¿Sabes quién es la mafia?", a: "Todavía no. Pero escucho." },
      { q: "¿Por qué haces tantas preguntas?", a: "Porque quiero encontrar a la mafia, como todos." },
    ],
    ask: ["¿Eres de la mafia?", "¿Sabes quién es la mafia?", "¿Por qué cambias de opinión?"],
  },
};
const LATER = ["¿Te han disparado?", "¿Estás en peligro?"];
export const isLaterQ = (q) => LATER.includes(q);
// Ответы игроков за столом на мои вопросы (у каждого своя правда — или ложь).
export const TABLE_ANSWERS = {
  "¿Por qué hablas tan poco?": ["Prefiero escuchar y pensar.", "Porque estoy un poco {nervioso|nerviosa}."],
  "¿Sabes quién es la mafia?": ["Todavía no. Pero escucho.", "Sí: Luis. Cambia de opinión todo el tiempo."],
  "¿Confías en Ana?": ["Sí, habla con calma.", "No, Ana no responde a las preguntas."],
  "¿Tienes un rol especial?": ["No, solo tengo mi voto.", "Sí, pero no puedo decir cuál."],
  "¿Puedes decir tu rol?": ["No, todavía no. Es pronto.", "Sí: soy {ciudadano|ciudadana}."],
  "¿Me acusas a mí?": ["No, solo hago preguntas.", "Sí, porque me parece raro lo que dices."],
  "¿Estás en peligro?": ["Sí, con una marca más salgo del juego.", "No, estoy bien."],
  "¿Te han disparado?": ["Sí, me han disparado. Tengo una herida.", "No, nadie me ha disparado."],
  "¿Estás bien?": ["Sí, estoy bien, gracias.", "No mucho. Estoy {nervioso|nerviosa}."],
  "¿Eres de la mafia?": ["No, no soy de la mafia, porque no tengo nada que esconder.", "No. Si soy de la mafia, ¿por qué hablo tanto?"],
  "¿Por qué cambias de opinión?": ["Porque escucho a todos y pienso.", "No cambio de opinión. Digo lo mismo desde el principio."],
};
// Кто сидит напротив (портреты как в тренировке).
export const TABLE = [
  { name: "Carmen", g: "f", identity: { portrait: "bob", tone: "lilac" } },
  { name: "Diego", g: "m", identity: { portrait: "curls", tone: "ochre" } },
  { name: "Ana", g: "f", identity: { portrait: "bun", tone: "rose" } },
  { name: "Luis", g: "m", identity: { portrait: "crop", tone: "blue" } },
];

// ---------- 3 · Вопросы ведущего (ответ вслух, подсказка — из дневника) ----------
export const HOST_Q = {
  common: [
    { q: "¿Cómo te llamas?", a: "Me llamo {NOMBRE}." },
    { q: "¿De dónde eres?", a: "Soy de {CIUDAD}." },
    { q: "¿Dónde estás hoy?", a: "Hoy estoy en el casino de La Ciudad de los Sentidos." },
    { q: "¿Cuántos jugadores hay en la mesa?", a: "En la mesa hay siete jugadores." },
    { q: "¿Cuántos ciudadanos hay?", a: "Hay cuatro ciudadanos." },
    { q: "¿Cómo estás hoy?", a: "Estoy un poco {nervioso|nerviosa}, pero estoy {contento|contenta}." },
  ],
  civil: [
    { q: "¿Tienes un poder especial?", a: "No, solo tengo mi voz y mi voto." },
    { q: "¿Qué tienes que hacer?", a: "Tengo que encontrar a la mafia." },
    { q: "¿Qué dices si alguien te acusa?", a: "No soy de la mafia, porque no tengo nada que esconder." },
  ],
  mafia: [
    { q: "¿Dices la verdad en la mesa?", a: "No, en la mesa no digo la verdad." },
    { q: "¿Cuál es tu plan?", a: "Hablo con calma, respondo rápido y ayudo a todos." },
    { q: "¿Qué respondes si alguien pregunta «¿Eres de la mafia?»?", a: "No, claro que no. ¿Y tú?" },
  ],
  doctor: [
    { q: "¿Qué haces en cada acción?", a: "En cada acción protejo a una persona." },
    { q: "¿Por qué no dices tu rol?", a: "Porque si la mafia sabe quién es el doctor, soy su próximo objetivo." },
    { q: "¿Qué puedes decir al final del juego?", a: "Soy {el doctor|la doctora}. He dado tres protecciones." },
  ],
  detective: [
    { q: "¿Qué pones en cada acción?", a: "Pongo una marca negra a una persona." },
    { q: "¿Cuántas marcas negras necesita la ciudad?", a: "Tres marcas negras en la mafia, y la ciudad gana." },
    { q: "¿Por qué haces preguntas como todos?", a: "Porque en la mesa no digo mi rol." },
  ],
};

// ---------- 4 · Украденные глаголы ----------
export const STOLEN_OPTIONS = ["soy", "es", "estoy", "está", "hay"];
export const STOLEN = {
  common: [
    { s: "Me llamo {NOMBRE}. ___ de {CIUDAD}.", a: "soy" },
    { s: "Hoy ___ en el casino.", a: "estoy" },
    { s: "___ una partida de Mafia.", a: "hay" },
    { s: "En la mesa ___ siete jugadores.", a: "hay" },
    { s: "___ un poco {nervioso|nerviosa}.", a: "estoy" },
    { s: "___ {nuevo|nueva} en el juego.", a: "soy" },
  ],
  civil: [
    { s: "___ {ciudadano|ciudadana}.", a: "soy" },
    { s: "Si alguien ___ sospechoso, lo digo.", a: "es" },
    { s: "Hoy la mafia ___ en la mesa.", a: "está" },
  ],
  mafia: [
    { s: "___ de la mafia.", a: "soy" },
    { s: "Es mi secreto, y solo ___ aquí, en mi diario.", a: "está" },
    { s: "Por fuera ___ {tranquilo|tranquila}.", a: "estoy" },
    { s: "___ difícil mentir en español.", a: "es" },
  ],
  doctor: [
    { s: "___ {el doctor|la doctora}.", a: "soy" },
    { s: "Si la mafia dispara a esa persona, ___ a salvo.", a: "está" },
    { s: "Hoy no ___ héroes.", a: "hay" },
    { s: "¿Quién ___ en peligro?", a: "está" },
  ],
  detective: [
    { s: "___ {el|la} detective.", a: "soy" },
    { s: "Si la mafia sabe quién soy, ___ en peligro.", a: "estoy" },
    { s: "La verdad ___ en la mesa.", a: "está" },
    { s: "___ mi sospecha.", a: "es" },
  ],
};
export const STOLEN_WHY = {
  soy: "soy — кто я, откуда, какая роль (ser).",
  es: "es — кто он/она/это, какое это (ser).",
  estoy: "estoy — где я и как я себя чувствую (estar).",
  está: "está — где он/она/это и в каком состоянии (estar).",
  hay: "hay — что есть, сколько чего есть (haber).",
};

// ---------- 5 · Скажи от другого лица (yo → él / ella) ----------
export const OTHER = [
  { yo: "Soy de la mafia.", ok: "Carmen es de la mafia.", bad: ["Carmen está de la mafia.", "Carmen soy de la mafia."] },
  { yo: "Estoy un poco nerviosa.", ok: "Carmen está un poco nerviosa.", bad: ["Carmen es un poco nerviosa.", "Carmen estoy un poco nerviosa."] },
  { yo: "Soy nuevo en el juego.", ok: "Diego es nuevo en el juego.", bad: ["Diego está nuevo en el juego.", "Diego eres nuevo en el juego."] },
  { yo: "Hoy estoy en el casino.", ok: "Hoy Diego está en el casino.", bad: ["Hoy Diego es en el casino.", "Hoy Diego hay en el casino."] },
  { yo: "No tengo un poder especial.", ok: "Carmen no tiene un poder especial.", bad: ["Carmen no tengo un poder especial.", "Carmen no tienes un poder especial."] },
  { yo: "Escucho a todos.", ok: "Diego escucha a todos.", bad: ["Diego escucho a todos.", "Diego escuchas a todos."] },
  { yo: "En la mesa no digo la verdad.", ok: "En la mesa Carmen no dice la verdad.", bad: ["En la mesa Carmen no digo la verdad.", "En la mesa Carmen no dices la verdad."] },
  { yo: "Protejo a una persona.", ok: "Diego protege a una persona.", bad: ["Diego protejo a una persona.", "Diego proteges a una persona."] },
  { yo: "Busco la verdad.", ok: "Carmen busca la verdad.", bad: ["Carmen busco la verdad.", "Carmen buscas la verdad."] },
  { yo: "Pongo una marca negra.", ok: "Diego pone una marca negra.", bad: ["Diego pongo una marca negra.", "Diego pones una marca negra."] },
];

// ---------- 6 · Сегодня → завтра ----------
export const TOMORROW = [
  { hoy: "Hoy estoy en el casino.", ok: "Mañana voy a estar en el casino.", bad: ["Mañana voy a estoy en el casino.", "Mañana voy estar en el casino."] },
  { hoy: "Hoy hay una partida de Mafia.", ok: "Mañana va a haber una partida de Mafia.", bad: ["Mañana va a hay una partida de Mafia.", "Mañana voy a haber una partida de Mafia."] },
  { hoy: "Estoy un poco {nervioso|nerviosa}.", ok: "Mañana voy a estar un poco {nervioso|nerviosa}.", bad: ["Mañana voy a estoy un poco {nervioso|nerviosa}.", "Mañana va a estar un poco {nervioso|nerviosa}."] },
  { hoy: "Escucho a todos.", ok: "Mañana voy a escuchar a todos.", bad: ["Mañana voy a escucho a todos.", "Mañana voy escuchar a todos."] },
  { hoy: "Hago preguntas.", ok: "Mañana voy a hacer preguntas.", bad: ["Mañana voy a hago preguntas.", "Mañana va a hacer preguntas."] },
  { hoy: "No digo mi rol.", ok: "Mañana no voy a decir mi rol.", bad: ["Mañana no voy a digo mi rol.", "Mañana no va a decir mi rol."] },
  { hoy: "Busco la verdad.", ok: "Mañana voy a buscar la verdad.", bad: ["Mañana voy a busco la verdad.", "Mañana voy buscar la verdad."] },
  { hoy: "En la mesa hay siete jugadores.", ok: "Mañana en la mesa va a haber siete jugadores.", bad: ["Mañana en la mesa va a hay siete jugadores.", "Mañana en la mesa van a haber siete jugadores."] },
];

// ---------- 7 · Чей это дневник? ----------
export const WHOSE = [
  { s: "Solo tengo mi voz y mi voto.", r: "civil", why: "Особой силы нет — только голос: это мирный." },
  { s: "Hoy la mafia está en la mesa. Y yo estoy aquí para encontrarla.", r: "civil", why: "Ищет мафию и ничего не прячет — мирный." },
  { s: "Por fuera estoy tranquila. Por dentro, no.", r: "mafia", why: "Спокойствие снаружи, тревога внутри — мафия прячется." },
  { s: "Es difícil mentir en español.", r: "mafia", why: "За столом врёт только мафия." },
  { s: "En cada acción protejo a una persona.", r: "doctor", why: "Защищает — это доктор." },
  { s: "Hoy no hay héroes.", r: "doctor", why: "Тихий герой, который спасает, — доктор." },
  { s: "Pongo una marca negra a una persona.", r: "detective", why: "Чёрную метку ставит детектив." },
  { s: "La mafia miente, pero a veces sus respuestas no son lógicas.", r: "detective", why: "Ловит мафию на нелогичных ответах — детектив." },
];

export const fillPrep = (t, { name, city, gender }) => String(t)
  .replace(/\{NOMBRE\}/g, name || "…")
  .replace(/\{CIUDAD\}/g, city || "…")
  .replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => gender === "f" ? f : gender === "m" ? m : `${m}/${f}`);
