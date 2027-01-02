# CLAUDE.md — Kems Komuta Merkezi (KKM)

Bu depoda çalışan her yapay zekâ oturumu önce bu dosyayı, sonra `docs/`
klasöründeki dört belgeyi okur:

| Belge | Ne anlatır |
|---|---|
| `docs/01-calisma-kurallari.md` | Nasıl çalışılır — en önemlisi |
| `docs/02-marka-kiti.md` | Kems Company: renk, font, ton, marka yapısı |
| `docs/03-duzada-kunyesi.md` | Evrenin kanonu: ada, mahalleler, konmuş adlar |
| `docs/04-durum.md` | Şu an neredeyiz, ne bitti, ne açık |
| `docs/08-tech-pack-ve-cizimler.md` | Tech pack şablonu, ürün çizimleri ve lisansları |

Belgeler Kemal'in Claude projesindeki belgelerin kopyası. Çelişki olursa
Kemal'e sor; kendin seçme.

## Bu uygulama ne

Kemal'in kişisel "ikinci beyni": Düzada adlı kurgusal Ege adası evreninin
(kitap, merch, marka, harita) yönetildiği tek kullanıcılı bir panel.
Kimse dışarıdan kullanmıyor, bağlantı gizli.

**Kemal'in kodlama deneyimi yok.** Açıklamalar Türkçe, sade ve teknik
terimsiz olur. Kodu değil, **ekranda ne değiştiğini** anlat.

## Teknik

- React 19 · TypeScript 5.8 · Vite 6 · Tailwind CSS 4 · Firebase/Firestore 12
  · Three.js · lucide-react
- `npm run dev` → `tsx server.ts` (Express; uygulama yapay zekâya bağlanmaz, `/api/ai` 24 Aralık'ta silindi)
- `npm run lint` → `tsc --noEmit` · `npm run build` → vite + server paketi
- **GitHub deposu tek doğru kaynak.** KKM https://kemskomutamerkezi.cloud.run/ adresinden açılır (GitHub'dan
  kendiliğinden yayınlanır). AI Studio bırakıldı (Kemal, 19 Kasım); oradan GitHub'a gönderi ya da eşitleme yapılmaz.
