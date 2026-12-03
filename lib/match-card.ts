import { computeCompatibility } from "./compatibility";
import type { Dictionary } from "./i18n/en";
import type { MatchCardInput } from "./share-card";
import type { Locale, Profile } from "./types";
import { filmKey, uniqueBy } from "./utils";

/** Everything the Match Card needs, localized, with the films you share (Fours first, then top films, then watchlists). */
export function matchCardInput(me: Profile, them: Profile, score: number, t: Dictionary, locale: Locale): MatchCardInput {
  const c = computeCompatibility(me, them);
  const shared = uniqueBy([...c.shared.favorites, ...c.shared.films, ...c.shared.watchlist], filmKey);
  return {
    me,
    them,
    score,
    title: t.match.title,
    youLabel: t.match.you,
    footer: t.card.match,
    percent: t.common.percent(score),
    fourLabel: t.card.fourFavorites,
    shared,
    sharedLabel: t.card.sharedTag,
    locale,
  };
}
