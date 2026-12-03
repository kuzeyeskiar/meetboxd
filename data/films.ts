import type { Film, GenreId } from "@/lib/types";

/**
 * Built-in catalog: 86 iconic films with real IMDb ids and poster art.
 *
 * - Posters are IMDb's own key art on the Amazon image CDN (m.media-amazon.com),
 *   matched title + year against IMDb's suggestion index and checked for a
 *   200 response by `npm run verify:images`.
 * - `imdbRating` is a snapshot of the IMDb user rating (it drifts by ±0.1).
 *
 * The catalog powers offline search, enriches live IMDb/TMDB results and is
 * what the seed profiles are built from.
 */
type Row = [
  id: string,
  title: string,
  year: number,
  director: string,
  genres: GenreId[],
  runtime: number,
  country: string,
  imdbId: string,
  imdbRating: number,
  /** Path on m.media-amazon.com/images/M/ */
  poster: string,
];

const AMAZON = "https://m.media-amazon.com/images/M/";

const ROWS: Row[] = [
  ["in-the-mood-for-love", "In the Mood for Love", 2000, "Wong Kar-wai", ["romance", "drama"], 98, "Hong Kong", "tt0118694", 8.1, "MV5BN2Q4NjllMDgtOTk2Zi00YzM1LWJmOTMtNmRiZDgyZGJmMjQzXkEyXkFqcGc@._V1_.jpg"],
  ["chungking-express", "Chungking Express", 1994, "Wong Kar-wai", ["romance", "comedy", "drama"], 102, "Hong Kong", "tt0109424", 8.0, "MV5BNDQ4ZmYxODctZDVlZC00OTcxLWJjOGItZjRlMzk4MDA1Yjg1XkEyXkFqcGc@._V1_.jpg"],
  ["fallen-angels", "Fallen Angels", 1995, "Wong Kar-wai", ["crime", "romance"], 99, "Hong Kong", "tt0112913", 7.6, "MV5BNDI1MThjODYtZjQyZi00ZWU0LWI4OTItODlhN2ZjYzI3ODAwXkEyXkFqcGc@._V1_.jpg"],
  ["paris-texas", "Paris, Texas", 1984, "Wim Wenders", ["drama"], 147, "West Germany", "tt0087884", 8.1, "MV5BYWY5YzE4YmUtZWFhMS00YjYxLWI5ZGUtNDEyNmMzNDVjMGEwXkEyXkFqcGc@._V1_.jpg"],
  ["wings-of-desire", "Wings of Desire", 1987, "Wim Wenders", ["fantasy", "romance", "drama"], 128, "West Germany", "tt0093191", 8.0, "MV5BYTUwY2EyMDktMGI0Ny00MDNlLWE0ODMtZWIwOGNhNmY1OWIwXkEyXkFqcGc@._V1_.jpg"],
  ["stalker", "Stalker", 1979, "Andrei Tarkovsky", ["scifi", "drama"], 162, "USSR", "tt0079944", 8.0, "MV5BMDIzMDRiYjgtM2U1Yy00MjlhLTliODMtM2E5NDI5Njc3YmZkXkEyXkFqcGc@._V1_.jpg"],
  ["solaris", "Solaris", 1972, "Andrei Tarkovsky", ["scifi", "drama"], 167, "USSR", "tt0069293", 8.0, "MV5BMzE0MWZjZGEtMTBiNC00Mjk4LTkxN2UtNmNhNjdmNzUyYzJhXkEyXkFqcGc@._V1_.jpg"],
  ["mirror", "Mirror", 1975, "Andrei Tarkovsky", ["drama", "experimental"], 107, "USSR", "tt0072443", 8.0, "MV5BNjRhNzYxODAtOTFmMS00N2MxLWE0NGMtM2VkZGY5MTYwYTZlXkEyXkFqcGc@._V1_.jpg"],
  ["persona", "Persona", 1966, "Ingmar Bergman", ["drama", "experimental"], 85, "Sweden", "tt0060827", 8.1, "MV5BYTRhNzkzMDktZDNlNi00MDIwLWFiNjAtNTlmYjZjYWZlMTEzXkEyXkFqcGc@._V1_.jpg"],
  ["the-seventh-seal", "The Seventh Seal", 1957, "Ingmar Bergman", ["drama", "fantasy"], 96, "Sweden", "tt0050976", 8.1, "MV5BZDlmYTkzOWUtODQ0MS00MmM4LWE3ZjMtYTEwNGUwMmJkYzIxXkEyXkFqcGc@._V1_.jpg"],
  ["breathless", "Breathless", 1960, "Jean-Luc Godard", ["crime", "drama"], 90, "France", "tt0053472", 7.7, "MV5BZGI5MWNjYmEtNzUxZC00YTI3LWE5MzctZTdhYjJkMGMxYzI3XkEyXkFqcGc@._V1_.jpg"],
  ["pierrot-le-fou", "Pierrot le Fou", 1965, "Jean-Luc Godard", ["crime", "romance"], 110, "France", "tt0059592", 7.5, "MV5BMTQ0OTc4MDcxMl5BMl5BanBnXkFtZTgwNjIzMjA0NzE@._V1_.jpg"],
  ["contempt", "Contempt", 1963, "Jean-Luc Godard", ["drama", "romance"], 103, "France", "tt0057345", 7.5, "MV5BMjJlMzdmNGQtMTMxZi00ZTE0LWIxNWYtYmE3NTZlYWQwNmExXkEyXkFqcGc@._V1_.jpg"],
  ["the-400-blows", "The 400 Blows", 1959, "François Truffaut", ["drama"], 99, "France", "tt0053198", 8.1, "MV5BOTU3YTM0YzQtMmFlOS00OTIxLWFmZjctMDJkOGQxNTVhODM3XkEyXkFqcGc@._V1_.jpg"],
  ["jules-and-jim", "Jules and Jim", 1962, "François Truffaut", ["romance", "drama"], 105, "France", "tt0055032", 7.7, "MV5BM2Y0NmFlMmUtOTgwOC00MjVlLTk3NGEtZWNmYWZlMmI3ODBlXkEyXkFqcGc@._V1_.jpg"],
  ["cleo-from-5-to-7", "Cléo from 5 to 7", 1962, "Agnès Varda", ["drama"], 90, "France", "tt0055852", 7.8, "MV5BYjVhMzAyY2YtMmNmMS00YzQ0LTllM2EtNWJjNDhiODNmNjBjXkEyXkFqcGc@._V1_.jpg"],
  ["the-umbrellas-of-cherbourg", "The Umbrellas of Cherbourg", 1964, "Jacques Demy", ["musical", "romance"], 91, "France", "tt0058450", 7.8, "MV5BYjMzMDRhZDQtOTY2Yi00NjZiLWE3ODYtMmI5MjFlMmQyMzQ4XkEyXkFqcGc@._V1_.jpg"],
  ["portrait-of-a-lady-on-fire", "Portrait of a Lady on Fire", 2019, "Céline Sciamma", ["romance", "drama"], 122, "France", "tt8613070", 8.1, "MV5BZjJlYWJlYmMtNjMyMS00ZDgxLTlmNjAtOTJhMzBiZWM5N2VmXkEyXkFqcGc@._V1_.jpg"],
  ["beau-travail", "Beau Travail", 1999, "Claire Denis", ["drama"], 92, "France", "tt0209933", 7.3, "MV5BZTY3ODQ4ZjItMzAxMy00MjgxLThhY2MtNDY2NzFhZWJkMjcyXkEyXkFqcGc@._V1_.jpg"],
  ["amelie", "Amélie", 2001, "Jean-Pierre Jeunet", ["romance", "comedy"], 122, "France", "tt0211915", 8.3, "MV5BOTNmYzY0MWQtZGZmNy00Y2Y4LWFmMDQtMTZjYTdiYzEwZGQ2XkEyXkFqcGc@._V1_.jpg"],
  ["jeanne-dielman", "Jeanne Dielman, 23 quai du Commerce, 1080 Bruxelles", 1975, "Chantal Akerman", ["drama", "experimental"], 202, "Belgium", "tt0073198", 7.5, "MV5BMDNlYWVhYjctNTIzNi00NGJhLWFmNzYtZTVmOWUxNmYwM2IyXkEyXkFqcGc@._V1_.jpg"],
  ["vertigo", "Vertigo", 1958, "Alfred Hitchcock", ["mystery", "thriller", "romance"], 128, "USA", "tt0052357", 8.2, "MV5BNzEyZTUxMWItMGVhYy00Y2NlLTljYTMtYzBmMzI1YmUyMDBkXkEyXkFqcGc@._V1_.jpg"],
  ["rear-window", "Rear Window", 1954, "Alfred Hitchcock", ["mystery", "thriller"], 112, "USA", "tt0047396", 8.5, "MV5BODZhOWI1ODgtMzdiOS00YjNkLTgwOGUtYmIyZDg5ZmQwMzQ1XkEyXkFqcGc@._V1_.jpg"],
  ["psycho", "Psycho", 1960, "Alfred Hitchcock", ["horror", "thriller"], 109, "USA", "tt0054215", 8.5, "MV5BYjZhMzFiZjItODA3ZC00MmRhLWIzMGYtMmVjOWUwYTA3MTRjXkEyXkFqcGc@._V1_.jpg"],
  ["sunset-boulevard", "Sunset Boulevard", 1950, "Billy Wilder", ["drama"], 110, "USA", "tt0043014", 8.4, "MV5BMTU0NTkyNzYwMF5BMl5BanBnXkFtZTgwMDU0NDk5MTI@._V1_.jpg"],
  ["casablanca", "Casablanca", 1942, "Michael Curtiz", ["romance", "drama", "war"], 102, "USA", "tt0034583", 8.5, "MV5BNWEzN2U1YTYtYTQyMS00NTVkLWE2NGQtZWFlMmM0MDNjMmRiXkEyXkFqcGc@._V1_.jpg"],
  ["singin-in-the-rain", "Singin' in the Rain", 1952, "Stanley Donen & Gene Kelly", ["musical", "comedy", "romance"], 103, "USA", "tt0045152", 8.3, "MV5BMGQzZDFjZWUtZDU4ZS00ZjM3LTgyYmItYjA3YmIwYzRkZWY3XkEyXkFqcGc@._V1_.jpg"],
  ["the-red-shoes", "The Red Shoes", 1948, "Michael Powell & Emeric Pressburger", ["musical", "drama", "romance"], 133, "UK", "tt0040725", 8.1, "MV5BMjRjMzAxMmMtMTkzNS00ZGIyLTgzM2UtODgyYjI5NGEwZDhjXkEyXkFqcGc@._V1_.jpg"],
  ["nosferatu", "Nosferatu", 1922, "F. W. Murnau", ["horror"], 94, "Germany", "tt0013442", 7.8, "MV5BNmU0YjQ5OTUtZGJiYS00MWY0LTkxYjYtODEyZGJmYjhkNWIxXkEyXkFqcGc@._V1_.jpg"],
  ["la-dolce-vita", "La Dolce Vita", 1960, "Federico Fellini", ["drama"], 174, "Italy", "tt0053779", 8.0, "MV5BMTkxMjQ4NzU5N15BMl5BanBnXkFtZTgwMTkwODkzMTE@._V1_.jpg"],
  ["8-and-a-half", "8½", 1963, "Federico Fellini", ["drama", "experimental"], 138, "Italy", "tt0056801", 8.0, "MV5BNmI4YWJlYzAtNGU5MS00NTljLThhN2QtNzMwMWM4NTA0ODNlXkEyXkFqcGc@._V1_.jpg"],
  ["once-upon-a-time-in-the-west", "Once Upon a Time in the West", 1968, "Sergio Leone", ["western"], 166, "Italy", "tt0064116", 8.5, "MV5BZjYyNGY1MDEtN2I1MC00MGVhLTljZTYtODQ1NzQ0ODc2NzZlXkEyXkFqcGc@._V1_.jpg"],
  ["suspiria", "Suspiria", 1977, "Dario Argento", ["horror"], 99, "Italy", "tt0076786", 7.3, "MV5BZGIyYmI3ZjMtODI3ZC00NGQwLTk3ZGUtYWU4MDE3MzI3ZTk1XkEyXkFqcGc@._V1_.jpg"],
  ["2001-a-space-odyssey", "2001: A Space Odyssey", 1968, "Stanley Kubrick", ["scifi"], 149, "UK", "tt0062622", 8.3, "MV5BNjU0NDFkMTQtZWY5OS00MmZhLTg3Y2QtZmJhMzMzMWYyYjc2XkEyXkFqcGc@._V1_.jpg"],
  ["the-shining", "The Shining", 1980, "Stanley Kubrick", ["horror"], 144, "UK", "tt0081505", 8.4, "MV5BNmM5ZThhY2ItOGRjOS00NzZiLWEwYTItNDgyMjFkOTgxMmRiXkEyXkFqcGc@._V1_.jpg"],
  ["barry-lyndon", "Barry Lyndon", 1975, "Stanley Kubrick", ["drama", "war"], 185, "UK", "tt0072684", 8.1, "MV5BNmM2MGQ5Y2UtYzA3ZC00ZDJlLTkwNDYtMjBmZGExZDJiN2RlXkEyXkFqcGc@._V1_.jpg"],
  ["blade-runner", "Blade Runner", 1982, "Ridley Scott", ["scifi", "thriller"], 117, "USA", "tt0083658", 8.1, "MV5BOWQ4YTBmNTQtMDYxMC00NGFjLTkwOGQtNzdhNmY1Nzc1MzUxXkEyXkFqcGc@._V1_.jpg"],
  ["alien", "Alien", 1979, "Ridley Scott", ["scifi", "horror"], 117, "USA", "tt0078748", 8.5, "MV5BN2NhMDk2MmEtZDQzOC00MmY5LThhYzAtMDdjZGFjOGZjMjdjXkEyXkFqcGc@._V1_.jpg"],
  ["arrival", "Arrival", 2016, "Denis Villeneuve", ["scifi", "drama"], 116, "USA", "tt2543164", 7.9, "MV5BMTExMzU0ODcxNDheQTJeQWpwZ15BbWU4MDE1OTI4MzAy._V1_.jpg"],
  ["blade-runner-2049", "Blade Runner 2049", 2017, "Denis Villeneuve", ["scifi"], 164, "USA", "tt1856101", 8.0, "MV5BNzA1Njg4NzYxOV5BMl5BanBnXkFtZTgwODk5NjU3MzI@._V1_.jpg"],
  ["under-the-skin", "Under the Skin", 2013, "Jonathan Glazer", ["scifi", "horror", "experimental"], 108, "UK", "tt1441395", 6.3, "MV5BMTU1MDEwMDg4Nl5BMl5BanBnXkFtZTgwOTk3NTcxMTE@._V1_.jpg"],
  ["annihilation", "Annihilation", 2018, "Alex Garland", ["scifi", "horror"], 115, "USA", "tt2798920", 6.8, "MV5BMTk2Mjc2NzYxNl5BMl5BanBnXkFtZTgwMTA2OTA1NDM@._V1_.jpg"],
  ["the-matrix", "The Matrix", 1999, "Lana & Lilly Wachowski", ["scifi", "thriller"], 136, "USA", "tt0133093", 8.7, "MV5BN2NmN2VhMTQtMDNiOS00NDlhLTliMjgtODE2ZTY0ODQyNDRhXkEyXkFqcGc@._V1_.jpg"],
  ["eternal-sunshine", "Eternal Sunshine of the Spotless Mind", 2004, "Michel Gondry", ["romance", "scifi"], 108, "USA", "tt0338013", 8.3, "MV5BMTY4NzcwODg3Nl5BMl5BanBnXkFtZTcwNTEwOTMyMw@@._V1_.jpg"],
  ["ghost-in-the-shell", "Ghost in the Shell", 1995, "Mamoru Oshii", ["animation", "scifi"], 83, "Japan", "tt0113568", 7.9, "MV5BNzljMjA3MTQtMjM1OS00OGJjLWJiYzctZDRiMTk1NWI5YzQ5XkEyXkFqcGc@._V1_.jpg"],
  ["akira", "Akira", 1988, "Katsuhiro Otomo", ["animation", "scifi"], 124, "Japan", "tt0094625", 8.0, "MV5BNzlhZGRmZGEtM2ZjNC00MWRmLTk0MDctYzU1NzAzODIxYzEyXkEyXkFqcGc@._V1_.jpg"],
  ["perfect-blue", "Perfect Blue", 1997, "Satoshi Kon", ["animation", "thriller", "horror"], 81, "Japan", "tt0156887", 8.0, "MV5BYjkyZjY1OWItNjYyNC00ZjlhLTgwOTAtMGNiYTFmYTNmZDI3XkEyXkFqcGc@._V1_.jpg"],
  ["millennium-actress", "Millennium Actress", 2001, "Satoshi Kon", ["animation", "romance", "drama"], 87, "Japan", "tt0291350", 7.8, "MV5BZjcwZDFlMTgtN2Q1Ny00MTgxLTk5OGItNTllMDg3MjE0NjZlXkEyXkFqcGc@._V1_.jpg"],
  ["spirited-away", "Spirited Away", 2001, "Hayao Miyazaki", ["animation", "fantasy"], 125, "Japan", "tt0245429", 8.6, "MV5BNTEyNmEwOWUtYzkyOC00ZTQ4LTllZmUtMjk0Y2YwOGUzYjRiXkEyXkFqcGc@._V1_.jpg"],
  ["princess-mononoke", "Princess Mononoke", 1997, "Hayao Miyazaki", ["animation", "fantasy"], 134, "Japan", "tt0119698", 8.3, "MV5BZTcyN2Y0MDYtMGI1NC00MWQ1LWFhZGMtN2U4NTcxZGYyNjljXkEyXkFqcGc@._V1_.jpg"],
  ["my-neighbor-totoro", "My Neighbor Totoro", 1988, "Hayao Miyazaki", ["animation", "fantasy"], 86, "Japan", "tt0096283", 8.1, "MV5BYWM3MDE3YjEtMzIzZC00ODE5LTgxNTItNmUyMTBkM2M2NmNiXkEyXkFqcGc@._V1_.jpg"],
  ["your-name", "Your Name.", 2016, "Makoto Shinkai", ["animation", "romance", "fantasy"], 106, "Japan", "tt5311514", 8.4, "MV5BMjI1ODZkYTgtYTY3Yy00ZTJkLWFkOTgtZDUyYWM4MzQwNjk0XkEyXkFqcGc@._V1_.jpg"],
  ["tokyo-story", "Tokyo Story", 1953, "Yasujirō Ozu", ["drama"], 136, "Japan", "tt0046438", 8.1, "MV5BODdkNzcxZjItMDU2Yy00Y2JlLWFkYTQtNzIwM2Q4MWU5MTU2XkEyXkFqcGc@._V1_.jpg"],
  ["seven-samurai", "Seven Samurai", 1954, "Akira Kurosawa", ["drama", "war"], 207, "Japan", "tt0047478", 8.6, "MV5BZjliMWExOTMtZDQ3ZS00NWU3LWIyN2EtMjllNzk3ZTNlYzg4XkEyXkFqcGc@._V1_.jpg"],
  ["rashomon", "Rashomon", 1950, "Akira Kurosawa", ["crime", "mystery"], 88, "Japan", "tt0042876", 8.2, "MV5BMTk1MDU5MjQ5NF5BMl5BanBnXkFtZTgwMDM2OTE4MzE@._V1_.jpg"],
  ["tampopo", "Tampopo", 1985, "Juzo Itami", ["comedy"], 114, "Japan", "tt0092048", 7.8, "MV5BYzMyYTE1YjMtMjExMy00YjU3LTg1MGMtODNiNWQwNjRiNThjXkEyXkFqcGc@._V1_.jpg"],
  ["cure", "Cure", 1997, "Kiyoshi Kurosawa", ["horror", "crime"], 111, "Japan", "tt0123948", 7.4, "MV5BNDcyMTRiMWQtMjA4MS00OTk3LTkxYmMtMjI4ODAyNGVlZTU0XkEyXkFqcGc@._V1_.jpg"],
  ["ring", "Ring", 1998, "Hideo Nakata", ["horror", "mystery"], 96, "Japan", "tt0178868", 7.2, "MV5BZTI3ZjZlN2MtYWI1Zi00YTc3LWI4ZDQtZTdkNTBiNzVhMjY4XkEyXkFqcGc@._V1_.jpg"],
  ["parasite", "Parasite", 2019, "Bong Joon-ho", ["thriller", "comedy", "drama"], 132, "South Korea", "tt6751668", 8.5, "MV5BYjk1Y2U4MjQtY2ZiNS00OWQyLWI3MmYtZWUwNmRjYWRiNWNhXkEyXkFqcGc@._V1_.jpg"],
  ["memories-of-murder", "Memories of Murder", 2003, "Bong Joon-ho", ["crime", "mystery"], 131, "South Korea", "tt0353969", 8.1, "MV5BYmRjOWE5NmMtYTdkYS00ODFlLWJiMTMtYzE2NDZlZjlkZDQ0XkEyXkFqcGc@._V1_.jpg"],
  ["oldboy", "Oldboy", 2003, "Park Chan-wook", ["thriller", "mystery"], 120, "South Korea", "tt0364569", 8.3, "MV5BMTAwNzNjYWItZmI0Ni00ZTcyLWIwNWMtZjlmNGMxZTEyYTJmXkEyXkFqcGc@._V1_.jpg"],
  ["the-handmaiden", "The Handmaiden", 2016, "Park Chan-wook", ["romance", "thriller"], 145, "South Korea", "tt4016934", 8.1, "MV5BOTllZDI1OGItOGUxNS00OGZhLWIzMjAtYzllZTY1YTA0ZmYwXkEyXkFqcGc@._V1_.jpg"],
  ["burning", "Burning", 2018, "Lee Chang-dong", ["mystery", "drama"], 148, "South Korea", "tt7282468", 7.5, "MV5BZWU3YzgzMTgtOTIwYi00MmNkLWExYWEtZTEyOTAzYzEwM2Q2XkEyXkFqcGc@._V1_.jpg"],
  ["a-brighter-summer-day", "A Brighter Summer Day", 1991, "Edward Yang", ["drama", "crime"], 237, "Taiwan", "tt0101985", 8.4, "MV5BMGRkNGQwOTktNWQxOS00ZDRjLThmODktNWY4NThjNDU2MjM5XkEyXkFqcGc@._V1_.jpg"],
  ["yi-yi", "Yi Yi", 2000, "Edward Yang", ["drama"], 173, "Taiwan", "tt0244316", 8.1, "MV5BMWQ3NmI4YTgtN2U0Yy00M2E1LWI0ZTMtMDNhMjMxMDk1Mjk2XkEyXkFqcGc@._V1_.jpg"],
  ["close-up", "Close-Up", 1990, "Abbas Kiarostami", ["documentary", "drama"], 98, "Iran", "tt0100234", 8.2, "MV5BOTNlNWFiNTAtZTMxYS00NzgxLTlmOGYtZjY4NWVlNDlmZDJlXkEyXkFqcGc@._V1_.jpg"],
  ["winter-sleep", "Winter Sleep", 2014, "Nuri Bilge Ceylan", ["drama"], 196, "Türkiye", "tt2758880", 8.0, "MV5BNTU1NTY2Mzg5M15BMl5BanBnXkFtZTgwNDcwNjM5MTE@._V1_.jpg"],
  ["once-upon-a-time-in-anatolia", "Once Upon a Time in Anatolia", 2011, "Nuri Bilge Ceylan", ["crime", "drama"], 157, "Türkiye", "tt1827487", 7.8, "MV5BMzg3OTMyODQ1M15BMl5BanBnXkFtZTcwNjMwMTEwNw@@._V1_.jpg"],
  ["hereditary", "Hereditary", 2018, "Ari Aster", ["horror"], 127, "USA", "tt7784604", 7.3, "MV5BNTEyZGQwODctYWJjZi00NjFmLTg3YmEtMzlhNjljOGZhMWMyXkEyXkFqcGc@._V1_.jpg"],
  ["midsommar", "Midsommar", 2019, "Ari Aster", ["horror"], 148, "USA", "tt8772262", 7.1, "MV5BMzQxNzQzOTQwM15BMl5BanBnXkFtZTgwMDQ2NTcwODM@._V1_.jpg"],
  ["the-witch", "The Witch", 2015, "Robert Eggers", ["horror", "fantasy"], 92, "USA", "tt4263482", 6.9, "MV5BMTUyNzkwMzAxOF5BMl5BanBnXkFtZTgwMzc1OTk1NjE@._V1_.jpg"],
  ["the-lighthouse", "The Lighthouse", 2019, "Robert Eggers", ["horror", "fantasy"], 109, "USA", "tt7984734", 7.4, "MV5BMTI4MjFhMjAtNmQxYi00N2IxLWJjMGEtYWY1YmU3OTQ0Zjk3XkEyXkFqcGc@._V1_.jpg"],
  ["the-thing", "The Thing", 1982, "John Carpenter", ["horror", "scifi"], 109, "USA", "tt0084787", 8.2, "MV5BYTA3NDU5MWEtNTk4Yy00ZDNkLThmZTQtMjU3ZGVhYzAyMzU4XkEyXkFqcGc@._V1_.jpg"],
  ["halloween", "Halloween", 1978, "John Carpenter", ["horror"], 91, "USA", "tt0077651", 7.7, "MV5BMzZiNTdiYTgtYjNkMS00MmJmLWEwZGQtNmY0NGJkMGE0YmYzXkEyXkFqcGc@._V1_.jpg"],
  ["mulholland-drive", "Mulholland Drive", 2001, "David Lynch", ["mystery", "thriller"], 147, "USA", "tt0166924", 7.9, "MV5BNjliY2UwMjQtYjVlNi00NzExLTg1MDMtMjE2OTYwYjI0NTcxXkEyXkFqcGc@._V1_.jpg"],
  ["blue-velvet", "Blue Velvet", 1986, "David Lynch", ["mystery", "thriller"], 120, "USA", "tt0090756", 7.7, "MV5BNzkwZGUyYjQtM2QyOC00MTBjLWE0NGYtMTZmOGM5MjI0Mzg0XkEyXkFqcGc@._V1_.jpg"],
  ["moonlight", "Moonlight", 2016, "Barry Jenkins", ["drama", "romance"], 111, "USA", "tt4975722", 7.4, "MV5BNzQxNTIyODAxMV5BMl5BanBnXkFtZTgwNzQyMDA3OTE@._V1_.jpg"],
  ["everything-everywhere-all-at-once", "Everything Everywhere All at Once", 2022, "Daniel Kwan & Daniel Scheinert", ["scifi", "comedy"], 139, "USA", "tt6710474", 7.8, "MV5BOWNmMzAzZmQtNDQ1NC00Nzk5LTkyMmUtNGI2N2NkOWM4MzEyXkEyXkFqcGc@._V1_.jpg"],
  ["past-lives", "Past Lives", 2023, "Celine Song", ["romance", "drama"], 106, "USA", "tt13238346", 7.8, "MV5BYjQyMTNhNjUtN2VmYy00NWRhLTkwOTctMGVmNTBmNDIxYjZhXkEyXkFqcGc@._V1_.jpg"],
  ["aftersun", "Aftersun", 2022, "Charlotte Wells", ["drama"], 101, "UK", "tt19770238", 7.6, "MV5BZWU5Y2MyZjQtNGVjYi00ZDRkLTk1MGYtYmNlMzI0MTFmNDU2XkEyXkFqcGc@._V1_.jpg"],
  ["lady-bird", "Lady Bird", 2017, "Greta Gerwig", ["comedy", "drama"], 94, "USA", "tt4925292", 7.4, "MV5BNjk5MzcyOWQtNzE1Mi00NzdmLTlkM2QtOTdjZThhMDc2Y2NjXkEyXkFqcGc@._V1_.jpg"],
  ["uncut-gems", "Uncut Gems", 2019, "Josh & Benny Safdie", ["crime", "thriller"], 135, "USA", "tt5727208", 7.4, "MV5BNmI0YjA5NjItYzExYi00NzkxLTkxNDctNGJjYTZhM2M0NDQ0XkEyXkFqcGc@._V1_.jpg"],
  ["the-green-knight", "The Green Knight", 2021, "David Lowery", ["fantasy"], 130, "USA", "tt9243804", 6.6, "MV5BNjRjNmU1M2ItNDU4Ni00ZGY2LTlmNzItY2MxYmY3OTllZjMwXkEyXkFqcGc@._V1_.jpg"],
  ["lost-in-translation", "Lost in Translation", 2003, "Sofia Coppola", ["romance", "comedy", "drama"], 102, "USA", "tt0335266", 7.7, "MV5BMTUxMzk0NDg1MV5BMl5BanBnXkFtZTgwNDg0NjkxMDI@._V1_.jpg"],
  ["the-grand-budapest-hotel", "The Grand Budapest Hotel", 2014, "Wes Anderson", ["comedy"], 99, "USA", "tt2278388", 8.1, "MV5BMzM5NjUxOTEyMl5BMl5BanBnXkFtZTgwNjEyMDM0MDE@._V1_.jpg"],
  ["stop-making-sense", "Stop Making Sense", 1984, "Jonathan Demme", ["documentary", "musical"], 88, "USA", "tt0088178", 8.6, "MV5BOTY2Y2EzMTctYTZiMC00YzEzLWIwMDItODQyYWUyY2U2MTk4XkEyXkFqcGc@._V1_.jpg"],
];

