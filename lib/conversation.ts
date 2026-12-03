/**
 * Conversation helpers: icebreakers drawn from the compatibility overlap and
 * the demo-mode reply simulator that makes chats feel alive without a backend.
 */
import { computeCompatibility, type Compatibility } from "./compatibility";
import type { Film, Locale, Message, Profile } from "./types";
import { filmKey, hash, lt, normalize, starString } from "./utils";

type L<T> = Record<Locale, T>;

const ICEBREAKERS: L<{
  sharedFavorite: (f: string) => string;
  sharedDirector: (d: string) => string;
  directorCross: (d: string) => string;
  hotTake: (take: string) => string;
  pick: (f: string) => string;
  lastWatched: (f: string, stars: string) => string;
  fallback: string[];
}> = {
  en: {
    sharedFavorite: (f) => `${f} is in both our Four. Which scene lives in your head rent-free?`,
    sharedDirector: (d) => `Okay, ${d} ranking. Top three, go.`,
    directorCross: (d) => `Your love for ${d} explains a lot. Where should a newcomer start?`,
    hotTake: (take) => `About your hot take — “${take}” — I have notes.`,
    pick: (f) => `${f} as a Double Feature pick is bold. Cinema or couch?`,
    lastWatched: (f, stars) => `${stars} for ${f}? Defend that rating.`,
    fallback: [
      "If your life were a film, who's directing it?",
      "What's a film you'd never let anyone talk you out of loving?",
      "Aisle seat or dead centre?",
    ],
  },
  tr: {
    sharedFavorite: (f) => `${f} ikimizin de Dört Favorisinde. Hangi sahnesi kafanda kirasız oturuyor?`,
    sharedDirector: (d) => `Tamam, ${d} sıralaması. İlk üç, hadi.`,
    directorCross: (d) => `${d} sevgin çok şey açıklıyor. Yeni başlayan biri nereden başlamalı?`,
    hotTake: (take) => `Tartışmalı fikrin hakkında — “${take}” — notlarım var.`,
    pick: (f) => `Birlikte izlemek için ${f} cesur bir seçim. Sinema mı, kanepe mi?`,
    lastWatched: (f, stars) => `${f} için ${stars} mı? Bu puanı savun.`,
    fallback: [
      "Hayatın bir film olsaydı, yönetmeni kim olurdu?",
      "Kimsenin seni vazgeçiremeyeceği o film hangisi?",
      "Koridor tarafı mı, tam orta mı?",
    ],
  },
};

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

export function buildIcebreakers(me: Profile, them: Profile, locale: Locale, compat?: Compatibility): string[] {
  const c = compat ?? computeCompatibility(me, them);
  const T = ICEBREAKERS[locale];
  const out: string[] = [];
  const fav = c.shared.favorites[0] ?? c.shared.films[0];
  if (fav) out.push(T.sharedFavorite(fav.title));
  const dir = c.shared.directors[0];
  if (dir) out.push(T.sharedDirector(dir));
  const cross = c.highlights.find((h) => h.kind === "directorCross");
  if (!dir && cross && cross.kind === "directorCross") out.push(T.directorCross(cross.director));
  const take = lt(them.hotTake, locale);
  if (take) out.push(T.hotTake(truncate(take, 72)));
  if (them.doubleFeature) out.push(T.pick(them.doubleFeature.film.title));
  if (out.length < 4 && them.lastWatched) out.push(T.lastWatched(them.lastWatched.film.title, starString(them.lastWatched.rating)));
  for (const f of T.fallback) if (out.length < 4) out.push(f);
  return out.slice(0, 4);
}

// ---------------------------------------------------------------------------
// Demo reply simulator

const REPLIES: L<{
  greeting: string[];
  filmInFour: (f: string) => string;
  filmByDirector: (d: string) => string;
  filmRated: (f: string, stars: string) => string;
  filmUnknown: (f: string, year: number, d: string) => string;
  mentionsFavorite: (f: string) => string;
  mentionsDirector: (d: string) => string;
  question: string[];
  generic: string[];
  proposeDate: (f: string) => string;
  sendBack: string;
}> = {
  en: {
    greeting: ["Hey! Really glad we matched.", "Hi hi! Your Four Favorites had me at hello.", "Hello! Finally, someone with taste."],
    filmInFour: (f) => `Wait. ${f} is in my Four! You absolutely get it.`,
    filmByDirector: (d) => `A ${d} film? You know the way to my heart.`,
    filmRated: (f, stars) => `I gave ${f} ${stars}. Curious where you'd land.`,
    filmUnknown: (f, year, d) => `I haven't seen ${f} yet (${d ? `${d}, ` : ""}${year}). Adding it to my watchlist. Sell it to me in one sentence?`,
    mentionsFavorite: (f) => `You said ${f} and my heart did a little dolly zoom.`,
    mentionsDirector: (d) => `Anyone who brings up ${d} unprompted is someone I want to keep talking to.`,
    question: ["Hmm, good question. Let me think about it over a coffee… or a screening?", "Honestly? Depends on the night. Ask me again after the credits.", "Ooh. I'll give you a real answer, but you have to answer it too."],
    generic: ["Ha, fair enough.", "Okay, I like the way you think.", "That's the most cinephile thing I've read all week.", "Noted. Strongly noted."],
    proposeDate: (f) => `Okay, real question: ${f} this weekend? I'll get the tickets.`,
    sendBack: "Trade you one:",
  },
  tr: {
    greeting: ["Selam! Eşleştiğimize çok sevindim.", "Merhaba! Dört Favorin daha ilk bakışta beni kazandı.", "Selam! Sonunda zevk sahibi biri."],
    filmInFour: (f) => `Dur. ${f} benim Dört Favorimde! Kesinlikle anlıyorsun.`,
    filmByDirector: (d) => `Bir ${d} filmi mi? Kalbime giden yolu biliyorsun.`,
    filmRated: (f, stars) => `${f} filmine ${stars} vermiştim. Senin puanını merak ediyorum.`,
    filmUnknown: (f, year, d) => `${f} filmini henüz izlemedim (${d ? `${d}, ` : ""}${year}). İzleme listeme ekliyorum. Bana tek cümleyle satar mısın?`,
    mentionsFavorite: (f) => `${f} dedin ve kalbim küçük bir dolly zoom yaptı.`,
    mentionsDirector: (d) => `Durduk yere ${d} açan biriyle konuşmaya devam etmek isterim.`,
    question: ["Hmm, güzel soru. Bir kahve eşliğinde düşüneyim… ya da bir gösterim?", "Dürüst olmak gerekirse gecesine bağlı. Jenerikten sonra tekrar sor.", "Ooo. Gerçek bir cevap vereceğim ama sen de cevaplayacaksın."],
    generic: ["Haha, haklısın.", "Tamam, düşünme şeklini sevdim.", "Bu hafta okuduğum en sinefil cümle bu.", "Not aldım. Altını çizerek."],
    proposeDate: (f) => `Peki, ciddi soru: bu hafta sonu ${f}? Biletler benden.`,
    sendBack: "Benden de bir tane:",
  },
};

