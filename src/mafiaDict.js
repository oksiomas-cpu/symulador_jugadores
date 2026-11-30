// Слова «Мафии» в общем «Мой словарь» (решение Оксаны 30.11): человек сам нажимает на слово
// и сам решает, добавлять ли его — уровни разные, лишние слова не нужны.
// Хранится на устройстве: [{ k, ru, lemma, ctx, src: "mafia" }].
import { MAFIA_WORDS } from "./mafiaTexts.js";
import { MAFIA_GLOSS } from "./mafiaGloss.js";

const KEY = "mafia_dict_words_v1";
export function readMafiaDict() { try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* приватный режим */ } }
export const inMafiaDict = (k) => readMafiaDict().some((w) => w.k === k);
export function addMafiaWord(w, ctx, form) {
  const a = readMafiaDict();
  if (!a.some((x) => x.k === w.k)) { a.unshift({ k: w.k, ru: w.ru, lemma: w.lemma || "", ctx: ctx || w.ctx || "", src: "mafia", addedAt: new Date().toISOString() }); write(a); }
  // В Taller de Lengua (тайная комната как ступень курса глаголов) слово уходит в общий словарь ученика на сервере.
  const C = typeof window !== "undefined" ? window.__TALLER__ : null;
  if (C && !C.preview) {
    try {
      fetch("/api/dict/add", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ w: form || w.k, phrase: ctx || "", trainer: C.trainer || "kurs", item: C.level || "", studentId: C.lesson ? C.studentId : undefined }) });
    } catch (e) { /* без сети */ }
  }
}
export function removeMafiaWord(k) { write(readMafiaDict().filter((w) => w.k !== k)); }

// Поиск слов Мафии в любой испанской строке: формы «nuevo/nueva» ищутся по отдельности.
const FORMS = [];
[...MAFIA_WORDS, ...MAFIA_GLOSS].forEach((w) => w.k.split("/").map((f) => f.trim()).filter((f) => f.length > 0).forEach((f) => FORMS.push([f.toLowerCase(), w])));
FORMS.sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = FORMS.length ? new RegExp(`(?<![\\p{L}])(${FORMS.map((f) => esc(f[0])).join("|")})(?![\\p{L}])`, "giu") : null;
const BY = {}; FORMS.forEach(([f, w]) => { if (!BY[f]) BY[f] = w; }); // первая запись — из списков фраз, потом глоссарий
// → [{ t: "текст" } | { t: "слово", w: запись }]
export function splitWords(text) {
  const s = String(text || ""), out = [];
  if (!RE) return [{ t: s }];
  let last = 0; RE.lastIndex = 0; let m;
  while ((m = RE.exec(s))) {
    if (m.index > last) out.push({ t: s.slice(last, m.index) });
    out.push({ t: m[0], w: BY[m[0].toLowerCase()] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}
