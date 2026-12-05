// ============================================================
// ТЕКСТЫ игры «Мафия» · уровень 1 (A1–A2).
// Источник: Notion, «Игра «Мафия» · ТЗ для контента: тексты пультов (A2)»,
// раунды 1–6 (черновики 28.11.2026), перенос по «да» Оксаны 29.11.2026.
//
// Формат фразы: { id, es, ru, words, tag }
//   es    — испанская фраза; «…» игрок вставляет своё;
//           {муж.|жен.} — форма по роду говорящего (пока пульт показывает «муж./жен.»,
//           выбор рода в пульте — отдельная доработка).
//   ru    — смысловая подсказка;
//   words — новые слова «форма — перевод · начальная форма» (для «Mi diccionario», пока не показываются);
//   tag   — глагольная конструкция (для курса глаголов, пока не показывается).
// Опоры ответа на вопросы — si / no (решение Оксаны 28.11): врать или нет, решает игрок.
// Пустая ячейка → на пульте «Текст появится позже». После правки нужна публикация сайта.
// ============================================================

const p = (id, es, ru, words = [], tag = "") => ({ id, es, ru, words, tag });

// ---------- Раунд 1 · круг 1 · визитка (до раздачи ролей, одна на всех) ----------
export const VISITKA = [
  p("V1", "Hola, me llamo … . Soy de … y vivo en … .", "Привет, меня зовут … Я из …, живу в …", ["me llamo — меня зовут · llamarse", "vivo — я живу · vivir"], "ser (de)"),
  p("V2", "Me llamo … . Soy {profesor|profesora} y trabajo en … .", "Меня зовут … Я преподаватель, работаю в …", ["profesor/profesora — преподаватель", "trabajo — я работаю · trabajar"], "ser (профессия)"),
  p("V3", "Soy … . Estoy aquí porque quiero hablar español.", "Я … Я здесь, потому что хочу говорить по-испански.", ["aquí — здесь", "porque — потому что", "quiero — хочу · querer", "hablar — говорить"], "estar (aquí) · querer + инф."),
  p("V4", "Hola a todos. Soy {nuevo|nueva} en el club y estoy {contento|contenta} de jugar.", "Всем привет. Я новенький в клубе и рад играть.", ["todos — все · todo", "nuevo/nueva — новый, новенький", "contento/contenta — довольный, рад", "jugar — играть"], "ser vs estar"),
  p("V5", "Me llamo … . Me gusta … , pero no me gusta perder.", "Меня зовут … Мне нравится …, но не нравится проигрывать.", ["me gusta — мне нравится · gustar", "pero — но", "perder — проигрывать"], "gustar"),
  p("V6", "Soy de … . En mi ciudad hay … y … .", "Я из … В моём городе есть … и …", ["ciudad — город", "hay — есть, имеется · haber"], "hay"),
  p("V7", "Soy … . No soy {famoso|famosa}, pero tengo un secreto.", "Я … Я не знаменит, но у меня есть секрет.", ["famoso/famosa — знаменитый", "tengo — у меня есть · tener", "secreto — секрет"], "ser · tener"),
  p("V8", "Hoy no soy yo. Me llamo … y soy {un|una} … de … .", "Сегодня я не я. Меня зовут …, я … из … (визитка персонажа)", ["hoy — сегодня", "yo — я"], "ser (роль-персонаж)"),
];

// ---------- Раунд 3 · блок A · круг 3+ · общий для всех ролей ----------
// Три хода: защищаю себя · поддерживаю · обвиняю
export const MOVES = [
  p("H1", "Yo no soy de la mafia, porque …", "Защищаю себя: я не мафия, потому что …", [], "ser"),
  p("H2", "Creo que … no es de la mafia, porque …", "Поддерживаю: думаю, … не мафия, потому что …", [], "creo que · ser"),
  p("H3", "Creo que … es de la mafia, porque …", "Обвиняю: думаю, … — мафия, потому что …", [], "creo que · ser"),
];

// «Защищаю себя» с готовой причиной (утверждено Оксаной 02.12): вместо обрывка «Yo no soy de la mafia, porque …»
export const SELF_DEFENSE = [
  p("S1", "Yo no soy de la mafia, porque la mafia me ha disparado.", "Я не мафия: мафия в меня стреляла.", ["disparar — стрелять"], "ser · Pretérito Perfecto Compuesto"),
  p("S2", "Yo no soy de la mafia, porque respondo a todas las preguntas.", "Я не мафия: я отвечаю на все вопросы.", ["responder — отвечать", "todas — все · todo"], "ser · presente (yo)"),
  p("S3", "Yo no soy de la mafia, porque digo lo mismo desde el principio.", "Я не мафия: я с самого начала говорю одно и то же.", ["lo mismo — то же самое", "desde el principio — с самого начала"], "ser · decir"),
  p("S4", "Yo no soy de la mafia, porque no acuso a nadie sin razón.", "Я не мафия: я никого не обвиняю без причины.", ["acusar — обвинять", "nadie — никто", "sin razón — без причины"], "ser · presente (yo)"),
  p("S5", "Yo no soy de la mafia, porque el doctor me ha protegido.", "Я не мафия: меня защитил доктор.", ["proteger — защищать (protegido — защитил)"], "ser · Pretérito Perfecto Compuesto"),
];

