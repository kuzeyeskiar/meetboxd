import type { Profile } from "../types";
import { filmKey, uniqueBy } from "../utils";
import type { LetterboxdImport } from "./importer";

/**
 * Merge an import into an existing profile: taste is replaced by what the
 * export says (it is the source of truth for films), identity and the bits
 * Letterboxd doesn't know (portrait, age, mode, hot take, Double Feature) are
 * kept. Short imports top up the Four from the current favorites, never leave
 * fewer than four.
 */
export function applyImportToProfile(profile: Profile, imp: LetterboxdImport): Profile {
  const favorites = uniqueBy([...imp.favorites, ...profile.favorites], filmKey).slice(0, 4);
  return {
    ...profile,
    displayName: profile.displayName || imp.identity.displayName || profile.displayName,
    city: profile.city || imp.identity.city || profile.city,
    bio: (typeof profile.bio === "string" ? profile.bio.trim() : profile.bio) || imp.identity.bio || profile.bio,
    letterboxd: imp.identity.letterboxd ?? profile.letterboxd,
    favorites,
    topFive: imp.topFive.length ? imp.topFive : profile.topFive,
    watchlist: imp.watchlist.length ? imp.watchlist : profile.watchlist,
    lastWatched: imp.lastWatched ?? profile.lastWatched,
    directors: imp.directors.length ? imp.directors : profile.directors,
    genres: imp.genres.length ? imp.genres : profile.genres,
    eras: imp.eras.length ? imp.eras : profile.eras,
  };
}
