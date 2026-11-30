// Глоссарий «Мафии» (Оксана, 30.11): русские переводы под фразами убраны — каждое слово нажимается,
// кому нужно, тот посмотрит. Здесь слова, которых нет в списках слов у фраз (mafiaTexts.js, поле words).
// Формат: форма → [перевод, начальная форма].
const G = {
  // служебные и частые
  de: ["из, о, от (предлог)", ""], del: ["(de + el) из, от", ""], el: ["(артикль м. р.)", ""], la: ["(артикль ж. р.); её", ""],
  las: ["(артикль ж. р. мн. ч.)", ""], los: ["(артикль м. р. мн. ч.)", ""], lo: ["это; его", ""], un: ["один, какой-то (м. р.)", "uno"],
  una: ["одна, какая-то (ж. р.)", "uno"], uno: ["один", ""], dos: ["два", ""], en: ["в, на", ""], con: ["с", ""], por: ["за, из-за, по", ""],
  al: ["(a + el) к", ""], que: ["что, который", ""], qué: ["что? какой?", ""], si: ["если", ""], sí: ["да", ""], no: ["нет; не", ""],
  muy: ["очень", ""], más: ["больше, ещё", ""], mucho: ["много", ""], mucha: ["много (ж. р.)", "mucho"], poco: ["мало", ""],
  bien: ["хорошо", ""], mejor: ["лучше", ""], hola: ["привет", ""], claro: ["конечно", ""], ahora: ["сейчас", ""], hoy: ["сегодня", ""],
  siempre: ["всегда", ""], todavía: ["ещё, пока ещё", ""], desde: ["с (какого-то момента), из", ""], fuera: ["снаружи, вне", ""],
  todo: ["всё, весь", ""], todos: ["все", "todo"], todas: ["все (ж. р.)", "todo"], algo: ["что-то", ""], este: ["этот", ""],
  otra: ["другая", "otro"], vez: ["раз", ""], favor: ["одолжение (por favor — пожалуйста)", ""], pero: ["но", ""], porque: ["потому что", ""],
  "o": ["или", ""], tiempo: ["время", ""], aquí: ["здесь", ""], raro: ["странный", ""], tranquilo: ["спокойный", ""], sospechoso: ["подозрительный", ""],
  // местоимения
  me: ["меня, мне", ""], te: ["тебя, тебе", ""], se: ["себя, себе", ""], nos: ["нас, нам", ""], mí: ["меня (после предлога)", ""],
  tú: ["ты", ""], tu: ["твой", ""], mi: ["мой", ""], mis: ["мои", "mi"],
  // ser, estar, haber
  soy: ["я есть, я (являюсь)", "ser"], eres: ["ты есть", "ser"], es: ["он/она есть", "ser"], ser: ["быть", ""],
  estoy: ["я нахожусь, я (сейчас)", "estar"], estás: ["ты находишься, ты (сейчас)", "estar"],
  hay: ["есть, имеется", "haber"], he: ["я (сделал) — вспомогательный глагол", "haber"], has: ["ты (сделал)", "haber"],
  ha: ["он/она (сделал)", "haber"], han: ["они (сделали)", "haber"],
  // глаголы
  acusa: ["обвиняет", "acusar"], acusas: ["ты обвиняешь", "acusar"], acusamos: ["мы обвиняем", "acusar"], busca: ["ищет", "buscar"],
  cambia: ["меняет", "cambiar"], cambiar: ["менять", ""], confías: ["ты доверяешь", "confiar"], crees: ["ты думаешь, веришь", "creer"],
  creo: ["я думаю, верю", "creer"], defiende: ["защищает", "defender"], dice: ["говорит", "decir"], dices: ["ты говоришь", "decir"],
  digo: ["я говорю", "decir"], disparado: ["выстрелил (в кого-то)", "disparar"], eliminado: ["выбит, убран", "eliminar"],
  encontrar: ["найти", ""], equivoca: ["ошибается", "equivocarse"], equivocas: ["ты ошибаешься", "equivocarse"], escucha: ["слушает", "escuchar"],
  escucho: ["я слушаю", "escuchar"], gusta: ["нравится", "gustar"], habla: ["говорит", "hablar"], hablo: ["я говорю", "hablar"],
  hablar: ["говорить", ""], miente: ["врёт", "mentir"], molesta: ["раздражает, мешает", "molestar"], necesito: ["мне нужно", "necesitar"],
  parece: ["кажется", "parecer"], pensáis: ["вы думаете", "pensar"], pienso: ["я думаю", "pensar"], prefieres: ["ты предпочитаешь", "preferir"],
  prefiero: ["я предпочитаю", "preferir"], preguntarme: ["спросить меня", "preguntar"], puedo: ["я могу", "poder"], quiere: ["хочет", "querer"],
  quiero: ["я хочу", "querer"], responde: ["отвечает", "responder"], respondes: ["ты отвечаешь", "responder"], respondido: ["ответил", "responder"],
  sabes: ["ты знаешь", "saber"], salgo: ["я выхожу", "salir"], salvado: ["спас", "salvar"], sospechas: ["ты подозреваешь", "sospechar"],
  tenemos: ["у нас есть", "tener"], tiene: ["у него/неё есть", "tener"], tienes: ["у тебя есть", "tener"], tengo: ["у меня есть", "tener"],
  vamos: ["мы идём; давайте", "ir"], vas: ["ты идёшь; ты будешь (vas a…)", "ir"], voy: ["я иду; я буду (voy a…)", "ir"], veo: ["я вижу", "ver"],
  ves: ["ты видишь", "ver"], vota: ["голосует", "votar"], votad: ["голосуйте", "votar"], votado: ["проголосовал", "votar"], votas: ["ты голосуешь", "votar"],
  llamo: ["(me llamo) меня зовут", "llamarse"], vivo: ["я живу", "vivir"], trabajo: ["я работаю; работа", "trabajar"], conozco: ["я знаю (кого-то, что-то)", "conocer"],
  bailar: ["танцевать", ""], cantar: ["петь", ""], comer: ["есть, кушать", ""], leer: ["читать", ""], nadar: ["плавать", ""], jugar: ["играть", ""],
  perder: ["проиграть, терять", ""],
  // существительные
  acuerdo: ["согласие (de acuerdo — согласен)", ""], ayuda: ["помощь", ""], club: ["клуб", ""], detective: ["детектив", ""], doctor: ["доктор", ""],
  doctora: ["доктор (ж. р.)", "doctor"], español: ["испанский язык", ""], marcas: ["метки", "marca"], opinión: ["мнение", ""], palabras: ["слова", "palabra"],
  protecciones: ["защиты", "protección"], razones: ["причины", "razón"], secretos: ["секреты", "secreto"], secreto: ["секрет", ""], mafia: ["мафия", ""],
  fantasma: ["фантом, призрак", ""], verdad: ["правда", ""], amigos: ["друзья", "amigo"], ciudad: ["город", ""], familia: ["семья", ""],
  historia: ["история", ""], libros: ["книги", "libro"], montañas: ["горы", "montaña"], música: ["музыка", ""], oficina: ["офис", ""],
  paella: ["паэлья", ""], playa: ["пляж", ""], cine: ["кино", ""], calles: ["улицы", "calle"], hospital: ["больница", ""], universidad: ["университет", ""],
  ajedrez: ["шахматы", ""], fines: ["(fines de semana) выходные", "fin"], semana: ["неделя", ""], detectives: ["детективы", "detective"],
  // профессии и описания
  camarero: ["официант", ""], camarera: ["официантка", "camarero"], médico: ["врач", ""], médica: ["врач (ж. р.)", "médico"],
  profesor: ["преподаватель", ""], profesora: ["преподавательница", "profesor"], cocinero: ["повар", ""], cocinera: ["повар (ж. р.)", "cocinero"],
  abogado: ["адвокат", ""], abogada: ["адвокат (ж. р.)", "abogado"], estudiante: ["студент(ка)", ""], taxista: ["таксист(ка)", ""],
  nuevo: ["новый, новенький", ""], nueva: ["новая, новенькая", "nuevo"], contento: ["довольный, рад", ""], contenta: ["довольна, рада", "contento"],
  cansado: ["уставший", ""], cansada: ["уставшая", "cansado"], famoso: ["знаменитый", ""], famosa: ["знаменитая", "famoso"], antigua: ["старинная", "antiguo"],
  // города
  sevilla: ["Севилья", ""], madrid: ["Мадрид", ""], valencia: ["Валенсия", ""], bilbao: ["Бильбао", ""], granada: ["Гранада", ""],
  barcelona: ["Барселона", ""], salamanca: ["Саламанка", ""],
};
export const MAFIA_GLOSS = Object.keys(G).map((k) => ({ k, ru: G[k][0], lemma: G[k][1], ctx: "", src: "mafia" }));
