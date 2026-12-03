/**
 * Conversation helpers: icebreakers drawn from the compatibility overlap and
 * the demo-mode reply simulator that makes chats feel alive without a backend.
 */
import { computeCompatibility, type Compatibility } from "./compatibility";
import { nextFridayNight, venuesFor } from "./invite";
import { filmTitle } from "./locale-text";
import type { Film, Locale, Message, Profile, ScreeningInvite } from "./types";
import { filmKey, hash, lt, normalize, starString } from "./utils";

type L<T> = Record<Locale, T>;

const ICEBREAKERS: L<{
  sharedFavorite: (f: string) => string;
  sharedFilm: (f: string) => string;
  sharedWatchlist: (f: string) => string;
  sharedDirector: (d: string) => string;
  directorCross: (d: string) => string;
  hotTake: (take: string) => string;
  pick: (f: string) => string;
  lastWatched: (f: string, stars: string) => string;
  fallback: string[];
}> = {
  en: {
    sharedFavorite: (f) => `${f} is in both our Four. Which scene lives in your head rent-free?`,
    sharedFilm: (f) => `${f} clearly means something to both of us. When did it get you?`,
    sharedWatchlist: (f) => `We both still haven't seen ${f}. Cinema or MUBI?`,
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
    sharedFilm: (f) => `${f} belli ki ikimiz için de önemli. Seni ne zaman yakaladı?`,
    sharedWatchlist: (f) => `İkimiz de ${f} filmini hâlâ izlemedik. Sinema mı, MUBI mi?`,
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

/**
 * Three openers drawn from what you actually share, most specific first:
 * a film in both your Fours, a film on both watchlists, a shared auteur (or
 * one of theirs you already love), then a playful fight about their hot take,
 * their Double Feature pick and their last rating.
 */
export function buildIcebreakers(me: Profile, them: Profile, locale: Locale, compat?: Compatibility, count = 3): string[] {
  const c = compat ?? computeCompatibility(me, them);
  const T = ICEBREAKERS[locale];
  const out: string[] = [];
  const fav = c.shared.favorites[0];
  const shared = c.shared.films[0];
  if (fav) out.push(T.sharedFavorite(filmTitle(fav, locale)));
  else if (shared) out.push(T.sharedFilm(filmTitle(shared, locale)));
  const both = c.shared.watchlist?.[0];
  if (both) out.push(T.sharedWatchlist(filmTitle(both, locale)));
  const dir = c.shared.directors[0];
  if (dir) out.push(T.sharedDirector(dir));
  const cross = c.highlights.find((h) => h.kind === "directorCross");
  if (!dir && cross && cross.kind === "directorCross") out.push(T.directorCross(cross.director));
  const take = lt(them.hotTake, locale);
  if (take) out.push(T.hotTake(truncate(take, 72)));
  if (them.doubleFeature) out.push(T.pick(filmTitle(them.doubleFeature.film, locale)));
  if (them.lastWatched) out.push(T.lastWatched(filmTitle(them.lastWatched.film, locale), starString(them.lastWatched.rating)));
  for (const f of T.fallback) out.push(f);
  return out.slice(0, count);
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
  inviteDouble: (a: string, b: string) => string;
  inviteSingle: (f: string) => string;
  inviteLoved: (f: string) => string;
  inviteFormat: { cinema: (venue: string) => string; mubi: string; home: string };
  theirInviteNote: string;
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
    inviteDouble: (a, b) => `${a} and then ${b}? That's not a date, that's a curated programme. Accepted.`,
    inviteSingle: (f) => `${f}! Yes. I'll bring snacks, you bring opinions.`,
    inviteLoved: (f) => `You're inviting me to ${f}? It's one of my favourites. Of course I'm in.`,
    inviteFormat: {
      cinema: (venue) => `See you at ${venue}. I'll be the one in the third row, centre.`,
      mubi: "MUBI sync it is. I'll count us down to play.",
      home: "Your projector, my popcorn. Deal.",
    },
    theirInviteNote: "Ticket's in your hands.",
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
    inviteDouble: (a, b) => `Önce ${a}, sonra ${b} mi? Bu buluşma değil, küratörlü bir program. Kabul.`,
    inviteSingle: (f) => `${f}! Evet. Atıştırmalıklar benden, fikirler senden.`,
    inviteLoved: (f) => `Beni ${f} filmine mi davet ediyorsun? En sevdiklerimden biri. Tabii ki varım.`,
    inviteFormat: {
      cinema: (venue) => `Yer ${venue}, tamam. Üçüncü sıranın ortasındaki ben olacağım.`,
      mubi: "MUBI'de senkron izleyelim. Oynat için geri sayımı ben yaparım.",
      home: "Projeksiyon senden, patlamış mısır benden. Anlaştık.",
    },
    theirInviteNote: "Bilet sende.",
  },
};

export interface ReplyDraft {
  kind: "text" | "film" | "invite";
  text?: string;
  film?: Film;
  invite?: ScreeningInvite;
  /** This reply accepts your invite with that message id. */
  acceptsInvite?: string;
}

const pick = <T,>(arr: T[], seed: string): T => arr[hash(seed) % arr.length]!;

/**
 * Generate a believable reply from a seed profile.
 * Deterministic for a given conversation state, so it's testable.
 */
export function simulateReply(them: Profile, history: Message[], locale: Locale, now = new Date()): ReplyDraft[] {
  const R = REPLIES[locale];
  const last = [...history].reverse().find((m) => m.from === "me");
  if (!last) return [{ kind: "text", text: pick(R.greeting, them.id) }];
  const seed = `${them.id}:${history.length}:${last.id}`;
  const theirReplies = history.filter((m) => m.from === "them").length;
  const persona = them.persona?.lines[locale] ?? [];
  const out: ReplyDraft[] = [];

  // A screening invite: react to the exact pairing, then accept it.
  if (last.kind === "invite" && last.invite) {
    const inv = last.invite;
    const [a, b] = inv.films;
    const loved = inv.films.find((f) => them.favorites.some((x) => filmKey(x) === filmKey(f)) || them.watchlist?.some((x) => filmKey(x) === filmKey(f)));
    const first = loved ? R.inviteLoved(filmTitle(loved, locale)) : b ? R.inviteDouble(filmTitle(a!, locale), filmTitle(b, locale)) : R.inviteSingle(filmTitle(a!, locale));
    out.push({ kind: "text", text: first, acceptsInvite: last.id });
    out.push({ kind: "text", text: inv.format === "cinema" ? R.inviteFormat.cinema(inv.venue || "the cinema") : R.inviteFormat[inv.format] });
    return out;
  }

  if (last.kind === "film" && last.film) {
    const f = last.film;
    const inFour = them.favorites.some((x) => filmKey(x) === filmKey(f));
    const rated = them.lastWatched && filmKey(them.lastWatched.film) === filmKey(f) ? them.lastWatched : undefined;
    const loveDirector = Boolean(f.director) && them.directors.some((d) => normalize(d) === normalize(f.director));
    if (inFour) out.push({ kind: "text", text: R.filmInFour(filmTitle(f, locale)) });
    else if (rated) out.push({ kind: "text", text: R.filmRated(filmTitle(f, locale), starString(rated.rating)) });
    else if (loveDirector) out.push({ kind: "text", text: R.filmByDirector(f.director) });
    else out.push({ kind: "text", text: R.filmUnknown(filmTitle(f, locale), f.year, f.director) });
    // Sometimes they trade a film card back.
    if (them.doubleFeature && hash(seed) % 3 === 0 && filmKey(them.doubleFeature.film) !== filmKey(f)) {
      out.push({ kind: "film", film: them.doubleFeature.film, text: R.sendBack });
    }
    return out;
  }

  const text = normalize(last.text ?? "");
  const mentions = (title: string | undefined) => Boolean(title) && normalize(title!).length > 3 && text.includes(normalize(title!));
  const mentionedFilm = [...them.favorites, ...(them.topFive ?? [])].find((f) => mentions(f.title) || mentions(f.originalTitle));
  const mentionedDirector = them.directors.find((d) => {
    const surname = normalize(d).split(" ").pop() ?? "";
    return surname.length > 3 && text.includes(surname);
  });
  const isGreeting = /\b(hi|hey|hello|selam|merhaba|slm|hola|yo)\b/.test(text);

  if (mentionedFilm) out.push({ kind: "text", text: R.mentionsFavorite(filmTitle(mentionedFilm, locale)) });
  else if (mentionedDirector) out.push({ kind: "text", text: R.mentionsDirector(mentionedDirector) });
  else if (isGreeting && theirReplies < 2) out.push({ kind: "text", text: pick(R.greeting, seed) });
  else if ((last.text ?? "").includes("?")) out.push({ kind: "text", text: pick(R.question, seed) });
  else out.push({ kind: "text", text: pick(R.generic, seed) });

  // Weave in personality, and after a few exchanges, send a screening invite for their Double Feature.
  if (theirReplies >= 3 && theirReplies % 3 === 0 && them.doubleFeature) {
    out.push({ kind: "text", text: R.proposeDate(filmTitle(them.doubleFeature.film, locale)) });
    if (!history.some((m) => m.kind === "invite" && m.from === "them")) {
      out.push({
        kind: "invite",
        invite: {
          films: [them.doubleFeature.film],
          format: "cinema",
          venue: venuesFor(them.city)[0],
          when: nextFridayNight(now),
          note: lt(them.doubleFeature.note, locale) || R.theirInviteNote,
          status: "pending",
        },
      });
    }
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
  if (fav) return `${greet} ${T.sharedFavorite(filmTitle(fav, locale))}`;
  const d = c.shared.directors[0];
  if (d) return `${greet} ${T.sharedDirector(d)}`;
  const take = lt(me.hotTake, locale);
  if (take) return `${greet} ${T.hotTake(truncate(take, 72))}`;
  return `${greet} ${them.persona?.lines[locale][0] ?? T.fallback[0]}`;
}

export function typingDelay(text: string | undefined): number {
  return Math.min(3600, 900 + (text?.length ?? 20) * 22);
}