// Банк причин (после porque …)
export const REASONS_SUPPORT = [
  p("R1", "responde rápido.", "быстро отвечает.", ["responder — отвечать", "rápido — быстро"]),
  p("R2", "habla con calma.", "говорит спокойно.", ["calma — спокойствие"]),
  p("R3", "dice lo mismo desde el principio.", "с самого начала говорит одно и то же.", ["lo mismo — то же самое", "desde el principio — с самого начала"]),
  p("R4", "me defiende.", "защищает меня.", ["defender — защищать"]),
  p("R5", "vota conmigo.", "голосует со мной.", ["votar — голосовать", "conmigo — со мной"]),
];
export const REASONS_ACCUSE = [
  p("R6", "no responde a las preguntas.", "не отвечает на вопросы.", ["pregunta — вопрос"]),
  p("R7", "habla demasiado.", "слишком много говорит.", ["demasiado — слишком (много)"]),
  p("R8", "habla muy poco.", "говорит очень мало.", ["poco — мало"]),
  p("R9", "me acusa sin razón.", "обвиняет меня без причины.", ["acusar — обвинять", "sin razón — без причины"]),
  p("R10", "siempre vota contra mí.", "всегда голосует против меня.", ["siempre — всегда", "contra — против"]),
  p("R11", "cambia de opinión todo el tiempo.", "всё время меняет мнение.", ["cambiar de opinión — менять мнение", "todo el tiempo — всё время"]),
  p("R12", "defiende a … todo el tiempo.", "всё время защищает …"),
];

// О своих метках (можно сказать, можно промолчать; правда или ложь)
export const ABOUT_MARKS = [
  p("K1", "Me han disparado, pero el doctor me ha salvado.", "В меня стреляли, но доктор меня спас.", ["disparar — стрелять", "salvar — спасти"], "Pretérito Perfecto Compuesto"),
  p("K2", "Tengo un disparo. Con dos más, salgo del juego.", "У меня один выстрел. Ещё два — и я выбываю.", ["disparo — выстрел", "salir — выходить", "juego — игра"], "tener · presente (yo)"),
  p("K3", "Tengo una sospecha, pero no soy de la mafia.", "На мне подозрение, но я не мафия.", ["sospecha — подозрение"], "tener · ser"),
  p("K4", "No tengo ninguna marca. Estoy {tranquilo|tranquila}.", "У меня нет ни одной метки. Я спокоен.", ["ninguna — ни одной · ninguno"], "tener · estar"),
];

