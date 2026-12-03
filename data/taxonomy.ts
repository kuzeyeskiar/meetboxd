import type { EraId, GenreId, VibeId } from "@/lib/types";
import { foldLetters } from "@/lib/utils";

type Label = { en: string; tr: string };

export const GENRES: { id: GenreId; label: Label }[] = [
  { id: "drama", label: { en: "Drama", tr: "Dram" } },
  { id: "romance", label: { en: "Romance", tr: "Romantik" } },
  { id: "scifi", label: { en: "Sci-Fi", tr: "Bilim Kurgu" } },
  { id: "horror", label: { en: "Horror", tr: "Korku" } },
  { id: "thriller", label: { en: "Thriller", tr: "Gerilim" } },
  { id: "comedy", label: { en: "Comedy", tr: "Komedi" } },
  { id: "animation", label: { en: "Animation", tr: "Animasyon" } },
  { id: "crime", label: { en: "Crime", tr: "Suç" } },
  { id: "fantasy", label: { en: "Fantasy", tr: "Fantastik" } },
  { id: "mystery", label: { en: "Mystery", tr: "Gizem" } },
  { id: "war", label: { en: "War", tr: "Savaş" } },
  { id: "western", label: { en: "Western", tr: "Western" } },
  { id: "musical", label: { en: "Musical", tr: "Müzikal" } },
  { id: "documentary", label: { en: "Documentary", tr: "Belgesel" } },
  { id: "experimental", label: { en: "Experimental", tr: "Deneysel" } },
];

export const ERAS: { id: EraId; label: Label; range: [number, number] }[] = [
  { id: "classic", label: { en: "Golden Age", tr: "Altın Çağ" }, range: [1900, 1959] },
  { id: "newwaves", label: { en: "New Waves '60s–'70s", tr: "Yeni Dalgalar '60–'70" }, range: [1960, 1979] },
  { id: "eighties", label: { en: "'80s & '90s", tr: "'80'ler & '90'lar" }, range: [1980, 1999] },
  { id: "millennium", label: { en: "2000s", tr: "2000'ler" }, range: [2000, 2009] },
  { id: "contemporary", label: { en: "Contemporary", tr: "Çağdaş" }, range: [2010, 2100] },
];

export const VIBES: { id: VibeId; label: Label }[] = [
  { id: "slow", label: { en: "Slow cinema", tr: "Yavaş sinema" } },
  { id: "neon", label: { en: "Neon nights", tr: "Neon geceler" } },
  { id: "unsettling", label: { en: "Unsettling", tr: "Tedirgin edici" } },
  { id: "romantic", label: { en: "Achingly romantic", tr: "Yürek burkan romantik" } },
  { id: "cerebral", label: { en: "Cerebral", tr: "Entelektüel" } },
  { id: "cozy", label: { en: "Cozy rewatch", tr: "Sıcacık tekrar izleme" } },
  { id: "maximalist", label: { en: "Maximalist", tr: "Maksimalist" } },
  { id: "melancholy", label: { en: "Melancholy", tr: "Melankolik" } },
];

export function eraOfYear(year: number): EraId {
  return (ERAS.find((e) => year >= e.range[0] && year <= e.range[1]) ?? ERAS[ERAS.length - 1]).id;
}

export const genreLabel = (id: GenreId, locale: "en" | "tr") =>
  GENRES.find((g) => g.id === id)?.label[locale] ?? id;
export const eraLabel = (id: EraId, locale: "en" | "tr") =>
  ERAS.find((g) => g.id === id)?.label[locale] ?? id;
export const vibeLabel = (id: VibeId, locale: "en" | "tr") =>
  VIBES.find((g) => g.id === id)?.label[locale] ?? id;

// ---------------------------------------------------------------------------
// Directors

export interface Director {
  name: string;
  /** IMDb name id, `nm…` */
  imdbId?: string;
  /** Portrait photo (IMDb/Amazon or TMDB CDN). Absent when IMDb has none: the UI shows the name alone. */
  photo?: string;
  /** Two or three signature films, "Title (Year)". */
  knownFor: string[];
}

/**
 * Every director the catalog and seed profiles reference, with their IMDb id
 * and IMDb portrait (matched via IMDb's name suggestion index and checked by
 * `npm run verify:images`). For co-directing pairs the portrait is the
 * first-named director.
 */
