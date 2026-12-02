import type { EraId, GenreId, VibeId } from "@/lib/types";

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