// ---------- Раунды 2 и 3 · фразы ролей ----------
// Ключ 2 — круг «я не мафия, потому что…»; ключ 3 — фразы роли в круге 3 и дальше (блок B).
export const SPEECHES = {
  mafia: {
    2: [
      p("M1", "No soy de la mafia. Soy una persona tranquila y no tengo secretos.", "Я не мафия. Я спокойный человек, секретов у меня нет.", ["mafia — мафия", "persona — человек", "tranquila — спокойная · tranquilo"], "ser · tener"),
      p("M2", "Soy {ciudadano|ciudadana}. No tengo poder especial, solo mi voz.", "Я мирный. Особой силы нет, только мой голос.", ["ciudadano/ciudadana — горожанин, мирный", "poder — сила, власть", "especial — особый", "solo — только", "voz — голос"], "ser · tener"),
      p("M3", "No soy de la mafia, porque no me gusta la violencia. Me gusta hablar.", "Я не мафия: не люблю насилие. Люблю разговаривать.", ["violencia — насилие"], "gustar"),
      p("M4", "Estoy aquí para buscar a la mafia, como todos.", "Я здесь, чтобы искать мафию, как и все.", ["para — чтобы", "buscar — искать", "como — как"], "estar (aquí)"),
      p("M5", "No soy de la mafia. Puedes preguntarme lo que quieras.", "Я не мафия. Можешь спрашивать меня о чём хочешь.", ["puedes — ты можешь · poder", "preguntar — спрашивать", "lo que quieras — что хочешь (subjuntivo)"], "poder + инф."),
      p("M6", "Me gusta ayudar a la gente. No soy de la mafia.", "Люблю помогать людям. Я не мафия.", [], "gustar"),
      p("M7", "No soy de la mafia. Quiero saber la verdad.", "Я не мафия. Хочу знать правду.", [], "querer + инф."),
    ],
    3: [
      p("M1", "… me acusa, pero yo sé que no soy de la mafia. Entonces, ¿quién es?", "… меня обвиняет, но я-то знаю, что я не мафия. Тогда кто?", ["entonces — тогда"], "saber · ser"),
      p("M2", "Estoy de acuerdo con … . Creo que tiene razón.", "Я согласен с … Думаю, он(а) прав(а).", ["estar de acuerdo — быть согласным", "tener razón — быть правым"], "estar · tener"),
      p("M3", "Si nos acusamos todos, no vamos a ganar. Tenemos que pensar.", "Если все будем обвинять друг друга, не выиграем. Надо думать.", ["ganar — выигрывать", "pensar — думать"], "ir a · tener que"),
      p("M4", "Tengo una pista: … no dice la verdad.", "У меня есть зацепка: … говорит неправду.", [], "tener · decir"),
      p("M5", "Tenemos que pensar: ¿a quién quiere disparar la mafia?", "Надо подумать: в кого хочет выстрелить мафия?", [], "tener que · querer"),
    ],
  },
  doctor: {
    2: [
      p("D1", "Me gusta ayudar a la gente. No soy de la mafia.", "Люблю помогать людям. Я не мафия.", ["gente — люди"], "gustar"),
      p("D2", "No soy de la mafia, porque quiero ayudar, no disparar.", "Я не мафия: хочу помогать, а не стрелять.", ["ayudar — помогать", "disparar — стрелять"], "querer + инф."),
      p("D3", "No puedo decir mi rol, pero estoy con la ciudad.", "Не могу назвать свою роль, но я на стороне города.", ["decir — сказать", "rol — роль", "estar con — быть на стороне"], "poder + инф. · estar"),
      p("D4", "Tengo una misión importante: tengo que cuidar a alguien.", "У меня важная миссия: я должен беречь кого-то.", ["misión — миссия", "importante — важный", "cuidar — беречь, заботиться", "alguien — кто-то"], "tener · tener que + инф."),
      p("D5", "Creo que puedo ser útil. No soy de la mafia.", "Думаю, я могу быть полезен. Я не мафия.", ["creo que — думаю, что · creer", "útil — полезный"], "creo que · poder + ser"),
    ],
    3: [
      p("D1", "Tenemos que pensar: ¿a quién quiere disparar la mafia?", "Надо подумать: в кого хочет выстрелить мафия?", ["a quién — кого, в кого"], "tener que · querer"),
      p("D2", "Escucho a todos. Todavía no sé quién es la mafia.", "Я слушаю всех. Пока не знаю, кто мафия.", ["escuchar — слушать", "todavía — пока, ещё"], "presente (yo) · saber"),
      p("D3", "No quiero acusar a nadie sin razón.", "Не хочу обвинять никого без причины.", ["nadie — никто"], "querer + инф."),
    ],
  },
  detective: {
    2: [
      p("T1", "No soy de la mafia. Quiero saber la verdad.", "Я не мафия. Хочу знать правду.", ["saber — знать", "verdad — правда"], "querer + инф."),
      p("T2", "No soy de la mafia, porque me gusta hacer preguntas.", "Я не мафия: я люблю задавать вопросы.", ["hacer — делать", "preguntas — вопросы · pregunta"], "gustar"),
      p("T3", "No digo mi rol, pero miro a todos con atención.", "Роль не назову, но внимательно смотрю на всех.", ["digo — говорю · decir", "miro — смотрю · mirar", "atención — внимание"], "presente (yo)"),
      p("T4", "Tengo que encontrar a la mafia. Por eso hago muchas preguntas.", "Мне нужно найти мафию. Поэтому я задаю много вопросов.", ["por eso — поэтому", "hago — делаю · hacer", "muchas — много · mucho"], "tener que + инф."),
      p("T5", "Estoy {tranquilo|tranquila}: sé quién soy, y no soy de la mafia.", "Я спокоен: знаю, кто я, и я не мафия.", ["sé — знаю · saber", "quién — кто"], "estar vs ser"),
    ],
    3: [
      p("T1", "Tengo una pista: … no dice la verdad.", "У меня есть зацепка: … говорит неправду.", ["pista — зацепка, улика", "verdad — правда"], "tener · decir"),
      p("T2", "Creo que sé quién es la mafia. Pero necesito una prueba más.", "Кажется, я знаю, кто мафия. Но мне нужно ещё одно доказательство.", ["necesitar — нуждаться", "prueba — доказательство"], "creo que · saber"),
      p("T3", "Votad conmigo por … . Tengo mis razones.", "Голосуйте со мной за … У меня есть причины.", ["razón — причина"], "imperativo (vosotros)"),
    ],
  },
  civil: {
    2: [
      p("C1", "Soy {ciudadano|ciudadana}. No tengo poder especial, solo mi voz.", "Я мирный. Особой силы нет, только мой голос.", [], "ser · tener"),
      p("C2", "No soy de la mafia, porque soy una persona honesta.", "Я не мафия, потому что я честный человек.", ["honesta — честная · honesto"], "ser"),
      p("C3", "No tengo nada que esconder. ¡Pregúntame!", "Мне нечего скрывать. Спроси меня!", ["nada — ничего", "esconder — прятать, скрывать", "pregúntame — спроси меня · preguntar"], "tener que (nada que)"),
      p("C4", "Quiero encontrar a la mafia con vosotros.", "Хочу найти мафию вместе с вами.", ["vosotros — вы"], "querer + инф."),
      p("C5", "Estoy {nervioso|nerviosa}, pero no soy de la mafia. ¡De verdad!", "Я нервничаю, но я не мафия. Правда!", ["nervioso/nerviosa — нервный", "de verdad — правда, честно"], "estar vs ser"),
    ],
    3: [
      p("C1", "No tengo poder especial, pero tengo mi voto.", "Особой силы у меня нет, но есть мой голос.", ["voto — голос (на выборах)"], "tener"),
      p("C2", "Creo que … es de la mafia. ¿Qué pensáis vosotros?", "Думаю, … — мафия. А вы что думаете?", ["pensar — думать"], "creo que · presente (vosotros)"),
      p("C3", "Mi voto es para … . Lo siento, pero no te creo.", "Мой голос за … Прости, но я тебе не верю.", ["lo siento — прости(те)", "creer — верить"], "ser · creer"),
    ],
  },
};