const DIRECTOR_ROWS: [name: string, imdbId: string, photo: string, knownFor: string[]][] = [
  ["Wong Kar-wai", "nm0939182", "MV5BMTY4MTQyMjI4NV5BMl5BanBnXkFtZTcwNDk2MzQ2MQ@@._V1_.jpg", ["In the Mood for Love (2000)","Chungking Express (1994)","Happy Together (1997)"]],
  ["Wim Wenders", "nm0000694", "MV5BMTYzNTgyNzQ1MV5BMl5BanBnXkFtZTYwMTQwMjc1._V1_.jpg", ["Paris, Texas (1984)","Wings of Desire (1987)","Perfect Days (2023)"]],
  ["Andrei Tarkovsky", "nm0001789", "MV5BMTk3NDU2MjQ4OF5BMl5BanBnXkFtZTgwOTAzMzE5MTE@._V1_.jpg", ["Stalker (1979)","Solaris (1972)","Mirror (1975)"]],
  ["Ingmar Bergman", "nm0000005", "MV5BMTc4MjQwMzY0N15BMl5BanBnXkFtZTcwNTI1NTM1MQ@@._V1_.jpg", ["Persona (1966)","The Seventh Seal (1957)","Wild Strawberries (1957)"]],
  ["Jean-Luc Godard", "nm0000419", "MV5BOTQ5NjYwODg1MF5BMl5BanBnXkFtZTgwMTA2NzI2MDE@._V1_.jpg", ["Breathless (1960)","Pierrot le Fou (1965)","Contempt (1963)"]],
  ["François Truffaut", "nm0000076", "MV5BZDQ2OGVkOTItMDBkYy00N2FmLWI1ZmEtY2YzYzQ0OGFjZGM3XkEyXkFqcGc@._V1_.jpg", ["The 400 Blows (1959)","Jules and Jim (1962)","Day for Night (1973)"]],
  ["Agnès Varda", "nm0889513", "MV5BMTgxODAzODExMF5BMl5BanBnXkFtZTcwMzE3MjM1OQ@@._V1_.jpg", ["Cléo from 5 to 7 (1962)","Vagabond (1985)","The Gleaners and I (2000)"]],
  ["Jacques Demy", "nm0218840", "MV5BMTc4Njk5ODQ4Ml5BMl5BanBnXkFtZTcwMTkyMzk1OQ@@._V1_.jpg", ["The Umbrellas of Cherbourg (1964)","The Young Girls of Rochefort (1967)","Lola (1961)"]],
  ["Céline Sciamma", "nm1780037", "MV5BNDYzNzM4Mjk0N15BMl5BanBnXkFtZTgwMDc0MjA4MTE@._V1_.jpg", ["Portrait of a Lady on Fire (2019)","Petite Maman (2021)","Girlhood (2014)"]],
  ["Claire Denis", "nm0219136", "MV5BMTI1MDA3NDI4MF5BMl5BanBnXkFtZTYwNDg3ODcz._V1_.jpg", ["Beau Travail (1999)","High Life (2018)","35 Shots of Rum (2008)"]],
  ["Jean-Pierre Jeunet", "nm0000466", "MV5BMjE2Mjg3MTE2NF5BMl5BanBnXkFtZTYwOTUzMzk1._V1_.jpg", ["Amélie (2001)","Delicatessen (1991)","A Very Long Engagement (2004)"]],
  ["Chantal Akerman", "nm0001901", "MV5BMTU3NjE2NzM3Ml5BMl5BanBnXkFtZTcwMTM0NTU5Ng@@._V1_.jpg", ["Jeanne Dielman (1975)","News from Home (1977)","Je tu il elle (1974)"]],
  ["Alfred Hitchcock", "nm0000033", "MV5BMjNjZDM0NGUtZmE0Yy00MTI3LThkNTYtODVlZTUzM2M4Yjk5XkEyXkFqcGc@._V1_.jpg", ["Vertigo (1958)","Rear Window (1954)","Psycho (1960)"]],
  ["Billy Wilder", "nm0000697", "MV5BYzBiMjdkOWEtODU5OS00YWJjLTljZjItNzI3OTcwYzkwM2NkXkEyXkFqcGc@._V1_.jpg", ["Sunset Boulevard (1950)","The Apartment (1960)","Some Like It Hot (1959)"]],
  ["Michael Curtiz", "nm0002031", "MV5BMjQ0ZTg2NTItMWMwNy00YWZkLWI4MjItNzJlNGE5Y2I4OWM0XkEyXkFqcGc@._V1_.jpg", ["Casablanca (1942)","Mildred Pierce (1945)","The Adventures of Robin Hood (1938)"]],
  ["Stanley Donen & Gene Kelly", "nm0002045", "MV5BZWNmNGI5NGUtNjc1Ny00MzNhLTg2ZmItMTZmYTExN2IyNTkwXkEyXkFqcGc@._V1_.jpg", ["Singin' in the Rain (1952)","On the Town (1949)","Charade (1963)"]],
  ["Michael Powell & Emeric Pressburger", "nm0003836", "MV5BZTIwMGIyMTEtMzVlYi00OTAyLThmZWItNmUyZThlN2Q0NjA4XkEyXkFqcGc@._V1_.jpg", ["The Red Shoes (1948)","Black Narcissus (1947)","A Matter of Life and Death (1946)"]],
  ["F. W. Murnau", "nm0003638", "MV5BMTY3ODk0NzMyMF5BMl5BanBnXkFtZTcwMzgyNTUyOA@@._V1_.jpg", ["Nosferatu (1922)","Sunrise (1927)","The Last Laugh (1924)"]],
  ["Federico Fellini", "nm0000019", "MV5BMjE0NDI1MDU5Nl5BMl5BanBnXkFtZTgwNjQ2ODMwMzE@._V1_.jpg", ["8½ (1963)","La Dolce Vita (1960)","Nights of Cabiria (1957)"]],
  ["Sergio Leone", "nm0001466", "MV5BMTk4Njk5MzY3MV5BMl5BanBnXkFtZTcwMTEyMzE0NA@@._V1_.jpg", ["Once Upon a Time in the West (1968)","The Good, the Bad and the Ugly (1966)","Once Upon a Time in America (1984)"]],
  ["Dario Argento", "nm0000783", "MV5BMTkyOTg1OTk1Nl5BMl5BanBnXkFtZTcwNDE2NTA4Nw@@._V1_.jpg", ["Suspiria (1977)","Deep Red (1975)","The Bird with the Crystal Plumage (1970)"]],
  ["Stanley Kubrick", "nm0000040", "MV5BMDZlOGFiZmYtZDRmZi00M2RkLTg1MDgtYjUwYjJiYmNiZjhmXkEyXkFqcGc@._V1_.jpg", ["2001: A Space Odyssey (1968)","The Shining (1980)","Barry Lyndon (1975)"]],
  ["Ridley Scott", "nm0000631", "MV5BNDM1OWUyZDktZGJmYS00MjQxLWI1OTItY2M4MWViM2NmOWM0XkEyXkFqcGc@._V1_.jpg", ["Blade Runner (1982)","Alien (1979)","Thelma & Louise (1991)"]],
  ["Denis Villeneuve", "nm0898288", "MV5BMzU2MDk5MDI2MF5BMl5BanBnXkFtZTcwNDkwMjMzNA@@._V1_.jpg", ["Arrival (2016)","Blade Runner 2049 (2017)","Dune (2021)"]],
  ["Jonathan Glazer", "nm0322242", "MV5BODI4MDc4NjM3Ml5BMl5BanBnXkFtZTYwNTY5MTA1._V1_.jpg", ["Under the Skin (2013)","The Zone of Interest (2023)","Sexy Beast (2000)"]],
  ["Alex Garland", "nm0307497", "MV5BMTU1ODcxMzA2NF5BMl5BanBnXkFtZTgwNjc2NDk3NTM@._V1_.jpg", ["Annihilation (2018)","Ex Machina (2014)","Civil War (2024)"]],
  ["Lana & Lilly Wachowski", "nm0905154", "MV5BMjEzMTc2MDQ5OV5BMl5BanBnXkFtZTcwNjkzNDY0OA@@._V1_.jpg", ["The Matrix (1999)","Bound (1996)","Cloud Atlas (2012)"]],
  ["Michel Gondry", "nm0327273", "MV5BMjEwNDg3MDA1MF5BMl5BanBnXkFtZTcwMDAxMzc1MQ@@._V1_.jpg", ["Eternal Sunshine of the Spotless Mind (2004)","The Science of Sleep (2006)","Be Kind Rewind (2008)"]],
  ["Mamoru Oshii", "nm0651900", "MV5BM2VhMDM5MjMtYjc1NS00NDUwLTgwM2QtNmE2MmIyMDc2MDBmXkEyXkFqcGc@._V1_.jpg", ["Ghost in the Shell (1995)","Patlabor 2 (1993)","Ghost in the Shell 2: Innocence (2004)"]],
  ["Katsuhiro Otomo", "nm0960028", "MV5BZWViMzU5YzEtMzFmYS00MzcxLWIzOWYtOTM5OTIzYmFjMzU5XkEyXkFqcGc@._V1_.jpg", ["Akira (1988)","Memories (1995)","Steamboy (2004)"]],
  ["Satoshi Kon", "nm0464804", "MV5BZTZkYjRhN2EtMzJiNS00MDg0LWI3MTgtN2ZiMDQ4ZTFkYzg0XkEyXkFqcGc@._V1_.jpg", ["Perfect Blue (1997)","Millennium Actress (2001)","Paprika (2006)"]],
  ["Hayao Miyazaki", "nm0594503", "MV5BMjcyNjk2OTkwNF5BMl5BanBnXkFtZTcwOTk0MTQ3Mg@@._V1_.jpg", ["Spirited Away (2001)","Princess Mononoke (1997)","My Neighbor Totoro (1988)"]],
  ["Makoto Shinkai", "nm1396121", "MV5BZDcxNjY0Y2QtNmUwNy00NmRjLWIxYjktY2JlMTgxNGY2NmNlXkEyXkFqcGc@._V1_.jpg", ["Your Name. (2016)","Weathering with You (2019)","Suzume (2022)"]],
  ["Yasujirō Ozu", "nm0654868", "MV5BMTExMzQyOTA3NDdeQTJeQWpwZ15BbWU4MDA0MjEzMjIx._V1_.jpg", ["Tokyo Story (1953)","Late Spring (1949)","Floating Weeds (1959)"]],
  ["Akira Kurosawa", "nm0000041", "MV5BMDQ5NzQ3MzgtNWMxNS00NGM3LTlhMTYtZWZiNDgzZDE5MzlmXkEyXkFqcGc@._V1_.jpg", ["Seven Samurai (1954)","Rashomon (1950)","Ikiru (1952)"]],
  ["Juzo Itami", "nm0411631", "MV5BOTJlMTM0MjUtN2U2Ni00NDc2LWI3MDEtNjRjZjg2MDEwZDVjXkEyXkFqcGc@._V1_.jpg", ["Tampopo (1985)","A Taxing Woman (1987)","The Funeral (1984)"]],
  ["Kiyoshi Kurosawa", "nm0475905", "MV5BMjMyNjIxNTUyOV5BMl5BanBnXkFtZTgwMTUyOTg3NTE@._V1_.jpg", ["Cure (1997)","Pulse (2001)","Tokyo Sonata (2008)"]],
  ["Hideo Nakata", "nm0620378", "MV5BY2M0MWViMTUtMjUzMi00OGU3LWI0MjItNTIxMzA4ZjU5NjE4XkEyXkFqcGc@._V1_.jpg", ["Ring (1998)","Dark Water (2002)","Chaos (2000)"]],
  ["Bong Joon-ho", "nm0094435", "MV5BYmZhZTY3ZGEtOTA1ZC00ODcwLTg2ZjMtODViNzIwNzAxMDVmXkEyXkFqcGc@._V1_.jpg", ["Parasite (2019)","Memories of Murder (2003)","Mother (2009)"]],
  ["Park Chan-wook", "nm0661791", "MV5BMTgyODk3MTU5OV5BMl5BanBnXkFtZTcwMTc3NjcyMQ@@._V1_.jpg", ["Oldboy (2003)","The Handmaiden (2016)","Decision to Leave (2022)"]],
  ["Lee Chang-dong", "nm0496969", "MV5BMTc5NjIwOTc0MV5BMl5BanBnXkFtZTcwMzQ2Mzc3NA@@._V1_.jpg", ["Burning (2018)","Poetry (2010)","Secret Sunshine (2007)"]],
  ["Edward Yang", "nm0945981", "MV5BZjIzZGRjYTItZTYxMy00YzE0LTljN2QtOGMzMTAyM2QxMjc1XkEyXkFqcGc@._V1_.jpg", ["Yi Yi (2000)","A Brighter Summer Day (1991)","The Terrorizers (1986)"]],
  ["Abbas Kiarostami", "nm0452102", "MV5BMTgxNjA1Mjg5MF5BMl5BanBnXkFtZTYwMjc3NzEz._V1_.jpg", ["Close-Up (1990)","Taste of Cherry (1997)","Certified Copy (2010)"]],
  ["Nuri Bilge Ceylan", "nm0149196", "MV5BMTQyODY0OTM5NV5BMl5BanBnXkFtZTgwMzg2ODY4MTE@._V1_.jpg", ["Winter Sleep (2014)","Once Upon a Time in Anatolia (2011)","About Dry Grasses (2023)"]],
  ["Ari Aster", "nm4170048", "MV5BMTEyNzE1MTU0ODNeQTJeQWpwZ15BbWU4MDUwMjIyNjUz._V1_.jpg", ["Hereditary (2018)","Midsommar (2019)","Beau Is Afraid (2023)"]],
  ["Robert Eggers", "nm3211470", "MV5BMjM1ODMxMTAxMF5BMl5BanBnXkFtZTgwMjM4NDAyNDE@._V1_.jpg", ["The Witch (2015)","The Lighthouse (2019)","Nosferatu (2024)"]],
  ["John Carpenter", "nm0000118", "MV5BMTAzMzgwNDgzODBeQTJeQWpwZ15BbWU4MDA2OTk2NDEx._V1_.jpg", ["The Thing (1982)","Halloween (1978)","They Live (1988)"]],
  ["David Lynch", "nm0000186", "MV5BMTQ1MTY2MTY2Nl5BMl5BanBnXkFtZTcwMDg1ODYwNA@@._V1_.jpg", ["Mulholland Drive (2001)","Blue Velvet (1986)","Eraserhead (1977)"]],
  ["Barry Jenkins", "nm1503575", "MV5BODQ2ZjJjZWEtNjhhYy00ZGIyLThmYTUtNWY0MDFlODk5NWYyXkEyXkFqcGc@._V1_.jpg", ["Moonlight (2016)","If Beale Street Could Talk (2018)","The Underground Railroad (2021)"]],
  ["Daniel Kwan & Daniel Scheinert", "nm3453283", "MV5BZDBmNDZlNGItNzg1OC00ODEwLTg5OGEtYmU2MjQ4M2QzN2Q2XkEyXkFqcGc@._V1_.jpg", ["Everything Everywhere All at Once (2022)","Swiss Army Man (2016)"]],
  ["Celine Song", "nm10227660", "MV5BNTRiYzNlMDUtYzgwNC00OGM0LWI0NTktYTExN2EyYzVkZWNkXkEyXkFqcGc@._V1_.jpg", ["Past Lives (2023)","Materialists (2025)"]],
  ["Charlotte Wells", "nm3834799", "MV5BYjI0MTMyMzYtYTNhNy00ZTIzLTg4OWEtNGNiZDBjYzEzMjE5XkEyXkFqcGc@._V1_.jpg", ["Aftersun (2022)","Tuesday (2016)"]],
  ["Greta Gerwig", "nm1950086", "MV5BMTYxMDkxMzI4Ml5BMl5BanBnXkFtZTgwNDM2ODQ5NDM@._V1_.jpg", ["Lady Bird (2017)","Little Women (2019)","Barbie (2023)"]],
  ["Josh & Benny Safdie", "nm1343394", "MV5BNzczMmEyMDUtZGE0Mi00ZWY5LTg0ZGUtM2E5Mjk5ZTk2NTU5XkEyXkFqcGc@._V1_.jpg", ["Uncut Gems (2019)","Good Time (2017)","Heaven Knows What (2014)"]],
  ["David Lowery", "nm1108007", "MV5BMTY1NDU4MjMwOF5BMl5BanBnXkFtZTgwNzYxMDg2OTE@._V1_.jpg", ["The Green Knight (2021)","A Ghost Story (2017)","Ain't Them Bodies Saints (2013)"]],
  ["Sofia Coppola", "nm0001068", "MV5BMTcxODIwMDMzOF5BMl5BanBnXkFtZTgwMDE5MTU0MDE@._V1_.jpg", ["Lost in Translation (2003)","The Virgin Suicides (1999)","Marie Antoinette (2006)"]],
  ["Wes Anderson", "nm0027572", "MV5BMTY1MjgzODIwNF5BMl5BanBnXkFtZTcwNTM2NzExMw@@._V1_.jpg", ["The Grand Budapest Hotel (2014)","Moonrise Kingdom (2012)","The Royal Tenenbaums (2001)"]],
  ["Jonathan Demme", "nm0001129", "MV5BMTY1NzY0OTQ0OF5BMl5BanBnXkFtZTcwNDY1Njk5Mg@@._V1_.jpg", ["Stop Making Sense (1984)","The Silence of the Lambs (1991)","Something Wild (1986)"]],
  // --- Turkish & world auteurs (IMDb name index, Dec 2026). Empty photo = IMDb has no portrait. ---
  ["Zeki Demirkubuz", "nm0218547", "MV5BNTVkMTFjY2YtZTUwNi00NTU5LTliNTQtMDQ5MmIyYTc3NzI5XkEyXkFqcGc@._V1_.jpg", ["Innocence (1997)","Destiny (2006)","Third Page (1999)"]],
  ["Yılmaz Güney & Şerif Gören", "nm0351566", "MV5BMzQzZGQ0NzgtYzk5YS00ZjYyLWFiNGYtZWY1MTZkZjM1NTFmXkEyXkFqcGc@._V1_.jpg", ["Yol (1982)","Umut (1970)","Sürü (1979)"]],
  ["Fatih Akın", "nm0015359", "MV5BMjA3ODc0OTU4OF5BMl5BanBnXkFtZTcwMDYxODcyMQ@@._V1_.jpg", ["Head-On (2004)","The Edge of Heaven (2007)","Soul Kitchen (2009)"]],
  ["Deniz Gamze Ergüven", "nm2197025", "MV5BMDYzODIwNDAtYzA5Yy00ZTIxLThlZDEtY2I4ZGUzNGEyMzc0XkEyXkFqcGc@._V1_.jpg", ["Mustang (2015)","Kings (2017)"]],
  ["Emin Alper", "nm1625220", "MV5BNTU3MTE0OGUtYWNjYy00MmU5LWJjMDYtMGE3MDI3MzhlMGY0XkEyXkFqcGc@._V1_.jpg", ["Burning Days (2022)","Beyond the Hill (2012)","Frenzy (2015)"]],
  ["Tolga Karaçelik", "nm3796645", "MV5BMTY1M2JmYmItMmI3Mi00MTUyLWEzOWUtNWI4ODBjOGMxMjM2XkEyXkFqcGc@._V1_CR245,1,511,767_.jpg", ["Butterflies (2018)","Ivy (2015)","Toll Booth (2010)"]],
  ["Metin Erksan", "nm0259499", "MV5BYzYyZTY1OWEtNjczMC00ODAzLThlYWItZDMzY2QyNWIwMWMzXkEyXkFqcGc@._V1_.jpg", ["Dry Summer (1963)","Time to Love (1965)","Revenge of the Snakes (1962)"]],
  ["Derviş Zaim", "nm0952077", "", ["Somersault in a Coffin (1996)","Waiting for Heaven (2006)","Dot (2008)"]],
  ["Reha Erdem", "nm0258732", "MV5BMjEzMzc5MTQxNl5BMl5BanBnXkFtZTcwODQ5MTEzNQ@@._V1_.jpg", ["Kosmos (2010)","Times and Winds (2006)","Jîn (2013)"]],
  ["Çağan Irmak", "nm1463981", "MV5BZjg4N2I1YmMtNTU5ZC00ZGZmLTkyMzAtZTY5ZTBiMWQwN2FlXkEyXkFqcGc@._V1_.jpg", ["My Father and My Son (2005)","The Messenger (2008)","Whisper If I Forget (2014)"]],
  ["Semih Kaplanoğlu", "nm0969427", "MV5BMjU3ODIxMjU4M15BMl5BanBnXkFtZTcwMzIxMTIzNA@@._V1_.jpg", ["Honey (2010)","Milk (2008)","Egg (2007)"]],
  ["Atıf Yılmaz", "nm0947998", "MV5BOWZlM2UxYmUtMWE1MC00NTk4LWIyZTMtYjNiMGRkMDQ5MTIwXkEyXkFqcGc@._V1_.jpg", ["The Girl with the Red Scarf (1977)","Mine (1982)","Hope Is a Song (1988)"]],
  ["Lütfi Ömer Akad", "nm0015037", "MV5BNTE0ZWY1ZDktZDZlMi00YmVjLWJkZWItMGM5YTIyNzJjZGI3XkEyXkFqcGc@._V1_.jpg", ["My Licensed Love (1968)","The Bride (1973)","Hit the Whore (1949)"]],
  ["Yavuz Turgul", "nm0877078", "MV5BMDI4Mzc2YTMtYTg3MS00YjZmLTg2NTQtZjNjOGM5NWQ1ZjlkXkEyXkFqcGc@._V1_.jpg", ["The Bandit (1996)","Mr. Muhsin (1987)","Gönül Yarası (2005)"]],
  ["Alice Rohrwacher", "nm3114621", "MV5BMTg4Mzc2MTEwOV5BMl5BanBnXkFtZTgwOTM2NzI4MTE@._V1_.jpg", ["La Chimera (2023)","Happy as Lazzaro (2018)","The Wonders (2014)"]],
  ["Justine Triet", "nm2630323", "MV5BMjI4NTIyNzg1MV5BMl5BanBnXkFtZTgwNDU0MzY5NzM@._V1_.jpg", ["Anatomy of a Fall (2023)","Sibyl (2019)","Age of Panic (2013)"]],
  ["Ryusuke Hamaguchi", "nm3152327", "MV5BNWI5MmVkYjUtYzNjMC00NGMyLWIyMjctOGJiY2YwZDRkYjc5XkEyXkFqcGc@._V1_.jpg", ["Drive My Car (2021)","Wheel of Fortune and Fantasy (2021)","Evil Does Not Exist (2023)"]],
  ["Joachim Trier", "nm1258686", "MV5BMTkxMjcxMDI5OF5BMl5BanBnXkFtZTYwMDYwMzU0._V1_.jpg", ["The Worst Person in the World (2021)","Oslo, August 31st (2011)","Sentimental Value (2025)"]],
  ["Asghar Farhadi", "nm1410815", "MV5BMTM0NDE2Mzg4N15BMl5BanBnXkFtZTcwMDcxMjYyNw@@._V1_.jpg", ["A Separation (2011)","The Salesman (2016)","About Elly (2009)"]],
  ["Mathieu Kassovitz", "nm0440913", "MV5BMzIwMzIzMzE3NF5BMl5BanBnXkFtZTYwNzcwODU1._V1_.jpg", ["La Haine (1995)","Café au lait (1993)","Assassin(s) (1997)"]],
  ["Richard Linklater", "nm0000500", "MV5BMTQ0Mzc2NzY0Ml5BMl5BanBnXkFtZTcwOTI3OTI5MQ@@._V1_.jpg", ["Before Sunrise (1995)","Before Sunset (2004)","Boyhood (2014)"]],
  ["Andrzej Żuławski", "nm0958558", "MV5BMjQyMTcxODExN15BMl5BanBnXkFtZTgwMTM4NTUwODE@._V1_.jpg", ["Possession (1981)","That Most Important Thing: Love (1975)","On the Silver Globe (1988)"]],
  ["Sion Sono", "nm0814469", "MV5BMTUzNjU3MTA2MV5BMl5BanBnXkFtZTgwMDk0NjM2ODE@._V1_.jpg", ["Love Exposure (2008)","Cold Fish (2010)","Suicide Club (2001)"]],
  ["Béla Tarr", "nm0850601", "MV5BZTk0ZTAwOWEtMjllNi00YjY0LTk0ZmYtYzI3ZDYxYjNjZDdmXkEyXkFqcGc@._V1_.jpg", ["Sátántangó (1994)","The Turin Horse (2011)","Werckmeister Harmonies (2000)"]],
  ["Jacques Tati", "nm0004244", "MV5BMTQxOTY4NjQ3M15BMl5BanBnXkFtZTcwMDI0NTU5Ng@@._V1_.jpg", ["Playtime (1967)","Mon Oncle (1958)","Monsieur Hulot's Holiday (1953)"]],
  ["Fritz Lang", "nm0000485", "MV5BNzU2ODY0NzkwNF5BMl5BanBnXkFtZTgwNDI0MTE5MTE@._V1_.jpg", ["M (1931)","Metropolis (1927)","The Big Heat (1953)"]],
  ["Jim Jarmusch", "nm0000464", "MV5BMTc5ODE0MzI5NF5BMl5BanBnXkFtZTgwMzY0MTU4OTE@._V1_.jpg", ["Paterson (2016)","Only Lovers Left Alive (2013)","Stranger Than Paradise (1984)"]],
  ["Paul Thomas Anderson", "nm0000759", "MV5BMTQwNjc5NjY2NV5BMl5BanBnXkFtZTcwNDIxMzg1MQ@@._V1_.jpg", ["Phantom Thread (2017)","There Will Be Blood (2007)","Punch-Drunk Love (2002)"]],
  ["Luca Guadagnino", "nm0345174", "MV5BNjE5MzI5NTcyN15BMl5BanBnXkFtZTcwNDc4MDg1Mw@@._V1_.jpg", ["Call Me by Your Name (2017)","Suspiria (2018)","Challengers (2024)"]],
  ["Todd Haynes", "nm0001331", "MV5BOTQ5Njk0MDU1MF5BMl5BanBnXkFtZTcwMTQ1MzA2MQ@@._V1_.jpg", ["Carol (2015)","Far from Heaven (2002)","May December (2023)"]],
  ["Leos Carax", "nm0136021", "MV5BMTQ5MDM3NDIxOF5BMl5BanBnXkFtZTcwOTEyNzA4Nw@@._V1_.jpg", ["Holy Motors (2012)","The Lovers on the Bridge (1991)","Annette (2021)"]],
  ["Hirokazu Kore-eda", "nm0466153", "MV5BNjc3NDY4MzgzMV5BMl5BanBnXkFtZTcwNDI5NTc1OQ@@._V1_.jpg", ["Shoplifters (2018)","Still Walking (2008)","After Life (1998)"]],
  ["Krzysztof Kieślowski", "nm0001425", "MV5BNzgyMjE0MDk5MF5BMl5BanBnXkFtZTcwNjcwNDg3Mw@@._V1_.jpg", ["Three Colours: Blue (1993)","The Double Life of Véronique (1991)","Dekalog (1989)"]],
  ["Giuseppe Tornatore", "nm0868153", "MV5BMjIwNTY2MTA5MF5BMl5BanBnXkFtZTcwNjY3ODg5Mg@@._V1_.jpg", ["Cinema Paradiso (1988)","Malèna (2000)","The Legend of 1900 (1998)"]],
  ["Michael Haneke", "nm0359734", "MV5BMTgxMjc2NTc5M15BMl5BanBnXkFtZTYwNTMxMjE3._V1_.jpg", ["Caché (2005)","Amour (2012)","The White Ribbon (2009)"]],
  ["Andrey Zvyagintsev", "nm1168657", "MV5BMTY0ODUwODU0MV5BMl5BanBnXkFtZTgwOTU2OTQ0MjI@._V1_.jpg", ["Leviathan (2014)","Loveless (2017)","The Return (2003)"]],
  ["Maren Ade", "nm0011752", "MV5BMTA0Njg0MDE0MDheQTJeQWpwZ15BbWU4MDMzOTgwOTgx._V1_.jpg", ["Toni Erdmann (2016)","Everyone Else (2009)","The Forest for the Trees (2003)"]],
  ["Julia Ducournau", "nm4469445", "MV5BMTAxNjgzOTg1NzZeQTJeQWpwZ15BbWU4MDA4MTY1MzEy._V1_.jpg", ["Raw (2016)","Titane (2021)","Alpha (2025)"]],
];

export const DIRECTORS: Director[] = DIRECTOR_ROWS.map(([name, imdbId, photo, knownFor]) => ({
  name,
  imdbId,
  photo: photo ? `https://m.media-amazon.com/images/M/${photo}` : undefined,
  knownFor,
}));

const directorKey = (name: string) =>
  foldLetters(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const DIRECTOR_INDEX = new Map(DIRECTORS.map((d) => [directorKey(d.name), d]));

/** Catalog director by (accent- and case-insensitive) name. */
export function directorByName(name: string): Director | undefined {
  return DIRECTOR_INDEX.get(directorKey(name));
}
