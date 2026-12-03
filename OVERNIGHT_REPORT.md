# Meetboxd v1.0 — Gece Raporu

**Dal:** `claude/tender-heisenberg-s4ak6x` · **Durum:** Faz 1–8 tamamlandı, her faz ayrı commit olarak pushlandı.
**Kapılar:** `typecheck` ✅ · `lint` ✅ (0 hata, 0 uyarı) · `test` ✅ (120 test) · `build` ✅ · `verify:images` ✅ (684 adres, 0 hata) · Playwright QA ✅ (58 kontrol, 0 sorun)

---

## Kısaca ne değişti

| | Önce | Şimdi |
| --- | ---: | ---: |
| Katalog filmleri | 86 | **160** (26'sı Türk sineması, 22'si özgün adıyla) |
| 16:9 fragman kareleri | 36 | **62** |
| Auteur (yönetmen) | 58 | **96** (95'i IMDb portreli) |
| Sinefil profilleri | 14 | **24** (İstanbul 9 · İzmir 4 · Ankara 3 + misafirler) |
| Testler | 47 | **120** (13 dosya) |
| Doğrulanan görsel adresi | 390 | **684** |
| Sayfalar | 6 | **9** + OG görseli, apple-icon, manifest |

---

## Faz faz teslim edilenler

### Faz 1 — Genişletilmiş dünya ve Türk sineması
- **74 yeni film**, her biri IMDb'nin herkese açık öneri dizininden doğrulandı (gerçek `tt…` kimliği, yıl, Amazon CDN posteri, hepsi `200 OK`): *Uzak, Ahlat Ağacı, Kuru Otlar Üstüne, Üç Maymun, İklimler, Masumiyet, Kader, Yol, Duvara Karşı, Yaşamın Kıyısında, Mustang, Kurak Günler, Kelebekler, Sevmek Zamanı, Susuz Yaz, Tabutta Rövaşata, Kosmos, Babam ve Oğlum, Bal, Selvi Boylum Al Yazmalım, Vesikalı Yarim, Eşkıya, Tepenin Ardı, Abluka* ve *La Chimera, Perfect Days, Decision to Leave, Anatomy of a Fall, The Zone of Interest, Drive My Car, The Worst Person in the World, Close-Up, Taste of Cherry, A Separation, La Haine, Before Sunrise/Sunset/Midnight, Possession, Love Exposure, Sátántangó…*
- 26 yeni 16:9 fragman karesi, kontak baskısı üzerinden **tek tek gözle seçildi** (yazı kartı, altyazı, reklam görseli olanlar elendi).
- `originalTitle` alanı: Türk filmleri Türkçe arayüzde özgün adlarıyla görünür (*Kış Uykusu*), aramada da bulunur ("kis uykusu" → Winter Sleep).
- 38 yeni auteur (Zeki Demirkubuz, Fatih Akın, Metin Erksan, Emin Alper, Kiarostami, Farhadi, Joachim Trier, Hamaguchi, Rohrwacher…), IMDb `nm…` kimlikleri ve portreleriyle. Derviş Zaim'in IMDb portresi olmadığı için **isim plakası** gösteriliyor (baş harf ya da sahte görsel yok).
- 10 yeni iki dilli profil (Elif, Kerem, Ece, Haluk, Linh, Emre, Selim, Nil, Marcus, İrem), hepsine 3–5 filmlik **izleme listesi**.
- **Türkçe büyük harf kuralı** (`lib/locale-text.ts`): TR'de `İSTANBUL`, EN'de `ISTANBUL`; Türkçe isimler her dilde `İ`'sini korur (`ZEYNEP DEMİR`), İngilizce film adları TR'de asla `İ` almaz (`DISTANT`, `KAR-WAI`).
- Yolda bulunan hata: uyum skoru, bir profilde aynı yönetmenden iki film olduğunda simetrik değildi → düzeltildi. `ı/İ/ł/ø/æ/ß` artık aramada doğru katlanıyor.

### Faz 2 — Letterboxd içe aktarıcı
- Resmî `.zip` dışa aktarımı **tamamen tarayıcıda** açılır (bağımlılıksız ZIP okuyucu + `DecompressionStream("deflate-raw")`); tek tek CSV'ler de olur (`profile`, `ratings`, `diary`, `watched`, `watchlist`, `reviews`, `likes/films`).
- RFC 4180 CSV ayrıştırıcı: tırnaklı virgüller, `""`, satır içi yeni satır, CRLF, UTF-8 BOM, Türkçe karakterler.
- Zevk çıkarımı: Dört Favori (profile.csv URI'leri, eksikse en yüksek puanlılar), İlk Beş, **son puanlanan günlük kaydı** (yarım yıldız korunur), İzleme listesi (son 8), puanla ağırlıklı ilk 3 auteur, türler, dönemler. Katalogda olmayan filmler `/api/cinema/search` ile **gerçek IMDb posterlerine** çözülür.
- `[ LETTERBOXD .ZIP / .CSV İÇE AKTAR ]` + `[ ÖRNEK PROFİL KULLAN ]` mimari çubuğu (Onboarding) ve profil satırı; sürükle-bırak alanı, adım adım mono okuma (`312 GÜNLÜK KAYDI · 116 PUAN · 10 İZLEME LİSTESİ AYRIŞTIRILDI`), **`[ DEMO LETTERBOXD DIŞA AKTARIMINI YÜKLE ]`** (312 kayıtlık gerçekçi "Toprak Ilgaz" arşivi, anlık zip'lenir).

### Faz 3 — Arşiv, Film ve Auteur dosyaları
- **`/archive` — Gösterim Salonu:** `[ FİLMLER ] / [ AUTEUR'LER ]`, başlık/özgün ad/yönetmen/yıl/ülke araması, Tür · Dönem · Ülke (`★ Türk sineması`) · Auteur filtreleri, En sevilen / En yeni / En eski / IMDb / A–Z sıralaması, her posterde `04 SİNEFİL` sayacı, 2+ karakterde **canlı IMDb sonuçları**.
- **Evrensel dosya sayfası:** uygulamanın her yerindeki her poster **Film Dosyası** açar (16:9 kare, künye, IMDb puanı, *Bu filmi kimler seviyor*, `[ + İZLEME LİSTESİ ] [ ★ BİRLİKTE İZLEYELİM YAP ] [ EŞLEŞMEYE GÖNDER → ]`), her yönetmen **Auteur Dosyası** (portre, arşivdeki filmleri, takip eden sinefiller), her kişi tam dosyasını; hepsi `[ ← GERİ ]` ve iz yoluyla tek sayfada üst üste.
- Navigasyon: `[ KEŞFET · N ] · [ ARŞİV ] · [ EŞLEŞMELER · N ] · [ PROFİL ]`, mobilde 4 hücreli alt çubuk.

### Faz 4 — Keşif yükseltmeleri
- **İKİNİZ DE İZLEMEK İSTİYOR:** ortak izleme listesi uyum skoruna küçük, sınırlı bir bonus ekler ve dosyada görünür.
- **Şehir filtresi** (yazımdan bağımsız: `İstanbul` = `Istanbul`); üst çubuk gerçek durumu yazar: `[ FİLTRELER: İZMİR · TÜM MODLAR ]`.
- **Geri al** (`Z`, masaüstünde `[ ↺ GERİ AL ]`, mobilde `↺` hücresi): eşleşmeye dönüşmemiş son kaydırma geri alınır, profil destenin en üstüne döner.
- **`[ ? TUŞLAR ]`** klavye paneli: `← GEÇ · → BEĞEN · ↑ BİRLİKTE İZLE · BOŞLUK TÜM PROFİL · Z GERİ AL · ? TUŞLAR · ESC KAPAT`.

### Faz 5 — Gösterim davetleri ve sohbet
- **Gösterim Bileti:** çifte gösterim (biri senden, biri ondan), `SİNEMA / MUBI / EV`, şehre göre gerçek salonlar (Kadıköy Sineması, Atlas 1948, Büyülü Fener Kızılay, İzmir Sanat…), tarih-saat (varsayılan: önümüzdeki Cuma 21:00), not; sohbette bilet koçanı, `İKİ KİŞİLİK`, toplam süre (+20 dk ara), `[ GÖSTERİMİ KABUL ET ]` ve **`[ .ICS İNDİR ]`** (RFC 5545, Europe/Istanbul).
- Demo modunda eşleşme daveti **karakterine uygun** yanıtlayıp kabul ediyor; birkaç mesaj sonra kendi "Birlikte izleyelim" filmi için sana bilet gönderiyor.
- Ortak noktalardan üretilen **3 buz kırıcı**; onaylı **eşleşmeyi kaldır**; eşleşme listesinde arama ve `TÜMÜ · OKUNMAMIŞ · BİRLİKTE İZLEYELİM ★` sekmeleri.

### Faz 6 — Profil, herkese açık dosya, paylaşım kartları
- `/profile` artık **yerinde düzenleniyor**: 10 bölüm (kimlik ve portre yükleme, mod, Dört Favori, İlk Beş, İzleme listesi, yönetmenler, türler, tartışmalı fikir, son izlenen + yıldız, Birlikte izleyelim + not), her biri kendi `[ KAYDET → ]`'iyle; eşleşmeler ve sohbetler korunur.
- **`[ JSON YEDEĞİ DIŞA AKTAR ] / [ İÇE AKTAR ]`** (sürüm ve şema kontrollü).
- **`/u/[kullanıcı]`**: salt okunur Sinefil Zevk Dosyası (`/u/defne`), bakana göre değişen CTA (ziyaretçi / üye / sen).
- **4:5 (1080×1350) PNG kartlar:** Kişisel Zevk Dosyası (`MEETBOXD // DOSYA`, portre, Dört Favori, 3 auteur, tartışmalı fikir) ve paylaşılan filmleri gösteren Eşleşme Kartı.

### Faz 7 — Supabase, auth, OpenGraph, PWA
- `supabase/schema.sql` **idempotent yükseltme**: `watchlist`, `invite` mesaj tipi + doğrulaması, davet güncelleme politikası, `portraits` Storage kovası ve kullanıcı klasörü politikaları.
- Supabase deposu: izleme listesi, davetler, geri alma, eşleşme kaldırma, yedekten geri yükleme, portrenin Storage'a yüklenmesi (yoksa data URL), mesaj/eşleşme/kabul edilen davetler için **realtime**.
- **`/auth`**: yerel modda verinin nerede durduğunu anlatır; Supabase'de e-posta sihirli bağlantı + 6 haneli kod, tek dokunuşla misafir, misafire e-posta bağlama, çıkış.
- `app/opengraph-image.tsx` (1200×630, statik), apple-icon, `manifest.ts`, Twitter kartı; **`DEPLOYMENT.md`** (3 dakikada Vercel + Supabase + isteğe bağlı TMDB).

### Faz 8 — Kalite kapıları
- 120 test; 684 görsel adresi canlı doğrulandı (0 hata); lint/typecheck/build temiz; yasaklı token (serif, amber, blur, rounded-full/3xl, shadow-) **0**.
- Playwright: 9 rota × 3 görünüm (1440×900, 390×844, 375×667) × 2 dil + mobil eşleşme ekranı = **58 kontrol**; **0 konsol hatası, 0 dev-overlay sorunu, 0 kırık görsel (1.392 yüklü), 0 yatay taşma, 0 adet 44px altı dokunma hedefi.** Etkileşimli akışlar da (demo içe aktarma, dosyalar, davet + kabul, profil düzenleme + PNG) tekrar koşturuldu.
- QA'nın yakaladığı ve düzeltilenler: telefonda en geniş içeriğe göre büyüyen ızgaralar, 320px'e kadar sığan başlıklar, 44px dokunma hedefleri, TR'de `.ZİP` / `SİNEMASI` gibi büyük harf hataları, başlıktaki kaybolan boşluk, onboarding başlık/foto düğmesi taşması.

---

## Yerelde nasıl denenir (`http://localhost:3000`)

```bash
npm install
```

```bash
npm run dev
```

1. **Açılış** `/` → `[ GİR ]`. Sağ üstten **TR / EN** değiştir: `İSTANBUL` ↔ `ISTANBUL`.
2. **Onboarding** `/onboarding` → mavi **`[ LETTERBOXD .ZIP / .CSV İÇE AKTAR ]`** → **`[ DEMO LETTERBOXD DIŞA AKTARIMINI YÜKLE ]`** → okuma satırlarını izle → `PROFİLE UYGULA` → yaşını gir → ileri → `SALONA GİR`. (Hızlı yol: `[ ÖRNEK PROFİL KULLAN ]`.)
3. **Keşfet** `/discover` → `←` `→` `↑` `Boşluk`, `Z` ile geri al, `?` ile tuş paneli; `[ FİLTRELER ]`'den şehir seç. Herhangi bir postere tıkla → Film Dosyası → yönetmen → Auteur Dosyası.
4. **Arşiv** `/archive` → Ülke: `★ Türk sineması`, sırala: En sevilen; `[ AUTEUR'LER ]` sekmesi; "kis uykusu" ya da IMDb'de olup arşivde olmayan bir film ara.
5. **Eşleşme** → `[ SOHBETE BAŞLA → ]` → `[ GÖSTERİM DAVETİ ]` → `[ BİLETİ GÖNDER → ]` → birkaç saniye sonra kabul + karaktere uygun yanıt → `[ .ICS İNDİR ]`. Başlıktan `[ KALDIR ]` ile eşleşmeyi kaldırmayı dene.
6. **Profil** `/profile` → herhangi bir satırda `[ DÜZENLE ]`; `[ 4:5 DOSYA PNG'SİNİ İNDİR ]`; JSON yedeği al / geri yükle; `Herkese açık dosya` bağlantısı.
7. **Herkese açık dosya** `/u/defne` (gizli pencerede ziyaretçi olarak da dene) · **Hesap** `/auth`.

Kontroller:

```bash
npm run typecheck && npm test && npm run lint && npm run build
```

```bash
npm run verify:images
```

---

## Verdiğim kararlar (sabah bakman için)

- **Dallar:** İstediğin gibi her fazı yalnızca `claude/tender-heisenberg-s4ak6x` dalına pushladım. Oturumun varsayılan dalı `claude/jolly-turing-z3x5u4` eski hâliyle duruyor; ikinci bir dala push denemem otomatik izin denetiminden geçmedi, o yüzden yalnızca istediğin dala gönderdim.
- **IMDb puanları ve süreler:** Ağ politikası yalnızca IMDb öneri API'sine izin verdiği için (puan/süre içermiyor) yeni 74 filmin kimlik, yıl ve posteri doğrulandı; **IMDb puanı, süre, ülke ve türler bilgi birikimimden** girildi (anlık görüntü, ±0,1 sapabilir).
- **Film adları:** `title` = IMDb'nin uluslararası adı (Letterboxd eşleşmesi için), Türk filmleri ayrıca `originalTitle` taşır ve TR arayüzde onunla görünür. *Vesikalı Yarim* için IMDb'nin "My Prostitute Love" başlığı yerine özgün adı kullanıldı.
- **Kosmos** IMDb'de 2009 olarak geçtiği için o yıl tutuldu; Letterboxd/TMDB 2010 dese de içe aktarıcı ±1 yıl toleransla eşliyor.
- **Portreler:** 10 yeni Unsplash portresi kontak baskısıyla seçildi, hepsi `200 OK` ve benzersiz.
- **İlk Beş (import):** Spesifikasyondaki gibi favoriler *hariç* en yüksek puanlı 5 film.
- **Geri alma:** Eşleşmeye dönüşmüş bir kaydırma geri alınamaz (artık bir sohbet var); bilinçli bir karar.
- **Supabase'de tohum profiller yok:** gerçek kullanıcıları gösterir; demo için yerel mod (DEPLOYMENT.md'de anlatıldı). Supabase akışlarını canlı bir projeye karşı çalıştıramadım (ortamda proje yok); satır eşleyicileri birim testli, tipler derleniyor.
- **Turbopack:** QA sırasında `next dev` bir kez Turbopack'in kendi iç hatasıyla (GC paniği) çöktü; uygulama koduyla ilgisi yok, yeniden başlatınca sorun tekrarlamadı.

## Yeni rotalar

`/archive` · `/u/[username]` · `/auth` · `/opengraph-image` · `/apple-icon` · `/manifest.webmanifest`

*Meetboxd bağımsız bir topluluk projesidir; Letterboxd ile resmi bir bağlantısı yoktur.*