// ---------- Раунд 5 · фантом ----------
// 5.1 · Строка выбывшего по его роли (место на пульте — отдельная доработка).
export const ELIMINATION = {
  civil: p("X1", "Me han eliminado. Yo era {ciudadano|ciudadana}.", "Меня выбили. Я был(а) мирным.", ["eliminar — выбить, убрать", "era — был(а) · ser"], "Pretérito Perfecto Compuesto · Imperfecto (era)"),
  doctor: p("X2", "Me han eliminado. Yo era {el doctor|la doctora}. Ya no hay protección.", "Меня выбили. Я был(а) доктором. Защиты больше нет.", ["protección — защита", "ya no — больше не"], "Pretérito Perfecto Compuesto · Imperfecto (era) · hay"),
  detective: p("X3", "Me han eliminado. Yo era {el|la} detective. Ahora solo vuestro voto busca a la mafia.", "Меня выбили. Я был(а) детективом. Теперь мафию ищет только ваш голос.", ["ahora — теперь", "vuestro — ваш"], "Pretérito Perfecto Compuesto · Imperfecto (era)"),
};

// 5.2 · Фразы фантома: говорит как все (может обвинять), но кнопок голоса и тайного хода нет.
export const GHOST_PHRASES = [
  p("G1", "Ahora soy un fantasma, pero todavía puedo hablar.", "Теперь я фантом, но ещё могу говорить.", ["fantasma — фантом, призрак"], "ser · poder"),
  p("G2", "La mafia me ha disparado. ¡Encontradla, por favor!", "Мафия в меня выстрелила. Найдите её!", ["encontradla — найдите её · encontrar"], "Pretérito Perfecto Compuesto · imperativo (vosotros)"),
  p("G3", "Desde fuera veo mejor. Creo que … es de la mafia.", "Со стороны мне виднее. Думаю, … — мафия.", ["mejor — лучше"], "creo que"),
  p("G4", "Ahora lo veo claro: … no dice la verdad.", "Теперь мне ясно: … говорит неправду.", [], "ver · decir"),
  p("G5", "Creo que … no es de la mafia. Confiad en … .", "Думаю, … не мафия. Доверяйте …", ["confiad — доверяйте · confiar"], "creo que · imperativo (vosotros)"),
  p("G6", "No votéis por … . Votad por … .", "Не голосуйте против … Голосуйте против …", ["no votéis — не голосуйте (subjuntivo)"], "imperativo ±"),
  p("G7", "Tengo una pregunta para … : ¿por qué votas siempre contra … ?", "У меня вопрос к …: почему ты всегда голосуешь против …?", [], "tener · presente (tú)"),
  p("G8", "Escuchad a … . Tiene razón.", "Послушайте … Он(а) прав(а).", ["escuchad — послушайте · escuchar"], "imperativo (vosotros) · tener razón"),
];
// Пойманная мафия (две мафии на 7, Оксана 02.12.2026): говорит открыто, как мафия — злится на всех,
// призывает голосовать за кого-то; город нервничает, вторая мафия может прислушаться или нет.
// ЧЕРНОВИК — на проверку Оксане до выкладки.
export const OPEN_MAFIA_PHRASES = [
  p("OM1", "Sí, soy de la mafia. Pero el juego no ha terminado.", "Да, я мафия. Но игра не закончилась.", ["terminar — закончиться"], "ser · Pretérito Perfecto Compuesto"),
  p("OM2", "No me gusta nadie en esta mesa. Ninguno de vosotros es inocente.", "Мне никто за этим столом не нравится. Никто из вас не невиновен.", ["nadie — никто", "ninguno — ни один"], "gustar · ser"),
  p("OM3", "La otra mafia está todavía entre vosotros, y no la vais a encontrar.", "Вторая мафия ещё среди вас, и вы её не найдёте.", ["todavía — ещё", "encontrar — найти"], "estar · ir a"),
  p("OM4", "Votad por … : esa persona sabe demasiado.", "Голосуйте против …: этот человек слишком много знает.", ["demasiado — слишком"], "imperativo (vosotros) · saber"),
  p("OM5", "¿Creéis a … ? Yo no. Pensadlo bien.", "Вы верите …? Я — нет. Хорошенько подумайте.", ["creer — верить", "pensadlo — подумайте об этом"], "creer · imperativo (vosotros)"),
  p("OM6", "… dice la verdad. ¿O no? Ahora soy de la mafia sin máscara.", "… говорит правду. Или нет? Теперь я мафия без маски.", ["la máscara — маска"], "decir · ser"),
];

