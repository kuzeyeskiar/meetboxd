import type { Film, GenreId, PosterMotif } from "@/lib/types";

/**
 * Built-in catalog: iconic films with hand-tuned editorial poster palettes.
 * When no TMDB key is configured these power search and the poster artwork,
 * so the app never renders a broken image.
 */
type Row = [
  id: string,
  title: string,
  year: number,
  director: string,
  genres: GenreId[],
  palette: [bg: string, fg: string, accent: string],
  motif: PosterMotif,
  runtime: number,
  country: string,
];

const ROWS: Row[] = [
  ["in-the-mood-for-love", "In the Mood for Love", 2000, "Wong Kar-wai", ["romance", "drama"], ["#7A1712", "#F2D9A6", "#D9A441"], "sun", 98, "Hong Kong"],
  ["chungking-express", "Chungking Express", 1994, "Wong Kar-wai", ["romance", "comedy", "drama"], ["#F2C230", "#1A1A1A", "#E2412B"], "diagonal", 102, "Hong Kong"],
  ["fallen-angels", "Fallen Angels", 1995, "Wong Kar-wai", ["crime", "romance"], ["#0F2A2E", "#E7F05A", "#D63A5A"], "bands", 99, "Hong Kong"],
  ["paris-texas", "Paris, Texas", 1984, "Wim Wenders", ["drama"], ["#B8322A", "#EBDDC2", "#2F5D50"], "split", 147, "West Germany"],
  ["wings-of-desire", "Wings of Desire", 1987, "Wim Wenders", ["fantasy", "romance", "drama"], ["#2B2B2B", "#E9E4D8", "#B79A5B"], "orbit", 128, "West Germany"],
  ["stalker", "Stalker", 1979, "Andrei Tarkovsky", ["scifi", "drama"], ["#4A4632", "#D9D2B5", "#8C9A5A"], "frame", 162, "USSR"],
  ["solaris", "Solaris", 1972, "Andrei Tarkovsky", ["scifi", "drama"], ["#1F3A3D", "#DCE6E0", "#7FA8A0"], "orbit", 167, "USSR"],
  ["mirror", "Mirror", 1975, "Andrei Tarkovsky", ["drama", "experimental"], ["#5B4A3A", "#EFE6D2", "#C9A66B"], "stack", 107, "USSR"],
  ["persona", "Persona", 1966, "Ingmar Bergman", ["drama", "experimental"], ["#EDEAE3", "#141414", "#9A1B1B"], "split", 85, "Sweden"],
  ["the-seventh-seal", "The Seventh Seal", 1957, "Ingmar Bergman", ["drama", "fantasy"], ["#151515", "#E8E2D0", "#8A8A8A"], "diagonal", 96, "Sweden"],
  ["breathless", "Breathless", 1960, "Jean-Luc Godard", ["crime", "drama"], ["#F4F1EA", "#111111", "#D7262E"], "bands", 90, "France"],
  ["pierrot-le-fou", "Pierrot le Fou", 1965, "Jean-Luc Godard", ["crime", "romance"], ["#1C3E8C", "#F4E04D", "#E03A2F"], "grid", 110, "France"],
  ["contempt", "Contempt", 1963, "Jean-Luc Godard", ["drama", "romance"], ["#C9302C", "#F7EBDD", "#2B63A6"], "sun", 103, "France"],
  ["the-400-blows", "The 400 Blows", 1959, "François Truffaut", ["drama"], ["#20262B", "#EAE6DC", "#5C7A8A"], "frame", 99, "France"],
  ["jules-and-jim", "Jules and Jim", 1962, "François Truffaut", ["romance", "drama"], ["#EAD9B8", "#2A2420", "#A2452D"], "stack", 105, "France"],
  ["cleo-from-5-to-7", "Cléo from 5 to 7", 1962, "Agnès Varda", ["drama"], ["#F2EFE8", "#151515", "#2F6DB5"], "orbit", 90, "France"],
  ["the-umbrellas-of-cherbourg", "The Umbrellas of Cherbourg", 1964, "Jacques Demy", ["musical", "romance"], ["#E7559A", "#FFF4E0", "#2E5FB8"], "bands", 91, "France"],
  ["portrait-of-a-lady-on-fire", "Portrait of a Lady on Fire", 2019, "Céline Sciamma", ["romance", "drama"], ["#1E2F3A", "#F1D5B8", "#E2582C"], "sun", 122, "France"],
  ["beau-travail", "Beau Travail", 1999, "Claire Denis", ["drama"], ["#E4D3B0", "#1A3A5A", "#C84B31"], "split", 92, "France"],
  ["amelie", "Amélie", 2001, "Jean-Pierre Jeunet", ["romance", "comedy"], ["#2F5B3A", "#F7D9A0", "#C8302C"], "sun", 122, "France"],
  ["jeanne-dielman", "Jeanne Dielman, 23 quai du Commerce, 1080 Bruxelles", 1975, "Chantal Akerman", ["drama", "experimental"], ["#E8E2D2", "#2A2A26", "#5E7A6E"], "stack", 202, "Belgium"],
  ["vertigo", "Vertigo", 1958, "Alfred Hitchcock", ["mystery", "thriller", "romance"], ["#D23A1E", "#F5E6C8", "#1D1D1D"], "orbit", 128, "USA"],
  ["rear-window", "Rear Window", 1954, "Alfred Hitchcock", ["mystery", "thriller"], ["#2B3A55", "#F4E3B5", "#E08A3C"], "grid", 112, "USA"],
  ["psycho", "Psycho", 1960, "Alfred Hitchcock", ["horror", "thriller"], ["#0E0E0E", "#F2F2F2", "#B5B5B5"], "bands", 109, "USA"],
  ["sunset-boulevard", "Sunset Boulevard", 1950, "Billy Wilder", ["drama"], ["#121212", "#E8DEC8", "#B8913A"], "diagonal", 110, "USA"],
  ["casablanca", "Casablanca", 1942, "Michael Curtiz", ["romance", "drama", "war"], ["#2A241E", "#EADBC0", "#B0874A"], "frame", 102, "USA"],
  ["singin-in-the-rain", "Singin' in the Rain", 1952, "Stanley Donen & Gene Kelly", ["musical", "comedy", "romance"], ["#F2C12E", "#1B2A4A", "#D6402E"], "sun", 103, "USA"],
  ["the-red-shoes", "The Red Shoes", 1948, "Michael Powell & Emeric Pressburger", ["musical", "drama", "romance"], ["#9E1B22", "#F6E2C4", "#1E4E7A"], "sun", 133, "UK"],
  ["nosferatu", "Nosferatu", 1922, "F. W. Murnau", ["horror"], ["#2A2216", "#E2CF9E", "#7A1F1A"], "diagonal", 94, "Germany"],
  ["la-dolce-vita", "La Dolce Vita", 1960, "Federico Fellini", ["drama"], ["#EDE7DA", "#141414", "#8C7A5A"], "diagonal", 174, "Italy"],
  ["8-and-a-half", "8½", 1963, "Federico Fellini", ["drama", "experimental"], ["#141414", "#EFEAE0", "#C9C2B0"], "orbit", 138, "Italy"],
  ["once-upon-a-time-in-the-west", "Once Upon a Time in the West", 1968, "Sergio Leone", ["western"], ["#D98A3A", "#2A1A0E", "#F2DDB0"], "bands", 166, "Italy"],
  ["suspiria", "Suspiria", 1977, "Dario Argento", ["horror"], ["#B3122B", "#FDEBD8", "#2742A8"], "split", 99, "Italy"],
  ["2001-a-space-odyssey", "2001: A Space Odyssey", 1968, "Stanley Kubrick", ["scifi"], ["#0B0B0B", "#F2F2F2", "#E03A2F"], "orbit", 149, "UK"],
  ["the-shining", "The Shining", 1980, "Stanley Kubrick", ["horror"], ["#C9A227", "#1A0E0A", "#B52C1E"], "grid", 144, "UK"],
  ["barry-lyndon", "Barry Lyndon", 1975, "Stanley Kubrick", ["drama", "war"], ["#D9C9A3", "#3B2F22", "#7A5A3A"], "frame", 185, "UK"],
  ["blade-runner", "Blade Runner", 1982, "Ridley Scott", ["scifi", "thriller"], ["#0E1A2B", "#F28C38", "#3FB8C8"], "bands", 117, "USA"],
  ["alien", "Alien", 1979, "Ridley Scott", ["scifi", "horror"], ["#0D140F", "#CFE8C6", "#5DAA5A"], "stack", 117, "USA"],
  ["arrival", "Arrival", 2016, "Denis Villeneuve", ["scifi", "drama"], ["#C9CCC6", "#1C1F22", "#5B6770"], "sun", 116, "USA"],
  ["blade-runner-2049", "Blade Runner 2049", 2017, "Denis Villeneuve", ["scifi"], ["#D9762B", "#1E1308", "#F2C46B"], "split", 164, "USA"],
  ["under-the-skin", "Under the Skin", 2013, "Jonathan Glazer", ["scifi", "horror", "experimental"], ["#0A0A0A", "#EDEDED", "#C42B2B"], "orbit", 108, "UK"],
  ["annihilation", "Annihilation", 2018, "Alex Garland", ["scifi", "horror"], ["#1B3B36", "#F1E6D6", "#E58AB8"], "diagonal", 115, "USA"],
  ["the-matrix", "The Matrix", 1999, "Lana & Lilly Wachowski", ["scifi", "thriller"], ["#0A120C", "#9CF2A6", "#2EBF5A"], "grid", 136, "USA"],
  ["eternal-sunshine", "Eternal Sunshine of the Spotless Mind", 2004, "Michel Gondry", ["romance", "scifi"], ["#2C5C8A", "#F7EFE2", "#F08A3A"], "diagonal", 108, "USA"],
  ["ghost-in-the-shell", "Ghost in the Shell", 1995, "Mamoru Oshii", ["animation", "scifi"], ["#0F2B2A", "#BFF3D8", "#4CC9A5"], "grid", 83, "Japan"],
  ["akira", "Akira", 1988, "Katsuhiro Otomo", ["animation", "scifi"], ["#D7261E", "#F4EFE4", "#151515"], "split", 124, "Japan"],
  ["perfect-blue", "Perfect Blue", 1997, "Satoshi Kon", ["animation", "thriller", "horror"], ["#1A1F4A", "#F4D8E6", "#E04F86"], "stack", 81, "Japan"],
  ["millennium-actress", "Millennium Actress", 2001, "Satoshi Kon", ["animation", "romance", "drama"], ["#E9D3A1", "#3A2418", "#C24A2E"], "orbit", 87, "Japan"],
  ["spirited-away", "Spirited Away", 2001, "Hayao Miyazaki", ["animation", "fantasy"], ["#2E6B5E", "#F7E8C9", "#D9453A"], "sun", 125, "Japan"],
  ["princess-mononoke", "Princess Mononoke", 1997, "Hayao Miyazaki", ["animation", "fantasy"], ["#2C3B1F", "#E8E3C8", "#B23A2A"], "diagonal", 134, "Japan"],
  ["my-neighbor-totoro", "My Neighbor Totoro", 1988, "Hayao Miyazaki", ["animation", "fantasy"], ["#7FB2C7", "#1E2B33", "#3C6E3A"], "orbit", 86, "Japan"],
  ["your-name", "Your Name.", 2016, "Makoto Shinkai", ["animation", "romance", "fantasy"], ["#24356E", "#FCE7C8", "#F08A5D"], "bands", 106, "Japan"],
  ["tokyo-story", "Tokyo Story", 1953, "Yasujirō Ozu", ["drama"], ["#E8E0CE", "#2A2622", "#7D6B52"], "grid", 136, "Japan"],
  ["seven-samurai", "Seven Samurai", 1954, "Akira Kurosawa", ["drama", "war"], ["#1A1A1A", "#EDE6D6", "#A33A2A"], "bands", 207, "Japan"],
  ["rashomon", "Rashomon", 1950, "Akira Kurosawa", ["crime", "mystery"], ["#3A3326", "#EEE6D2", "#9B8A5E"], "diagonal", 88, "Japan"],
  ["tampopo", "Tampopo", 1985, "Juzo Itami", ["comedy"], ["#F2E2B8", "#3A2614", "#D24A2A"], "orbit", 114, "Japan"],
  ["cure", "Cure", 1997, "Kiyoshi Kurosawa", ["horror", "crime"], ["#2E3530", "#E0E4DA", "#8A9A7A"], "frame", 111, "Japan"],
  ["ring", "Ring", 1998, "Hideo Nakata", ["horror", "mystery"], ["#1A2A2E", "#D8E4E6", "#5A8A94"], "bands", 96, "Japan"],
  ["parasite", "Parasite", 2019, "Bong Joon-ho", ["thriller", "comedy", "drama"], ["#14201A", "#F0EDE2", "#7A9A6A"], "stack", 132, "South Korea"],
  ["memories-of-murder", "Memories of Murder", 2003, "Bong Joon-ho", ["crime", "mystery"], ["#B5A66A", "#1F1C14", "#5C5233"], "frame", 131, "South Korea"],
  ["oldboy", "Oldboy", 2003, "Park Chan-wook", ["thriller", "mystery"], ["#3B0F12", "#F1E2D2", "#2F7A5C"], "split", 120, "South Korea"],
  ["the-handmaiden", "The Handmaiden", 2016, "Park Chan-wook", ["romance", "thriller"], ["#1F2E2A", "#F2E6D8", "#C07C6A"], "orbit", 145, "South Korea"],
  ["burning", "Burning", 2018, "Lee Chang-dong", ["mystery", "drama"], ["#E07A2E", "#1E140C", "#4A5A6A"], "sun", 148, "South Korea"],
  ["a-brighter-summer-day", "A Brighter Summer Day", 1991, "Edward Yang", ["drama", "crime"], ["#2E3C33", "#EAE3D2", "#C9B26B"], "grid", 237, "Taiwan"],
  ["yi-yi", "Yi Yi", 2000, "Edward Yang", ["drama"], ["#E9E7DE", "#1E2A33", "#C2453A"], "frame", 173, "Taiwan"],
  ["close-up", "Close-Up", 1990, "Abbas Kiarostami", ["documentary", "drama"], ["#E9DFC6", "#1E1E1E", "#A2452D"], "frame", 98, "Iran"],
  ["winter-sleep", "Winter Sleep", 2014, "Nuri Bilge Ceylan", ["drama"], ["#DCE3E6", "#1E262B", "#8A5A3A"], "frame", 196, "Türkiye"],
  ["once-upon-a-time-in-anatolia", "Once Upon a Time in Anatolia", 2011, "Nuri Bilge Ceylan", ["crime", "drama"], ["#2A2A1E", "#F1D98C", "#B8862F"], "sun", 157, "Türkiye"],
  ["hereditary", "Hereditary", 2018, "Ari Aster", ["horror"], ["#1C1410", "#E8D9C4", "#9C3A2A"], "stack", 127, "USA"],
  ["midsommar", "Midsommar", 2019, "Ari Aster", ["horror"], ["#F6EDC6", "#2A3A20", "#E7A83A"], "sun", 148, "USA"],
  ["the-witch", "The Witch", 2015, "Robert Eggers", ["horror", "fantasy"], ["#232421", "#D9D5C7", "#6E6A5E"], "frame", 92, "USA"],
  ["the-lighthouse", "The Lighthouse", 2019, "Robert Eggers", ["horror", "fantasy"], ["#101010", "#E6E6E6", "#7C7C7C"], "bands", 109, "USA"],
  ["the-thing", "The Thing", 1982, "John Carpenter", ["horror", "scifi"], ["#0E1C2C", "#E6F0F5", "#6FA3C8"], "grid", 109, "USA"],
  ["halloween", "Halloween", 1978, "John Carpenter", ["horror"], ["#E86A1A", "#120A05", "#F4E3C2"], "sun", 91, "USA"],
  ["mulholland-drive", "Mulholland Drive", 2001, "David Lynch", ["mystery", "thriller"], ["#14123A", "#F2E3C8", "#C93A4A"], "orbit", 147, "USA"],
  ["blue-velvet", "Blue Velvet", 1986, "David Lynch", ["mystery", "thriller"], ["#1D2D6B", "#F0E6D8", "#B32A3C"], "bands", 120, "USA"],
  ["moonlight", "Moonlight", 2016, "Barry Jenkins", ["drama", "romance"], ["#1C3A6E", "#F5D4C2", "#D9628C"], "split", 111, "USA"],
  ["everything-everywhere-all-at-once", "Everything Everywhere All at Once", 2022, "Daniel Kwan & Daniel Scheinert", ["scifi", "comedy"], ["#F2B630", "#1A1A2E", "#E0457B"], "orbit", 139, "USA"],
  ["past-lives", "Past Lives", 2023, "Celine Song", ["romance", "drama"], ["#2B3F57", "#F2E9DC", "#D9A08A"], "diagonal", 106, "USA"],
  ["aftersun", "Aftersun", 2022, "Charlotte Wells", ["drama"], ["#4FA6B5", "#FCF2E3", "#E68A55"], "sun", 101, "UK"],
  ["lady-bird", "Lady Bird", 2017, "Greta Gerwig", ["comedy", "drama"], ["#E6D2B5", "#2C2A28", "#C85A3A"], "grid", 94, "USA"],
  ["uncut-gems", "Uncut Gems", 2019, "Josh & Benny Safdie", ["crime", "thriller"], ["#121A2E", "#F4E8F0", "#46D3C0"], "bands", 135, "USA"],
  ["the-green-knight", "The Green Knight", 2021, "David Lowery", ["fantasy"], ["#1E3A26", "#EBD9A0", "#D18A2A"], "frame", 130, "USA"],
  ["lost-in-translation", "Lost in Translation", 2003, "Sofia Coppola", ["romance", "comedy", "drama"], ["#E7C8C8", "#2A2A33", "#6A7FA8"], "frame", 102, "USA"],
  ["the-grand-budapest-hotel", "The Grand Budapest Hotel", 2014, "Wes Anderson", ["comedy"], ["#E8A0B4", "#3A1E3A", "#8B2E5A"], "grid", 99, "USA"],
  ["stop-making-sense", "Stop Making Sense", 1984, "Jonathan Demme", ["documentary", "musical"], ["#F2F2F0", "#151515", "#E0352B"], "split", 88, "USA"],
];

export const FILMS: Film[] = ROWS.map(([id, title, year, director, genres, [bg, fg, accent], motif, runtime, country]) => ({
  id,
  title,
  year,
  director,
  genres,
  palette: { bg, fg, accent },
  motif,
  runtime,
  country,
}));

const BY_ID = new Map(FILMS.map((f) => [f.id, f]));

/** Look up a catalog film by slug. Throws on typos so seed data can never reference a missing film. */
export function film(id: string): Film {
  const f = BY_ID.get(id);
  if (!f) throw new Error(`Unknown catalog film: ${id}`);
  return f;
}

export function maybeFilm(id: string): Film | undefined {
  return BY_ID.get(id);
}

/** Every director in the catalog, most-represented first. Used for suggestions. */
export const CATALOG_DIRECTORS: string[] = (() => {
  const counts = new Map<string, number>();
  for (const f of FILMS) counts.set(f.director, (counts.get(f.director) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([d]) => d);
})();
