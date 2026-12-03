import { eraLabel, genreLabel, vibeLabel } from "@/data/taxonomy";
import type { Highlight } from "./compatibility";
import type { Dictionary } from "./i18n/en";
import type { Locale } from "./types";

/** Turn a structured compatibility highlight into a readable sentence. */
export function describeHighlight(h: Highlight, t: Dictionary, locale: Locale): string {
  const H = t.highlights;
  switch (h.kind) {
    case "sharedFavorite":
      return H.sharedFavorite(h.film.title);
    case "sharedFilm":
      return H.sharedFilm(h.film.title);
    case "sharedDirector":
      return H.sharedDirector(h.director);
    case "directorCross":
      return h.side === "theyLoveYourFilm" ? H.theyLoveYourFilm(h.director, h.film.title) : H.youLoveTheirFilm(h.director, h.film.title);
    case "samePick":
      return H.samePick(h.film.title);
    case "theirPickYourTaste":
      return H.theirPickYourTaste(h.film.title);
    case "yourPickTheirTaste":
      return H.yourPickTheirTaste(h.film.title);
    case "sameLastWatch":
      return H.sameLastWatch(h.film.title);
    case "sharedWatchlist":
      return H.sharedWatchlist(h.film.title);
    case "sharedGenres":
      return H.sharedGenres(h.genres.map((g) => genreLabel(g, locale)).join(` ${H.and} `));
    case "sharedEra":
      return H.sharedEra(eraLabel(h.era, locale));
    case "sharedVibe":
      return H.sharedVibe(vibeLabel(h.vibe, locale));
  }
}