// 5.3 · Вскрытие роли — только в конце игры, только итогом (место на пульте — отдельная доработка).
// Кому показывать: доктор A1+A4, детектив A2+A5, ciudadano A3, мафия A1–A3, все A6.
export const REVEAL = [
  p("A1", "Quiero abrir mi rol: soy {el doctor|la doctora}. He dado … protecciones. No digo a quién.", "Хочу открыть свою роль: я доктор. Я дал(а) … защит. Кому — не скажу.", ["abrir — открыть", "he dado — я дал · dar"], "querer + инф. · Pretérito Perfecto Compuesto"),
  p("A2", "Quiero abrir mi rol: soy {el|la} detective. He disparado … veces. No digo a quién.", "Хочу открыть свою роль: я детектив. Я стрелял(а) … раз. В кого — не скажу.", ["he disparado — я выстрелил(а) · disparar", "vez — раз"], "querer + инф. · Pretérito Perfecto Compuesto"),
  p("A3", "Quiero abrir mi rol: soy {ciudadano|ciudadana}. Solo tengo mi voto.", "Хочу открыть свою роль: я мирный. У меня только мой голос.", [], "querer + инф. · ser"),
  p("A4", "¡No es verdad! {El doctor|La doctora} soy yo.", "Это неправда! Доктор — это я.", [], "ser"),
  p("A5", "¡No es verdad! {El|La} detective soy yo.", "Это неправда! Детектив — это я.", [], "ser"),
  p("A6", "Uno de los dos miente. Y yo sé quién.", "Один из двоих врёт. И я знаю кто.", ["mentir — врать"], "presente"),
  p("A7", "Doctor, protégeme esta noche, por favor: la mafia me va a disparar.", "Доктор, защити меня сегодня, пожалуйста: мафия будет в меня стрелять.", ["proteger — защищать", "disparar — стрелять"], "imperativo · ir a"),
  p("A8", "¡Sé quién es la mafia! Es …: lo dicen las cartas.", "Я знаю, кто мафия! Это …: так говорят карты.", ["saber — знать"], "saber · ser"),
  p("A9", "Creo que … tiene la carta del doctor.", "Думаю, у … карта доктора.", [], "creo que · tener"),
  p("A10", "Creo que … tiene la carta del detective.", "Думаю, у … карта детектива.", [], "creo que · tener"),
  // Оксана 04.12: от кого метка, не видно — мафия может выдать себя за любую роль; честные роли говорят то же правдой
  p("A11", "Soy {el doctor|la doctora}. Por favor, no me disparéis.", "Я доктор. Пожалуйста, не стреляйте в меня.", ["disparéis — (не) стреляйте · disparar"], "ser · imperativo negativo (vosotros)"),
  p("A12", "Detective, cálmate: no soy de la mafia.", "Детектив, успокойся: я не мафия.", ["cálmate — успокойся · calmarse"], "imperativo · ser"),
  p("A13", "Detective, deja de dispararme.", "Детектив, перестань в меня стрелять.", ["deja de — перестань · dejar de", "dispararme — стрелять в меня · disparar"], "imperativo · dejar de + инф."),
  p("A14", "Doctor, cúrame, por favor: soy {el|la} detective.", "Доктор, вылечи меня, пожалуйста: я детектив.", ["cúrame — вылечи меня · curar"], "imperativo · ser"),
  p("A15", "Soy {ciudadano|ciudadana}. No soy de la mafia.", "Я мирный житель. Я не мафия.", [], "ser"),
];
export const REVEAL_BY_ROLE = {
  doctor: ["A1", "A4", "A6", "A7", "A8", "A10", "A11", "A12", "A13"],
  detective: ["A2", "A5", "A6", "A7", "A8", "A9", "A14"],
  civil: ["A3", "A6", "A7", "A8", "A9", "A10", "A12", "A13", "A15"],
  // мафия — любая роль (Оксана 04.12: полный карт-бланш)
  mafia: ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "A12", "A13", "A14", "A15"],
};

