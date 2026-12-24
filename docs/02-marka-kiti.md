# Marka Kiti — Üretim Kartı

Ürün, tasarım ve içerik üretirken bakılacak kart. Briefin anlatı kısmı
değil, çalışma değerleri.

## Kems Company

| | |
|---|---|
| Estetik | Sessiz lüks |
| Ses tonu | Gösterişsiz · bilge · samimi ama havalı |
| Değerler | Sessiz Özgüven · Kültürel Derinlik · Özenli/Düşünülmüş · Aidiyet |

## Yazım kuralı

Kemal, 10 Aralık 2026: "Düzada" için tescil şimdilik yok; önceki kullanımın
kanıtı olsun diye her yerde tek tip yazılır.

- **Tek yazım: "Düzada"** (Türkçe ü, D büyük, gerisi küçük). "Duzada",
  "DÜZADA", "düzada", "Dūzada" yazılmaz; görülen yerde düzeltilir.
- **Başlıkta da "Düzada".** Başlık, kapak, etiket, menü: hepsinde aynı.
  Tamamı büyük harf ("DÜZADA") yalnız logoda ya da tasarımın kaçınılmaz
  olarak büyük harf istediği yerde; o zaman da ü'nün noktaları kalır.
- **Latin harfli alanlar** (İngilizce metin, etiket, mağaza, sosyal medya
  yazısı): yine "Düzada". ü'yü taşıyamayan teknik alan (dosya adı, kod,
  alan adı, kullanıcı adı) yazım sayılmaz; orada `duzada` kalabilir.