- **Tek harita** (Harita sayfası, `src/components/harita/TekHarita.tsx`, three.js): verisi `public/harita/`
  altındaki dosyalar; üretilir, elle düzenlenmez. Üreteçler `gen/kompakt_*.py` (shapely, numpy, scipy,
  matplotlib gerekir), her birinin denetimi `gen/kompakt_*_denetim.py`. Eski adadan gelen girdiler
  `gen/kompakt-eski-girdiler.json`'da dondurulmuş (`gen/kompakt_eski.py` okur; elle düzenlenmez). Vikinin
  "Haritada" kutusu `src/data/vikiYapilari.ts`'i okur (`gen/kompakt_viki_yapilar.py` üretir), mahalle 2B
  resimleri `gen/kompakt_mahalle_2b.py`. Kemal'in değişiklikleri Harita → Düzenle'de taslak olarak durur;
  "Haritaya işle" taslağı ajansa gönderir, ajans `gen/kompakt_taslak_uygula.py` ile dosyalara işler (elle
  düzen `gen/tek-harita-elle.json`'da birikir) ve PR açar.
- Tasarım jetonları `src/index.css` içindeki `@theme` bloğunda. Bütün font
  rolleri (sans, serif, mono, blok…) Poppins; rol adları bilerek duruyor.
  Tek satır değişince ~1000 yer değişir — jetona dokunmadan önce sor.
- Arayüz renkleri markanınki (Kemal, 28 Eylül gece): lacivert `#0E1C4F`,
  vurgu kiremit `#F26B6F`, krem `#F3EFE8`, kâğıt `#FAF8F5`. **Koyu tema kömür
  gridir** (Kemal, 22 Aralık): zemin `#1C1C1C`, menü ve en koyu yüzey `#161616`,
  kart `#262626`, giriş kutusu `#2E2E2E`, iç yüzey ve hover `#2F2F2F`, kenar
  `#3A3A3A`, düğme ve belirgin kenar `#525252`, metin `#ECECEA`, ikincil metin
  `#B8B6B2`, soluk metin `#9E9C98`; vurgu yine kiremit. Lacivert koyu temada zemin,
  kart ya da kenar olmaz (`dark:` sınıfına `#0B132B`, `#13204A`, `#17345A`,
  `#2C3C72` yazılmaz); lacivert ayrı bir gece tonudur. Logolar, palet örnekleri,
  pul ve ürün görselleri, harita çizimi kendi renginde kalır. Eski `#1B2A4A` /
  `#D35057` kullanılmaz.

## Kesin kurallar

**Veri**
- **Kullanılmayan kayıt ve kod silinir** (Kemal, 29 Eylül: "arka tarafta
  kullanmadığımız ne varsa sil, arşiv işi beni sinirlendirdi"). Eski
  "arşive kalkar" kuralı kalktı. Toplu silme Durum → Eksikler'deki Temizlik
  kartıyla yapılır; önce bütün kayıtların yedeği iner (`src/lib/temizlik.ts`).
  Kişi bilgileri için `src/lib/adaSakini.ts` duruyor.
- **Galeri görselleri kayıtların dışında** (21 Ekim): görselin kendisi
  `users/{uid}/gorseller/{id}` belgesinde (bir kez yazılır, değişmez; kural
  `firestore.rules`'ta), kayıtta `images` içinde `gorsel:<id>` başvurusu
  kalır. Yazma/okuma `src/lib/gorselDeposu.ts`; görseli gösteren ekran
  `GorselImg` / `useGorsel` kullanır, `maddeGorseli` önbellekten okur. Bir
  kayda bağlanan ya da gönderiye alınan görsel başvuru değil, görselin
  kendisiyle kopyalanır. Galeri kaydı silinince kendi belgeleri de silinir;
  yedeğe `gorseller` alanıyla girer. Firebase Storage kullanılmaz.
- **İstisna: Merch arşivi kalır** (Kemal, 1 Ekim: "hazırlanmış ve satılmış
  droplar arşive geçer işleri bittiklerinde, belki bir gün o dropun devamını
  getiririz"). Merch'te Arşiv sekmesi ve Arşivle düğmesi durur; Temizlik
  kartı arşivdeki drop ve ürünleri silmez (`src/lib/temizlik.ts`).
- **Kayıtlara kendiliğinden yazan kod yazılmaz.** Sayfa açılınca kayıt
  oluşturan / düzelten "otomatik" etkiler kaldırıldı (örnek veri tohumu,
  bölge ve ada maddesi yaratma, otel simülasyonu); kayıt yalnız Kemal bir
  düğmeye basınca değişir.
- **Firestore:** iç içe dizi yasak. Bir alana `undefined` yazmak bütün
  kaydı reddettirir — alanı silmek için anahtarı nesneden çıkar.
  (`src/lib/firebase.ts` ayrıca temizliyor ama buna güvenme.)
- **Eski harita kaydı** (`duzada/haritaDuzeni`, 23 Kasım'dan beri tek harita okumaz): Kemal'in kararıyla (23 Kasım)
  harita yedeğinden sonra Durum → Eksikler → "Eski harita kaydını sil" düğmesiyle silinir (kart yalnız kayıt varken
  görünür; bulutta harita yedeği yoksa düğme kapalı). Kayda yazan kod yok, kural da yalnız okumaya ve silmeye izin
  verir; yedekten geri yükleme 24 Kasım'da kalktı (git geçmişinde). Harita yedeği kartı yedekleri gösterir, indirir,
  Drive'a yükler (`src/lib/haritaDuzeni.ts`, biçimi `components/harita/duzenTipi.ts`).
- **Eski harita alanları** (24 Kasım): maddelerdeki `haritaKonum`, `haritaTur`, `haritaIsareti` ve `map_pin`
  (harita notu) kayıtları Temizlik'le silinir; yazılmaz. `metadata.rakim`, `haritaBinaId`, `haritaWikiId`,
  `haritaEvi` kalır.
- **Tek harita taslağı** (22 Kasım, 7. adım): Düzenle modunun taslağı ayrı belgede, `duzada/tekHaritaTaslak`
  (`{ surum, guncelleme, sayac, veri }`; `veri` yalnız değişikliklerin JSON yazısı, en çok 400 bin harf). Yalnız Kemal
  düzenledikçe, 20 sn biriktirilip yazılır; `sayac` açık kalmış eski sekmenin üstüne yazmasını durdurur.
  Haritaya geçişi ajans yapar (`gen/kompakt_taslak_uygula.py`, PR).
- **Veri göçleri tek seferliktir ve düğmeyle çalışır.** Kalıp:
  `src/lib/` altında yazılacak kayıtları üreten saf bir fonksiyon + Durum → Eksikler
  sekmesinde (`src/components/Eksikler.tsx`) yalnızca iş varken
  görünen bir kart. İkinci basışta hiçbir şey yapmamalı. Örnekler:
  `markaYapisi.ts`, `temizlik.ts` (`eskiAlanlar`). İşi biten göç kartı ve
  kodu silinir (2 Ekim gece: soru-cevap, W3–W5, kanon, viki düzeni gitti).
- **Yazma kotası:** veritabanı ücretsiz katmanda; günlük yazma sınırı belge
  boyutuna göre sayılıyor (2 Ekim'de doldu). Büyük belgeyi sık yazan kod
  yazılmaz; Düzenle taslağı 20 sn biriktirip yazar. Yazma reddedilirse ekranda
  uyarı çıkar.

**Yazı ve ad**
- **Kurgu metni yazma.** Künye, mekân hikâyesi, slogan, drop anlatısı
  Kemal'in işi. Boş alan boş kalır, boş olduğu görünür.
- **Ad koyma.** Mekân, sokak, zirve, ürün, drop adları Kemal'in. Aday
  önerebilirsin, karar onun. Numaralı adlar ("İskele 3. Sokak") geçicidir.
- **Uydurma sayı yok.** Takipçi, erişim, fiyat: veri yoksa alan boş.
- Yazım her yerde **Kemsköy** (Türkçe ö). Norveç ø'sü yok.
  **Tek istisna:** oyunun adı **The Imperial Kemskoy** (ö'süz; Kemal, 1 Ekim).
  Yalnız oyunun adı; evrende ve vikide yazım yine Kemsköy.
- Kod içindeki değişken adları ve yorumlar Türkçe.

**Kanon**
- Vikinin bir "şimdi"si yoktur. "Hâlâ", "şu anda", "günümüzde" yazılmaz;
  süren şeyde yalnız başlangıç yılı yazılır ("Faaliyette: 1954"); "–" ve "beri"
  yazılmaz (Kemal, 2 Aralık). Kişilerde de yalnız yıl: künyede "Doğum" (`dogumYili`) ve
  "Ölüm" (`olumYili`, boşsa hayatta, görünmez) ayrı alan; "Yaşam" alanı yok (Kemal, 2 Aralık).
  Eski `yasam` değeri göç bitene kadar boş Doğum / Ölüm'e okunur; göç ajansın kararlarıyla.
- **Oyun verisi vikiye girmez.** İstisna (Kemal, 21 Ekim): Dondurmacı Kızlar
  deposundaki kanon bilgisi ve taslak görseller **yalnız öneri olarak** öneri
  tepsisine gelebilir; oyunun ayarları (fiyat, süre) hiç gelmez. Oyun ayrı bir depoda:
  `hkemal94/TheImperialKemskoy`. **Bu depodan oraya, oradan buraya
  yazılmaz.** Buradaki eski otel simülasyonu 29 Eylül'de silindi; oyunun
  kaynağı hiçbir zaman o değildi.
- Otel departmanlarına (Resepsiyon, Kat Hizmetleri, Güvenlik) ad uydurulmaz.
- **Bağ türleri madde türüne özel** (8 Ekim, Kemal: "bir insan mekânla evli
  olamaz"): aile ve tanışıklık bağları yalnız kişi ↔ kişi; tablo
  `src/lib/bagKurallari.ts`. Bağ kuran her ekran yalnız uyan türleri gösterir.
- **Yer kartları** (8 Ekim): `yer` yalnız mahalle; cadde / sokak `cadde`,
  `meydan`, yer adı (tepe, koy…) `yer_adi`, adanın kendisi `ada`
  (`src/lib/yerTurleri.ts`). Aynı başlıkta dolu bölüme gelen öneri yeni
  bölüm açmaz, `bekleyenOneri` olarak bekler.
- **Kişi adı** (21 Ekim): künyede Adı, Soyadı (şimdi kullandığı) ve yalnız
  soyadı değişenlerde Doğumdaki soyadı; "Zeynep Kaya Yılmaz" gibi iki soyadı
  yan yana hesaplanır (`src/lib/kisiAdi.ts`), başlık otomatik değişmez.
  Evlenen kişi iki ailenin sayfasında görünür (`src/lib/aileUyeligi.ts`);
  "eşi" bağı bir kişinin kaydında yazılır, öbür tarafta ekranda tersten okunur.

**Marka**
- **Kems Company tek markadır.** Dirlik Spor Kulübü ve Küçükçetmi Sürek
  Kulübü kurgu içi **kurum**dur (`type: 'kulüp'`).
- Drop iki bağ taşır: `brandId` = satan (her zaman Kems Company),
  `kurumId` = evrende kimden çıktığı (isteğe bağlı). Kurum altında seri
  açılır, ürün yine Kems Company'nin. Ayrım `src/lib/markaYapisi.ts`'de.
- Ürün hayat çizgisi: Konsept → Tasarım → Üretim → Satışta.

**Yapay zekâ** (29 Eylül)
- **Stüdyo kalktı** (Kemal, 3 Kasım: "kalksın"): Yapay zekâ ekranı ve
  sayfalardaki "Stüdyoda aç" düğmeleri yok. Sayfalara AI düğmesi konmaz.
  Bekleyen öneriler Onay bekleyenler'de; Kemal "Ekle" demeden kayda
  yazılmaz (`src/lib/studyo.ts` yalnız bunu uygular). Sayfa açılınca
  kendiliğinden yapay zekâya sorulmaz.
- **Gece hazırlığı ve öneri kanalları kalktı** (Kemal, 3 Kasım: "gerek yok,
  kalksın"): uygulama artık geceleri kendiliğinden öneri ya da fanzin taslağı
  hazırlamaz; gece işlerini ajansın evren ajanları yapar. Önceden gelmiş
  öneriler Onay bekleyenler'de durur ve uygulanabilir. Kayıttaki eski
  `kkm_ayar` → `oneriKanallari` ayarı ve `gece_hazirlik` defteri okunmaz,
  silinmedi. Viki yazıları Vikipedi gibi yazılır: kısa, genel, nesnel, süssüz;
  kaynakta olmayan bilgi uydurulmaz.
- **Ajansın kararları** (`src/lib/ajansKararlari.ts`; türlerin listesi dosyanın
  başındaki açıklamada): ajans `kkm/kararlar.json`'a yazar, kayıt yalnız Kemal
  Onay bekleyenler'de "Uygula"ya basınca değişir. 16 Kasım: `oyunKarti` (oyun
  kartının özet, açıklama, depo alanı; ad yazılmaz) ve `gddBolumu` (tasarım
  belgesi adımının yazısı; adım yoksa açılır). Dolu adımın ya da bu arada
  değişmiş alanın üzerine yazılmaz; listede "çakışma" diye görünür.
  24 Kasım (viki madde standardı, Kemal): `bolumYaz` (`madde`, `bolum` başlık, `metin`, isteğe bağlı
  `sira`, `eski`, `eskiBaslik`; bölüm yoksa sıraya açılır, doluysa yalnız `eski` birebir tutarsa değişir,
  yoksa çakışma), `bolumSil` (`eski` birebir tutan bölüm çıkar; `tekrar` ise kopyalardan ilki kalır),
  `gercekYer` (`kaynakAdi`, `kaynakUrl`; "Gerçek yer" rozeti, `metadata.kaynak = 'gercek'`),
  `alaniBosalt` (`alan`, `eski`; alan yalnız `eski` değerindeyse boş yazılır, metindeki künye satırı da
  çıkar). Saf iş `src/lib/vikiKarari.ts`. "Bilinmiyor" doluluğa girmez; gerçek yerin Mahalle alanı
  eksik sayılmaz (`wikiSchema.ts` → `kunyeDolu`, `eksikSayilmaz`).
  24 Kasım (Kemal: "Feriha (Ercan)" → "Feriha Yıldız"): `baslikDegistir` (`madde`, `eski` bugünkü
  başlık birebir, `yeni`); başlık başkaysa ya da `yeni` başlıkta başka canlı madde varsa çakışma. Eski
  başlık `eskiAdlar` ve `adYayilacak`a girer (ekrandan ad değiştirmedeki gibi). Saf iş `src/lib/baslikKarari.ts`.
  3 Aralık (Kemal: iki kitap tek kitap): `kitapBirlestir` (`kitap` taşınacak kitabın adı, `hedefKitap`, isteğe bağlı
  `sonraBolum`); bölümler kendisiyle hedefe taşınır, arkadakiler kayar, boşalan kitap silinir, adı hedefin `eskiAdlar`ına
  girer; kitap ya da bölüm bulunamazsa çakışma. `bolumTasi` (`bolum` kimlik ya da tam başlık, `hedefKitap`, `sira` 1'den):
  tek bölüm o kitaba, o sıraya bağlanır, arkadakiler kayar; isteğe bağlı `yeniAd` başlığı "Bölüm N: yeniAd" yapar. Saf iş ikisinin de `src/lib/kitapBirlestir.ts`.
  Aynı gün `kitapBolumu`na isteğe bağlı `durum` (ör. `taslak`) ve `kitapBolumuSil` (`kitap`, `bolum` tam başlık, `eski`
  yazısı birebir; tutmazsa çakışma, bölüm yoksa yapılmış).
  8 Aralık (Kemal: ilham ekranına örnek ilhamlar): `ilhamEkle` (`baslik`, `ilhamTuru` ilham | kaynak, isteğe bağlı
  `baglanti`, `not`, `etiketler`, `bolum`, `baglar` ad ya da kimlik); İlham ve kaynaklar'da ekranın "Kaydet"inin açtığı
  kaydın aynısı açılır, görsel yok; bulunamayan bağ atlanır, aynı başlıkta ilham varsa yapılmış. Saf iş `src/lib/ilhamKarari.ts`.
  15 Aralık: bagKur'a isteğe bağlı `oneri` (bağ öneri olarak girer, soy ağacında kesik çizgi); aynı gün isteğe bağlı `ara`
  (`[{ tarif, bag? }]`, `bag` ebeveyni | çocuğu | kardeşi | eşi: yoldaki bir öncekine göre yeri) ve `araSon` (hedefin son ara
  kişiye göre yeri): aradaki, vikide maddesi olmayan kişiler madde açılmadan soy ağacında boş "Adsız" kart olarak çizilir.
- Belge ile uygulama ayrıdır: karar belgeye yazıldıysa "uygulamada henüz
  yok" diye açıkça söylenir (30 Eylül'de karışmıştı).

**Kod**
- React kancaları (`useState`, `useMemo`…) her zaman erken `return`'den
  **önce** gelir. `Eksikler.tsx`'te tersi vardı, veri yüklenince hata
  veriyordu; 28 Eylül'de düzeltildi.
- Her iş sonunda `npm run lint` ve `vite build` temiz geçmeli.

## Çalışma şekli

0. **Token tasarrufu, ajanlarla çalış** (Kemal, 21 Ekim: "CEO gibi senin
   yönettiğin, bana raporladığın bir evren"). Ana oturum planlar, işi alt
   ajanlara (daha ucuz model: sonnet / haiku) dağıtır, sonucu denetler ve
   Kemal'e raporlar. Gecede üç paket sınırı kalktı. Paralel işler ayrı
   dallarda (`claude/nifty-goodall-nl52ue-<paket>`), her biri kendi PR'ı.

1. **Önce dinle.** Kemal bütün isteklerini ve itirazlarını sıralamayı
   sever. Yarısını duyup başlama; "başka var mı?" diye sor.
2. **Önce öner, onay gelince yap.** Kapsamı büyük ya da belgelerle çelişen
   bir işte başlamadan planı kısaca göster.
3. **Tek seferde tek adım.** Bir adım bitince dur, ekranda ne değiştiğini
   anlat, Kemal onaylamadan sonrakine geçme.
4. İşler kodlu paketlerle anılır: **H** harita, **W** viki, **M** marka,
   **K** küçük işler. Gecede en fazla üç paket.
5. **Her değişiklik ayrı dalda ve PR ile.** Ana dala kendin birleştirme;
   Kemal birleştirir. PR açıklaması Türkçe ve şunları söyler:
   - ekranda ne değişti,
   - basılması gereken tek seferlik düğme var mı, nerede,
   - Kemal'in elle yapması gereken bir şey var mı.
6. **Yapılmayan iş yapıldı diye sunulmaz.** Bir şey çalışmıyorsa, test
   edilemediyse ya da tahmine dayanıyorsa açıkça söyle.
7. **Görsel iş görsel gösterilir.** Tasarım değişikliğinde ekran görüntüsü
   al; anlatmakla yetinme.
8. Bir karar değişirse `docs/04-durum.md` de güncellenir.

## Kapsam

**Bu deponun işi:** Komuta Merkezi'nin bütün ekranları ve **sosyal medya**
sayfası (Araçlar, 29 Eylül gece; kararlar `docs/04-durum.md`'de). Hepsi bu
depoda, KKM'nin parçası. Sosyal medyada paylaşımı Kemal yapar; Buffer
kullanılmaz (Kemal, 22 Aralık: pahalı).

**Kalkanlar** (2 Kasım, Kemal; yol haritası 1. adım): Ana sayfa (Bugün, Ada,
yüzde şeridi), Durum → Yüzdeler, Atölye → Tuval ve Site (önizleme, sayfalar,
Hakkında, İletişim, "sitede göster") KKM'den kalktı. Notlar Yaz tuşundan
kendi sayfasında açılır. Site ileride ayrı ele alınır; Kemal istemeden geri
getirilmez. Eski Tuval ve site kayıtları Temizlik kartında silinir.

**Menü ve ana sayfa** (28 Aralık, Kemal; yapıldı 1 Ocak 2027): dokuz alan (Ana sayfa, Onay bekleyenler, Stüdyo,
Oyunlar, Düzada, Marka ve merch, Kütüphane, Ajans, Ayarlar), tek listesi `App.tsx` → `ALANLAR`. Bilgisayarda solda hep
açık ve yazılı, telefonda alt çubuk ve "Menü". Yeni sayfa bir alanın sekmesi olur, menüye satır eklenmez. Sayfanın adı
yalnız üst çubukta yazar. Görünüm "ferah koyu": yumuşak kutular, en küçük yazı 13 px (alt çubuk 12), dolu düğme
`#D6484C` üstünde beyaz; sınıfları `components/anasayfa/stil.ts`. Eski sayfaların içi bu dile sırayla geçer.

**Arama** (2 Ocak 2027, Kemal): KKM'de tek genel arama var (`AramaModal`; motoru `lib/arama.ts`, kayıtları `lib/aramaKayitlari.ts`),
ikincisi açılmaz. Yeni kayıt türü `aramaKayitlari.ts`'e eklenir ve sonuca basınca kendi yerinde açılır; menüye eklenen sayfa kendiliğinden çıkar.
Biten işler gizli gelir. "Son baktıkların" yalnız tarayıcıda durur, kayda yazılmaz.

**Stüdyo** (1 Ocak 2027, Kemal örneği onayladı): hesap seçici ve beş sekme (Akış ve takvim, Üretim masası, Fikir masası, Sayılar,
Yazı işleri), `components/urunler/Studyo*.tsx`, mantığı `lib/icerikMasasi.ts`. Yeni içerik işi bir sekmenin içine girer, altıncı
sekme açılmaz. Gün ve aşama yalnız Kemal basınca yazılır (`kkm/icerik.json`); hiçbir şey paylaşılmaz.

**Onay bekleyenler** (1 Ocak 2027, Kemal örneği onayladı): Kemal'den beklenen her şeyin tek yeri; Yapılacaklar'da cevabı beklenen
satırlar ve bütün onaylar tek listede (`components/ajans/OnayBekleyenler.tsx`, parçaları `ajans/onay/`). Dört sekme: Senden
beklenen, Ajansta, Beklettiğin, Geçmiş. Listede yalnız Kemal'in cevaplayacağı satır durur; ajansın çözeceği iş Ajansta'dadır.
Kemal'i bekleyen satır başka sayfada listelenmez, oraya bağlantı verilir. Vikinin eksikleri onay değildir: Düzada → Eksikler.

**Bu deponun işi DEĞİL:** oyun. Ayrı depo, ayrı oturum.

**Veri alanı:** Kayıtlar Google hesabının alanında. Ortak alan kalktı
(30 Eylül). KKM yalnız Google hesabıyla açılır (22 Ekim): bağlı değilse
"Google ile bağlan" ekranı çıkar; girişsiz açılış ve tarayıcının hatırladığı
kimlik kalktı. `firestore.rules`'ta her alana yalnız sahibi girer.

**Tek kayıtlık ayarlar** (30 Eylül): `site_ayar` (sitenin taslağı ve
yayındaki hâli), `gece_hazirlik` (gece önerilerinin defteri), `kkm_ayar`
(eski yol haritasının hedefleri, bitenleri ve Kemal'in ekrandan eklediği
işler, vikinin alan şablonu `vikiSablonu`, bağ ağının eski elle yerleşimi `bagAgiYerlesim` (20 Kasım'dan beri okunmaz, yazılmaz), zaman çizgisinin dönemleri `donemler` ve önerilmeyecek dönem adayları `reddedilenDonemler`). Temizlik bunlara dokunmaz.
**Kemal'in işlerinin tek yeri Yapılacaklar tablosudur** (22 Aralık, Kemal): İşler ve takvim → Yapılacaklar.
Veri ajansın gizli deposunda (`yapilacaklar` dalı, `yapilacaklar.json`, resimler `gorseller/`); KKM ve Kems aynı
dosyaya yazar. KKM yalnız Kemal'in dokunduğu satırın dokunduğu alanını dosyanın taze hâline uygular
(`src/lib/yapilacaklar.ts` → `birlestir`); `log`, `bucket`, `handledAt` Kems ve Kol'un. Kayda (Firestore) yazılmaz;
tablonun satırları bu herkese açık depoya konmaz.
**PR kaydı** (23 Aralık, Kemal): Yol haritası ekranı ve `src/lib/yolHaritasi.ts` kalktı. Her PR yaptığı işi
`docs/04-durum.md`'ye bölüm olarak yazar. Kemal'in eski ekrandan eklediği işler `kkm_ayar`'da durur; alınmamış iş
varken İşler ve takvim'de "Eski yol haritasından al" kartı görünür.

## Açık işler (29 Eylül itibarıyla)

Eski otel yazıları ve ad / tarih soruları vikiye işlendi (kanon kartı,
29 Eylül gece Kemal bastı; kart ve kodu 2 Ekim'de silindi). Kalan açık
sorular `docs/soru-cevap/acik-sorular.md`'de. Eski "Eylül Hanım hakkında
hiçbir şey yazma" kuralı kalktı (Kemal, 22 Ekim: "Eylül'ün yasaklarını
kaldırabilirsin"); Eylül Hanım = Eylül Alimyeri, öbür kişiler gibi.
22 Aralık (Kemal: "ikisi de kalkabilir"): DK Lite maskotuyla bağ kurulmaz sınırı da kalktı; yeni bağ yine Kemal onaylayınca girer.