// ---------- Раунд 4 · вопросы по темам ----------
// Говорящий выбирает тему → готовую фразу. У отвечающего открываются опоры «Sí…» и «No…».
// В вопросах нет слов с родом спрашиваемого; {муж.|жен.} в опорах — род отвечающего.
// «Votar por …» в игре = голосовать против … (отдать голос как за мафию).
const q = (id, es, ru, si, no, words = []) => ({ id, es, ru, si, no, words });

export const QUESTION_TOPICS = [
  { id: "rol", title: "Роль", questions: [
    q("rol1", "¿Eres de la mafia?", "Ты мафия?",
      ["Sí, y tú eres el próximo. ¡Es broma!"],
      ["No, no soy de la mafia, porque no tengo nada que esconder.", "No. Si soy de la mafia, ¿por qué hablo tanto?"],
      ["próximo — следующий", "broma — шутка", "tanto — столько"]),
    q("rol2", "¿Tienes un rol especial?", "У тебя особая роль?",
      ["Sí, pero no puedo decir cuál.", "Sí, y es un secreto."],
      ["No, soy {ciudadano|ciudadana}.", "No, solo tengo mi voto."],
      ["cuál — какая"]),
    q("rol3", "¿Puedes decir tu rol?", "Можешь назвать свою роль?",
      ["Sí: soy {ciudadano|ciudadana}."],
      ["No, todavía no. Es pronto.", "No, porque la mafia escucha."],
      ["pronto — рано"]),
    q("rol4", "¿Tienes miedo de la mafia?", "Ты боишься мафии?",
      ["Sí, un poco. Por eso no digo mi rol."],
      ["No, no tengo miedo, porque no tengo nada que esconder."],
      ["miedo — страх", "un poco — немного"]),
    q("rol5", "¿Sabes quién es la mafia?", "Ты знаешь, кто мафия?",
      ["Sí, creo que es … .", "Sí, pero no lo digo todavía."],
      ["No, todavía no lo sé."]),
  ] },
  { id: "marcas", title: "Метки", questions: [
    q("mar1", "¿Tienes alguna marca?", "У тебя есть метки?",
      ["Sí, tengo una sospecha, pero no soy de la mafia.", "Sí, tengo una herida."],
      ["No, no tengo ninguna marca."],
      ["alguna — какая-нибудь · alguno"]),
    q("mar2", "¿Te han disparado?", "В тебя стреляли?",
      ["Sí, me han disparado. Tengo una herida.", "Sí, pero el doctor me ha salvado."],
      ["No, nadie me ha disparado."]),
    q("mar3", "¿Te ha salvado el doctor?", "Тебя спас доктор?",
      ["Sí, el doctor me ha salvado. ¡Gracias, doctor!"],
      ["No, no necesito ayuda.", "No, no lo sé."],
      ["gracias — спасибо"]),
    q("mar4", "¿Estás en peligro?", "Ты в опасности?",
      ["Sí, con una marca más salgo del juego."],
      ["No, estoy {tranquilo|tranquila}."],
      ["peligro — опасность"]),
    q("mar5", "¿Crees que el detective te sospecha?", "Думаешь, детектив тебя подозревает?",
      ["Sí, creo que sí. Pero se equivoca."],
      ["No, creo que no."],
      ["sospechar — подозревать", "equivocarse — ошибаться"]),
    q("mar6", "¿Me has disparado tú?", "Это ты в меня стрелял(а)?",
      ["Sí, he sido yo. Lo siento."],
      ["No, no he sido yo. No soy de la mafia.", "No, yo no he sido. ¿Por qué me lo preguntas?"],
      ["disparar — стрелять", "he sido yo — это был(а) я · ser"]),
  ] },
  { id: "voto", title: "Голос", questions: [
    q("vot1", "¿Vas a votar por mí?", "Будешь голосовать против меня?",
      ["Sí, porque no respondes a las preguntas."],
      ["No, creo que no eres de la mafia."]),
    q("vot2", "¿Has votado por mí?", "Ты голосовал(а) против меня?",
      ["Sí, lo siento. Tengo mis razones."],
      ["No, he votado por otra persona."]),
    q("vot6", "¿Has votado contra mí?", "Ты голосовал(а) против меня?",
      ["Sí, he votado contra ti. Tengo mis razones."],
      ["No, no he votado contra ti."],
      ["contra — против"]),
    q("vot4", "¿Ya sabes por quién votar?", "Уже знаешь, за кого голосовать?",
      ["Sí, voy a votar por … ."],
      ["No, todavía no lo sé."],
      ["ya — уже"]),
    q("vot5", "¿Vas a cambiar tu voto?", "Поменяешь свой голос?",
      ["Sí, ahora pienso diferente."],
      ["No, mi voto es el mismo."],
      ["diferente — по-другому", "mismo — тот же"]),
  ] },
  { id: "opinion", title: "Мнение", questions: [
    q("opi1", "¿Crees que … es de la mafia?", "Думаешь, … — мафия?",
      ["Sí, porque habla demasiado.", "Sí, porque me acusa sin razón."],
      ["No, porque responde rápido.", "No, porque dice lo mismo desde el principio."]),
    q("opi2", "¿Confías en … ?", "Ты доверяешь …?",
      ["Sí, porque me defiende."],
      ["No, porque cambia de opinión todo el tiempo."],
      ["confiar en — доверять"]),
    q("opi3", "¿Estás de acuerdo conmigo?", "Ты со мной согласен?",
      ["Sí, tienes razón."],
      ["No, creo que te equivocas."]),
    q("opi4", "¿Hay alguien sospechoso aquí?", "Здесь есть кто-то подозрительный?",
      ["Sí: … . Habla muy poco."],
      ["No, todavía no veo nada raro."],
      ["ver — видеть"]),
    q("opi5", "¿Me acusas a mí?", "Ты обвиняешь меня?",
      ["Sí, porque me parece raro lo que dices."],
      ["No, solo hago preguntas."]),
  ] },
  { id: "estado", title: "Состояние", questions: [
    q("est1", "¿Estás bien?", "У тебя всё хорошо?",
      ["Sí, estoy bien. Estoy {tranquilo|tranquila}."],
      ["No, estoy un poco {nervioso|nerviosa}."],
      ["bien — хорошо"]),
    q("est2", "¿Te gusta este juego?", "Тебе нравится эта игра?",
      ["Sí, me gusta mucho. Es muy interesante."],
      ["No mucho. Es difícil para mí."],
      ["interesante — интересный", "difícil — трудный"]),
    q("est3", "¿Tienes un secreto?", "У тебя есть секрет?",
      ["Sí, pero no te lo digo."],
      ["No, no tengo secretos."]),
    q("est4", "¿Te molesta mi pregunta?", "Тебя раздражает мой вопрос?",
      ["Sí, un poco. Ya he respondido."],
      ["No, me gusta responder."],
      ["molestar — раздражать, мешать"]),
    q("est5", "¿Prefieres escuchar?", "Ты больше любишь слушать?",
      ["Sí, prefiero escuchar y pensar."],
      ["No, me gusta hablar."],
      ["preferir — предпочитать"]),
  ] },
  { id: "fantasma", title: "Фантому", questions: [
    q("fan1", "¿Sabes quién te ha disparado?", "Знаешь, кто в тебя стрелял?",
      ["Sí, creo que es … ."],
      ["No, no lo sé."]),
    q("fan2", "¿Tienes una idea de quién es la mafia?", "Есть идея, кто мафия?",
      ["Sí, creo que es … , porque …"],
      ["No, pero escucho a todos."],
      ["idea — идея"]),
    q("fan3", "¿Te ha salvado el doctor alguna vez?", "Доктор тебя когда-нибудь спасал?",
      ["Sí, una vez."],
      ["No, nunca."],
      ["alguna vez — когда-нибудь", "nunca — никогда"]),
    q("fan4", "¿Ves algo raro desde fuera?", "Со стороны видно что-то странное?",
      ["Sí: … defiende a … todo el tiempo."],
      ["No, todavía no."],
      ["desde fuera — со стороны"]),
    q("fan5", "¿Nos puedes ayudar?", "Можешь нам помочь?",
      ["Sí, con mis palabras."],
      ["No mucho: ahora solo puedo hablar."],
      ["palabra — слово"]),
  ] },
];