export interface ReplyDraft {
  kind: "text" | "film";
  text?: string;
  film?: Film;
}

const pick = <T,>(arr: T[], seed: string): T => arr[hash(seed) % arr.length]!;

/**
 * Generate a believable reply from a seed profile.
 * Deterministic for a given conversation state, so it's testable.
 */
export function simulateReply(them: Profile, history: Message[], locale: Locale): ReplyDraft[] {
  const R = REPLIES[locale];
  const last = [...history].reverse().find((m) => m.from === "me");
  if (!last) return [{ kind: "text", text: pick(R.greeting, them.id) }];
  const seed = `${them.id}:${history.length}:${last.id}`;
  const theirReplies = history.filter((m) => m.from === "them").length;
  const persona = them.persona?.lines[locale] ?? [];
  const out: ReplyDraft[] = [];

  if (last.kind === "film" && last.film) {
    const f = last.film;
    const inFour = them.favorites.some((x) => filmKey(x) === filmKey(f));
    const rated = them.lastWatched && filmKey(them.lastWatched.film) === filmKey(f) ? them.lastWatched : undefined;
    const loveDirector = Boolean(f.director) && them.directors.some((d) => normalize(d) === normalize(f.director));
    if (inFour) out.push({ kind: "text", text: R.filmInFour(f.title) });
    else if (rated) out.push({ kind: "text", text: R.filmRated(f.title, starString(rated.rating)) });
    else if (loveDirector) out.push({ kind: "text", text: R.filmByDirector(f.director) });
    else out.push({ kind: "text", text: R.filmUnknown(f.title, f.year, f.director) });
    // Sometimes they trade a film card back.
    if (them.doubleFeature && hash(seed) % 3 === 0 && filmKey(them.doubleFeature.film) !== filmKey(f)) {
      out.push({ kind: "film", film: them.doubleFeature.film, text: R.sendBack });
    }
    return out;
  }

  const text = normalize(last.text ?? "");
  const mentionedFilm = [...them.favorites, ...(them.topFive ?? [])].find((f) => normalize(f.title).length > 3 && text.includes(normalize(f.title)));
  const mentionedDirector = them.directors.find((d) => {
    const surname = normalize(d).split(" ").pop() ?? "";
    return surname.length > 3 && text.includes(surname);
  });
  const isGreeting = /\b(hi|hey|hello|selam|merhaba|slm|hola|yo)\b/.test(text);

  if (mentionedFilm) out.push({ kind: "text", text: R.mentionsFavorite(mentionedFilm.title) });
  else if (mentionedDirector) out.push({ kind: "text", text: R.mentionsDirector(mentionedDirector) });
  else if (isGreeting && theirReplies < 2) out.push({ kind: "text", text: pick(R.greeting, seed) });
  else if ((last.text ?? "").includes("?")) out.push({ kind: "text", text: pick(R.question, seed) });
  else out.push({ kind: "text", text: pick(R.generic, seed) });

  // Weave in personality, and after a few exchanges, propose the Double Feature.
  if (theirReplies >= 3 && theirReplies % 3 === 0 && them.doubleFeature) {
    out.push({ kind: "text", text: R.proposeDate(them.doubleFeature.film.title) });
  } else if (persona.length) {
    out.push({ kind: "text", text: persona[(theirReplies + hash(them.id)) % persona.length]! });
  }
  return out;
}

/** The first message a seed profile sends after matching (demo mode). */
export function openerFor(them: Profile, me: Profile, locale: Locale): string {
  const c = computeCompatibility(them, me);
  const T = ICEBREAKERS[locale];
  const greet = REPLIES[locale].greeting[hash(them.id + me.username) % 3]!;
  const fav = c.shared.favorites[0];
  if (fav) return `${greet} ${T.sharedFavorite(fav.title)}`;
  const d = c.shared.directors[0];
  if (d) return `${greet} ${T.sharedDirector(d)}`;
  const take = lt(me.hotTake, locale);
  if (take) return `${greet} ${T.hotTake(truncate(take, 72))}`;
  return `${greet} ${them.persona?.lines[locale][0] ?? T.fallback[0]}`;
}

export function typingDelay(text: string | undefined): number {
  return Math.min(3600, 900 + (text?.length ?? 20) * 22);
}