/**
 * 16:9 frames from each film's official trailer (IMDb video thumbnails,
 * 1920×1080 on the same CDN), hand-picked to be clean scene frames: no title
 * cards, promo graphics or burned-in subtitles. Used for the NOW SCREENING
 * strip and other widescreen slots.
 */
const STILLS: Record<string, string> = {
  "in-the-mood-for-love": "MV5BNGIyMGQ4NjMtNDQ5My00ZGIyLWExMjAtODY2OGQzNmIwYzk3XkEyXkFqcGdeQVRoaXJkUGFydHlJbmdlc3Rpb25Xb3JrZmxvdw@@._V1_.jpg",
  "chungking-express": "MV5BYzAwMGQ4YmQtMWVlMy00ZjE4LTllYzAtMDI5MDg2YTI4ZGUzXkEyXkFqcGdeQWFsZWxvZw@@._V1_.jpg",
  "mirror": "MV5BNjA1NmM4NTMtYWFmMC00OTQ5LTkzZjItMzVkMTcwZmI1MDQ2XkEyXkFqcGdeQWxiaWFtb250._V1_.jpg",
  "persona": "MV5BZTIxNjBiZGYtNWE4MC00MThhLWE1ZGItMDIyMzA2MTYxNzM1XkEyXkFqcGdeQTNwaW5nZXN0._V1_.jpg",
  "portrait-of-a-lady-on-fire": "MV5BNzlhZDg4YjUtMGMxMS00YzgzLWE4ZWMtNmUwYjc5NzlmYTA4XkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "beau-travail": "MV5BMWE4ZDgxZDQtMTU4MC00ZDg0LWFhZDgtMDc1YTg1OTU1MWI4XkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "jeanne-dielman": "MV5BODc3ZGI4ODItM2VmZC00NzllLWE4NmYtMDBjYzM4MjI5NjJjXkEyXkFqcGdeQVRoaXJkUGFydHlJbmdlc3Rpb25Xb3JrZmxvdw@@._V1_.jpg",
  "cleo-from-5-to-7": "MV5BZDlhYTJmYTItYTQ3OC00MTkwLThhYjMtNWMyZmYzZjM1MzFmXkEyXkFqcGdeQXRodW1ibmFpbC1pbml0aWFsaXplcg@@._V1_.jpg",
  "sunset-boulevard": "MV5BMWJmYTM4M2EtZGU3YS00YWM2LTkyNTktYTg3MDhkMDVhMjQ2XkEyXkFqcGdeQWRpZWdtb25n._V1_.jpg",
  "casablanca": "MV5BMjM1NTU0ZmMtNzJkOC00M2RkLWI1NzEtMzllZTVhMmNkYmJiXkEyXkFqcGdeQTNwaW5nZXN0._V1_.jpg",
  "2001-a-space-odyssey": "MV5BMTQ1Njc3ODU0Ml5BMl5BanBnXkFtZTgwNDU2MDMyMzE@._V1_.jpg",
  "the-shining": "MV5BN2NmM2ZlMmMtN2Q0MS00N2FkLWE4NzUtMzljNTIyNGJjNmE0XkEyXkFqcGdeQTNwaW5nZXN0._V1_.jpg",
  "alien": "MV5BMTc4OTYzNjc2MV5BMl5BanBnXkFtZTgwNDA2MzIzMzE@._V1_.jpg",
  "arrival": "MV5BNzA4Mzg5OTY5Nl5BMl5BanBnXkFtZTgwMDk4ODg0MDI@._V1_.jpg",
  "annihilation": "MV5BY2UwZGVmM2QtMWRjYi00MjI3LWE1ZmItMmYzYmQxYzNhNWFlXkEyXkFqcGdeQXVyNjMwMzc3MjE@._V1_.jpg",
  "the-matrix": "MV5BNDQ4NTRmN2ItYjgzMS00MzY3LWEwNmYtYmE2ODllZDdhNGI1XkEyXkFqcGdeQXdvbmtpbQ@@._V1_.jpg",
  "ghost-in-the-shell": "MV5BM2NlNGNiZmItODFjNS00ZWIyLThiOTQtZDY5M2I1NzRiZDkxXkEyXkFqcGdeQWxiaWFtb250._V1_.jpg",
  "akira": "MV5BNWJkYjdkMmYtOGE5MC00NDM0LWEwMmMtNmUzNTQ1MTU0ZjZjXkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "perfect-blue": "MV5BZjViYzQxODktZjQ2MS00MmI1LTllZDItNmVlZTI3MjUyMDdhXkEyXkFqcGdeQXNvbG5vbXM@._V1_.jpg",
  "your-name": "MV5BMTQ2YWY1MzgtOTIyNi00YTE0LTkyNGYtOWUzYzM1ZDFkM2M2XkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "seven-samurai": "MV5BYTA0ZjczYTctNDUwYi00MmM5LWE4YjAtODI5NWRiMzFhNjFhXkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "parasite": "MV5BZmYxYmQ4NDUtMjVhNi00YmU3LWFiMWQtZjE4ZDQ2YmE0ZDcyXkEyXkFqcGdeQXRzdGFzaWVr._V1_.jpg",
  "memories-of-murder": "MV5BY2I2OTc3MTMtMmM1MC00YzZiLWE5ODktYmI1NGM4ZGRjZDJmXkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "oldboy": "MV5BODc0ZmZlZTYtNTNjMS00ZGQyLThkNGYtMWFiMjhhZDlmOGJhXkEyXkFqcGdeQWthc2hpa2F4._V1_.jpg",
  "a-brighter-summer-day": "MV5BNDZhNjdjOGMtNzgzZC00Y2RmLWE1MTctYmJjZmZmMzgwZTE4XkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
  "hereditary": "MV5BNDczMzExY2ItNmM2OC00MjFlLThlNWYtYWFhYjdlYzk1YTJkXkEyXkFqcGdeQXRodW1ibmFpbC1pbml0aWFsaXplcg@@._V1_.jpg",
  "midsommar": "MV5BNzgxZmVmNjctOWFhMy00ZjIwLTk0MTgtYzYwM2E5YzdhMTA4XkEyXkFqcGdeQW1yb3NzZXI@._V1_.jpg",
  "the-witch": "MV5BMzIxMjYxNDA2OV5BMl5BanBnXkFtZTgwODYyMzk2NzE@._V1_.jpg",
  "the-thing": "MV5BYTEzYTg0NjItODVkZS00ZGM1LTkzMDYtMjEwMTMyNDFkNjk0XkEyXkFqcGdeQWFsZWxvZw@@._V1_.jpg",
  "moonlight": "MV5BMTgwMjUxNDI1M15BMl5BanBnXkFtZTgwNzYyMDA3OTE@._V1_.jpg",
  "everything-everywhere-all-at-once": "MV5BZjM0MDFmZDctNmFjMi00MzM2LWJlYmItMzk2MTJlZDI1ZGRkXkEyXkFqcGdeQXZ3ZXNsZXk@._V1_.jpg",
  "past-lives": "MV5BYzY5OWI4YmYtM2JiMy00MmEzLThhYTYtZjI0NzQ4NDg3NmYzXkEyXkFqcGdeQVRoaXJkUGFydHlJbmdlc3Rpb25Xb3JrZmxvdw@@._V1_.jpg",
  "aftersun": "MV5BYjYwNDNjNGItZWQyYi00ZDZmLWExNWUtNTZjOWZhZWZhYjlhXkEyXkFqcGdeQWRpZWdtb25n._V1_.jpg",
  "uncut-gems": "MV5BYzQ3NzdkNjYtMTI2NC00MWIxLTgyMDQtZDIxYWU4MmVlODZmXkEyXkFqcGdeQVRoaXJkUGFydHlJbmdlc3Rpb25Xb3JrZmxvdw@@._V1_.jpg",
  "the-green-knight": "MV5BNTc4MDc3YzAtYTY1MC00MDExLTlhM2MtMWQ0ZDJhNjlmYWFmXkEyXkFqcGdeQWRvb2xpbmhk._V1_.jpg",
  "stop-making-sense": "MV5BYTdmNzZhNjAtM2IyNy00MjgxLWIwM2MtYmIxNDQzMWRhMGRkXkEyXkFqcGdeQXRyYW5zY29kZS13b3JrZmxvdw@@._V1_.jpg",
};

export const FILMS: Film[] = ROWS.map(([id, title, year, director, genres, runtime, country, imdbId, imdbRating, poster]) => ({
  id,
  title,
  year,
  director,
  genres,
  runtime,
  country,
  imdbId,
  imdbRating,
  posterUrl: AMAZON + poster,
  ...(STILLS[id] ? { still: AMAZON + STILLS[id] } : {}),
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