// ---------- Раунд 6 · подсказки к ролям (экран «Ранжир») ----------
export const ROLE_HINTS = {
  mafia: "Ты — мафия. Каждое действие тайно стреляешь в одного игрока. Говори как все: защищай себя, поддерживай, обвиняй. Можешь выдать себя за любую роль.",
  doctor: "Ты — доктор. Каждое действие тайно защищаешь одного, по кругу: каждого по разу, порядок выбираешь сам; себя — когда захочешь, кроме первого действия, но не два действия подряд; без просьбы никого два действия подряд; кто попросил защиты — вне очереди и даже второй раз подряд, раз за круг. Не открывай роль рано — мафия слушает.",
  detective: "Ты — детектив. Каждое действие тайно стреляешь в одного игрока — твой выстрел равен выстрелу мафии. Три выстрела — игрок выбывает; если это мафия — город победил. Не открывай роль рано — ты следующая мишень.",
  civil: "Ты — мирный житель Города. Твоя сила — слово и голос. В тайном ходе отмечаешь, кого считаешь мафией: на счёт это не влияет, догадки откроются в конце.",
};
export const GHOST_HINT = "Тебя выбили, но ты в игре: говори, спрашивай, обвиняй, помогай городу словом. Голоса и тайного хода у тебя больше нет.";
export const MARKS_HINT = "От кого выстрел — мафии или детектива, — не знает никто, даже ты. Три выстрела — выбыл; три подозрения города — один выстрел. Рассказывать о своих метках или нет — и правду или нет — решаешь сам.";