- **İmza satırı** (Kemal'in metni, harfiyen):
  - TR: **Düzada, bir Kems Company markasıdır.**
  - EN: **Düzada is a Kems Company brand.**
- **İmza satırı yalnız Düzada adının geçtiği yerde** (Kemal, 10 Aralık
  2026). Düzada geçmeyen yere konmaz: yalnız Kems Company yazan merch
  etiketi, kems.company sayfası, Kems Company'nin genel metinleri imzasız
  kalır.
- **İmza satırı nerede:** KKM'de vikinin ana ekranının altında (ekranda
  "Düzada" yazıyor; yalnız TR); merch etiket ve tech pack şablonunda şartlı
  imza alanı, yalnız Düzada adı geçen üründe
  (`docs/08-tech-pack-ve-cizimler.md`); Düzada kitabının künyesinde (yeri
  Kemal'in kararını bekliyor). Dış yayında yerini Kemal seçer; ajans
  kendiliğinden yayına koymaz.
- **Tescil:** "Düzada" tescili ilk gelirden sonra (önce sınıf 41, sonra 9).
  Kems Company tescilli.

## Renkler

**Ana palet**

| Ad | Kod | Nerede |
|---|---|---|
| Kültürel Krem | `#F3EFE8` | Zemin. Markanın sessiz tuvali. |
| Kolej Laciverti | `#0E1C4F` | Çapa. Armalar, başlıklar, çerçeveler. |
| Dinamik Kiremit | `#F26B6F` | Vurgu. Çorap, astar, ufak detay. Az kullanılır. |

**Alternatif palet**

| Ad | Kod | Nerede |
|---|---|---|
| Derin Çam Yeşili | `#336659` | Nostaljik, asil. Kolej kültürünü tamamlar. |
| Şehir Grisi | `#525252` | Nötr dengeleyici. Sweatshirt, rahat parçalar. |
| Sessiz Bej | `#BBA591` | Yalnız zemin; yazıda kullanılmaz. Genel renk: Düzada dahil her markada serbest (Kemal, 14 Aralık 2026; 10 Aralık'taki üç marka sınırı kalktı). |

**Koyu ton** (Kemal, 22 Aralık 2026): kömür ve Kems grisi. Koyu tema, koyu
zemin ya da koyu kart gereken yerde bunlar kullanılır:

| Ad | Kod | Nerede |
|---|---|---|
| Kömür | `#1C1C1C` | Koyu zemin |
| Koyu kart | `#262626` | Kart, kutu |
| Koyu kenar | `#3A3A3A` | Kart kenarı, ayraç |
| Şehir Grisi (Kems grisi) | `#525252` | Düğme, belirgin kenar |
| Açık metin | `#ECECEA` | Koyu zeminde yazı |
| Dinamik Kiremit | `#F26B6F` | Vurgu; aynı kalır |

Kolej Laciverti `#0E1C4F` koyu ton olarak kullanılmaz; ayrı bir **gece
tonudur**. Logoda, armada, başlıkta ve açık zemindeki yeri değişmedi.

> **Dikkat:** Eski belgelerde kiremit `#D35057` olarak geçiyor. Yanlış.
> Doğru ton `#F26B6F` — Canva marka kitindeki gerçek değer.

## Tipografi

**Poppins.** 28 Eylül 2026 kararı: her yerde Poppins — belgeler de arayüz de.

Arayüzün yazı tipi jetonları Poppins'e geçti (`src/index.css`). Arayüz
renkleri de markanınki oldu (28 Eylül gece, K paketi): #1B2A4A → #0E1C4F,
#D35057 → #F26B6F.

## Logo ve işaretler

- **KC monogramı** — tipografik. Markanın zanaat kökleri ve resmiyeti.
  Temel mühür.
- **KEMS / COMPANY kilidi** — dış lacivert çerçeve, krem alan, altta kiremit
  bantta "COMPANY".
  Tek kaynak dosya: **`logo-seffaf.png`** (şeffaf zemin, 1200×870; `docs/marka/logo-seffaf.png`, KKM'de
  `public/galeri/logolar/logo-seffaf.png`). Logonun kendi krem alanı ve kiremit bandı durur, dış zemin yoktur;
  kenarda beyaz hale yok. Videoda, sitede, belgede her yerde bu dosya kullanılır; logonun arkasına ayrıca kutu,
  kart ya da beyaz çerçeve konmaz (Kemal, 10 Aralık 2026).
- **DK Lite logosu** — Dondurmacı Kızlar'ın külahlı logosu + sağ altında oyunun giriş ekranındaki **sarı "Lite" etiketi**
  (Kemal, 14 Aralık 2026; `docs/marka/dk-lite_lite-rozet.png`, şeffaf; sarı `#FFC928` yuvarlak köşeli zemin, koyu mor `#4E2470`
  ince kenar ve yazı, Poppins Bold "Lite", altında koyu mor yumuşak gölge). Tek renk ve ters sürümde sarı zemin düşer, kenar ve
  yazı kalır. Eski Lobster yazılı, krem dolgulu, kırmızı konturlu rozet kullanılmaz. Kit: Kems Ajans `marka-kiti/dk-lite/`. **Dondurmacı Kızlar**'ın ana logosu yazı (wordmark) logosudur;
  uygulama ikonu ve favicon'u oyundaki tenteli ikondur (Kemal, 14 Aralık 2026); külahlı logo yalnız öbür küçük yerlerde. Renklerde esas oyundaki renkler
  (Kemal, 10 Aralık 2026).
- **Düzada Games logosu** (Kemal, 10 Aralık 2026; Antigravity 3. tur): **pul kenarı olmayan sürüm** — güneş-ufuk mührü
  (kiremit yarım güneş + iki lacivert ufuk çizgisi) + Poppins "**Düzada** Games" (Düzada kalın 700, Games 500). **İkon = yalnız
  güneş-ufuk mührü**: çerçevesiz, yazısız (uygulama köşesi, profil, favicon). Dosyalar `docs/marka/duzada-games/` (yatay ve dikey,
  tek renk, ters, lacivert zeminli; ikon şeffaf / krem / lacivert; PNG 2048 + SVG; favicon 32, uygulama ikonu 512, brand board PDF),
  galeride `public/galeri/logolar/duzada-games.png`. Pul çerçeveli 1. ve 2. tur sürümleri kullanılmaz. Yasak: golf bayrağı, top,
  oyun kolu, tek oyuna ait ikon (külah, sopa, kart). SVG'lerde yazı Poppins'i internetten çeker; baskıda ve çevrimdışı işte PNG kullanılır.
- **Kangal** — Küçükçetmi Sürek Kulübü'nün maskotu. Kendi arması var.
- Pasaport damgaları, posta pulları, hayali şehir vizeleri: keşif ve aidiyet
  katmanı.

## Estetik yönelimler

| Yönelim | Özü |
|---|---|
| Basics | Şatafatsız, dökümlü silüet. Karakteri gramajdan ve dikişten alır. |
| Varsity & Preppy | Ivy League ilhamı. Fitilli ribana, kontrast blok, nakış arma. |
| Lokal | İstanbul sokağı, Samatya masası, Yeşilçam, esnaf tabelası tipografisi. |
| High-Low Fusion | Terzi pantolon + oversize sweatshirt aynı karede. |
| Desk to Dusk | Kıyafet değiştirmeden gündüzden geceye geçen parçalar. |
| Cinematic Nostalgia | Loş ışık, vintage ton, ahşap masa, film karesi derinliği. |
| Objects & Ephemera | Kibrit kutusu, kahve fincanı, deri mühür — giymenin ötesi. |

## Marka yapısı

**Kems Company tek gerçek markadır.**

Dirlik Spor Kulübü ve Küçükçetmi Sürek Kulübü **kurgu içi kurumdur** —
evrenin içindeki kulüpler. Ayrı listede dururlar; kendi arması, rengi ve
künyesi vardır. (28 Eylül 2026 kararı.)

**Kurum drop serisi çıkarabilir, ama ana marka altında.** Küçükçetmi
altında üç dört farklı başlıkta seri açılabilir; hepsi Kems Company'nin
ürünüdür. Ayrım gerçek hayat ile evren arasında:

- **Gerçekte** satan tek marka Kems Company.
- **Evrende** ürün kurumdan geliyor olabilir.

Uygulamada drop iki bağ taşır: `brandId` (satan — her zaman Kems Company)
ve isteğe bağlı `kurumId` (adada kimden çıktığı). Zincir:
marka → (kurum) → drop → ürün. Basics 1 gibi kurumsuz seriler de geçerli.

| | Ne | Nerede |
|---|---|---|
| Kems Company | Gerçek marka | Çatı |
| Dirlik Spor Kulübü | Kurgu içi kurum | Stadyum Mahallesi |
| Küçükçetmi Sürek Kulübü | Kurgu içi kurum | Çiftlik Mahallesi |

Evrendeki diğer işletmeler **mekân**. Mekânın ürünü olabilir, kimliği olmaz.

## Ürün zinciri

```
Marka  →  Drop  →  Ürün
```

Üç halka. **Tema katmanı kaldırıldı** — eski belgelerde geçiyorsa yok sayın.

- **Marka:** Kems Company.
- **Drop:** dönemsel veya sınırlı ürün paketi. Edisyonu var.
- **Ürün:** dropun içindeki somut parça. Renk varyantı, beden, kategori taşır.

**Ürünün hayat çizgisi:** Konsept → Tasarım → Üretim → Satışta.
(Numune adımı yok — 28 Eylül 2026 kararı.)

## Etiket dili — Basics 1

```
Kems Company's
Apparel + Objects
Made with Culture
Est. 2025
Düzada, TR
```

- Bedenler: S · M · L · XL · ONE
- Edisyon: I. Edisyon, 2026

**Menşe satırı Düzada, TR'dir** (28 Eylül 2026 kararı). Yazım "Düzada"
(ü ile; yukarıda "Yazım kuralı"). Etiket şablonunda imza satırı için şartlı bir
alan durur (TR "Düzada, bir Kems Company markasıdır." / EN "Düzada is a Kems
Company brand."): yalnız Düzada adı geçen üründe dolar, öbür ürünlerde boş
kalır. Basics 1 etiketine eklenip eklenmeyeceği Kemal'in kararı. Canva'daki lookbook
üç sayfada hâlâ "Küçükçetmi, TR" ve "Kemsköy, TR" yazıyor; düzeltilecek.

## Tasarım dosyaları

**Canva asıl, Galeri kopya.** Çalışma Canva'da sürer; biten tasarım
uygulamanın Galeri ekranına yüklenip ilgili kayda bağlanır. Böylece uygulama
görseli gösterebilir ve yedeğe düşer.

## Kök kuralı

Üründeki her ayırt edici detay Düzada'da bir yere köklenmeli. Etikete ikon
koyuyorsan, o ikonun evrende bir karşılığı olmalı. Boş süsleme istenmiyor.