// ---------- Слова Мафии для «Mi diccionario» (решение Оксаны 30.11) ----------
// Русский перевод на пульте остаётся, а слова уходят в общий словарь, чтобы их тренировать в играх словаря.
// Строка слова: «форма — перевод · начальная форма» → { k, ru, lemma, ctx, src: "mafia" }.
function collectMafiaWords() {
  const out = [], seen = {};
  const neutral = (t) => String(t).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, "$1/$2");
  const add = (ph) => {
    if (!ph || !Array.isArray(ph.words)) return;
    ph.words.forEach((line) => {
      const m = String(line).match(/^(.+?)\s+—\s+(.+?)(?:\s+·\s+(.+))?$/);
      if (!m) return;
      const k = m[1].trim();
      if (seen[k]) return; seen[k] = 1;
      out.push({ k, ru: m[2].trim(), lemma: (m[3] || "").trim(), ctx: neutral(ph.es || ""), src: "mafia" });
    });
  };
  [VISITKA, MOVES, REASONS_SUPPORT, REASONS_ACCUSE, ABOUT_MARKS, GHOST_PHRASES, OPEN_MAFIA_PHRASES, REVEAL].forEach((arr) => arr.forEach(add));
  Object.values(SPEECHES).forEach((byCircle) => Object.values(byCircle).forEach((arr) => (arr || []).forEach(add)));
  Object.values(ELIMINATION).forEach(add);
  QUESTION_TOPICS.forEach((t) => (t.questions || []).forEach(add));
  return out;
}
export const MAFIA_WORDS = collectMafiaWords();

// ---------- С какого круга можно задать вопрос (Оксана, 29.11) ----------
// Про метки, выстрелы и спасение — только после первого действия (с круга 3).
// «Будешь голосовать / уже знаешь, за кого» — когда впереди голосование (с круга 3: следующее действие — второе).
// «Голосовал(а) против меня? / Поменяешь голос?» — только после первого голосования (оно во втором действии → с круга 4).
// Действует и у ботов, и в списке вопросов игрока — в тренировке и в живом пульте.
// Вопрос «¿Quieres votar conmigo?» убран: договариваться о голосе нельзя (Оксана, 29.11).
export const QUESTION_FROM = { mar1: 3, mar2: 3, mar3: 3, mar4: 3, mar5: 3, vot1: 3, vot4: 3, vot2: 4, vot5: 4, mar6: 3, vot6: 4 };
export const questionOpen = (qid, circle) => (circle || 0) >= (QUESTION_FROM[qid] || 2);
export const topicsForCircle = (topics, circle) => topics
  .map((t) => ({ ...t, questions: (t.questions || []).filter((q) => questionOpen(q.id, circle)) }))
  .filter((t) => t.questions.length);
