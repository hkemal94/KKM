import type { BrandKit, Item, ItemType, WikiSection } from '../types';
import { alanaYaz, bosluklariCikar } from '../components/Bosluklar';
import { base64Coz, dosyaYoksa } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku } from './ajansOkuma';
import { ajansaYeniDosyaYaz } from './tepsiAjansa';
import { bagEkle } from './bagAgi';
import { semaAlanlari, takmaAdlar } from './alanSablonu';
import { getKunyeFields, schemaKeyFor, TYPE_LABELS, WIKI_TYPES } from '../components/wiki/wikiSchema';
import { parseKunye } from '../components/wiki/kunyeParser';
import { YASAM_ALANI } from '../components/wiki/kunyeSorulari';
import { araBagMi, araTemizle, araTersi, type AraBag, type AraKisi, type BagTuru } from '../utils/relations';
import { bagUygun } from './bagKurallari';
import { vikiGorseliMi } from './maddeGorseli';
import { depoAdi } from './depoBelgesi';
import { GDD_BOLUMLERI, gddBolumleri } from '../components/oyun/OyunSureci';
import { donemKaydi, donemleriOku } from './zamanCizgisi';
import { donemPlani, type DonemYillari } from './donemKarari';
import { alaniBosaltPlani, alaniDegistirDegeri, bolumSilPlani, bolumYazPlani, gercekYerPlani, kunyeSatiriCikar } from './vikiKarari';
import { basliklarEslesir } from '../components/wiki/wikiSchema';
import { baslikDegistirPlani } from './baslikKarari';
import { bolumTasiPlani, kitapBirlestirPlani } from './kitapBirlestir';
import { ilhamEklePlani, ilhamYapilmis, type IlhamEkleIslemi } from './ilhamKarari';

/**
 * Ajansın kararlarını uygula (22 Ekim, Kemal: "Ajans kendi uygulasın ama ben
 * neyi uyguladığını liste olarak panoda rapor hâlinde göreyim").
 *
 * Ajans, gönderilen tepsiyi ayıklar ve kararlarını gizli deposunda
 * `kkm/kararlar.json`'a yazar. KKM bu dosyayı okur, hâlâ geçerli olan
 * işleri listeler; Kemal "Uygula"ya basınca işler. Kayıt yalnız bu
 * düğmeyle değişir (KKM kuralı).
 *
 * İşler:
 *   - `sil`: tepsideki öneri silinir (ajans eledi, ilgili ajana taşıdı ya da
 *     soru kutusuna aldı).
 *   - `alanaYaz`: Kemal'in panoda verdiği cevap, sorunun boş alanına yazılır.
 *     Alan bu arada dolduysa üstüne yazılmaz (tepsideki "İşle" gibi).
 *   - 22 Ekim (Kemal'in kanon cevapları dolu alanlara ve bağlara dokunuyordu):
 *     `bagKur` (iki madde arasında bağ; eş bağı iki kayda da yazılır),
 *     `takmaAdEkle`, `metneEkle` (madde metnine, yani künyenin altındaki yazıya, paragraf), `metniDegistir`
 *     (metindeki bir cümle yenisiyle değişir). Bunlar maddeyi adıyla bulur
 *     (başlık ya da takma ad); tam bir eşleşme yoksa uygulanmaz, makbuzda
 *     nedeniyle "atlanan" olur.
 *   - 24 Ekim (kararı verilmiş viki düzeltmeleri: Erdal'ın takma adı, kökeni,
 *     ada kaydındaki paragraf): `takmaAdSil`, `alaniDegistir` (dolu künye
 *     alanı yenisiyle değişir; `eski` verilirse yalnız alan hâlâ o değerdeyse)
 *     ve `metindenSil` (metinden ya da bölümden bir paragraf / cümle çıkar;
 *     boşalan bölüm kalkar). 1 Aralık: kişinin "Cinsiyet" alanı da bununla dolar
 *     (`{ alan: "Cinsiyet", eski: "", deger: "Erkek" | "Kadın" }`); başka değer atlanır.
 *   - 2 Kasım (Kemal: "Uygula marka kartını da işlesin"): `markaKarti` (marka
 *     kartının, yani markanın bible'ının bir alanı: renk paleti, yazı, ton, örnek
 *     işler, kullanım kuralları, slogan). Logo ve moodboard görselleri bununla
 *     yazılmaz. `eski` verilirse alan yalnız hâlâ o değerdeyse değişir.
 *   - 4 Kasım (Kemal: ajans yeni viki maddesi önerebilsin, Kemal tek düğmeyle
 *     açsın): `yeniMadde` (`baslik` maddenin adı, `maddeTur` türü, `metin` madde
 *     metni, isteğe bağlı `baglar`: başka maddelere bağ). Aynı ad ve türde canlı
 *     madde varsa uygulanmış sayılır; aynı adla başka türde madde varsa atlanır.
 *   - 14 Kasım (Kemal: kart oyunu Oyunlar'a girmemiş, "Ajans eklesin"): `yeniOyun`
 *     (`baslik` oyunun KKM'deki geçici adı, `metin` isteğe bağlı not). Ürünler →
 *     Oyunlar listesine "Yeni oyun" düğmesinin açtığı kaydın aynısını açar. Aynı
 *     adla oyun varsa uygulanmış sayılır. 15 Kasım: `metin` varsa oyunun kartında
 *     görünen özete (`metadata.ozet`) de yazılır (yalnız yeni açılan oyunda).
 *   - 15 Kasım (Kemal, 14 Kasım: Düzada'daki ters "bulunduğu yer → The Imperial
 *     Kemsköy" bağı kalksın): `bagSil` (`bagKur`'un tersi; kaynak maddedeki o
 *     türden hedefe giden bağ çıkar, `ikiYonlu` ise hedefteki ters bağ da). Bağ
 *     yoksa uygulanmış sayılır.
 *   - 5 Kasım (Kemal viki maddelerine görsel seçti): `gorselEkle` (`deger`
 *     sitedeki görselin yolu, ör. `/viki/dondurmaci-kizlar-tabela.jpg`; görsel
 *     dosyası `public/viki/` altında durur). Maddenin görsel listesinin sonuna
 *     eklenir; aynısı zaten varsa uygulanmış sayılır. Yol `/viki/` ile
 *     başlamıyorsa atlanır.
 *   - 6 Kasım (Kemal: "senaryo kitabı, her bölüm bir bölüm"): `kitapBolumu`
 *     (`kitap` kitabın başlığı, `sira` bölümün sırası, `baslik` bölümün adı,
 *     `metin` bölümün yazısı). Kitap Kitap ekranındaki kitap kaydıdır
 *     (`kitap_proje`); o başlıkta kitap yoksa açılır. Aynı kitapta aynı adlı
 *     bölüm varsa metni ve sırası güncellenir, yoksa yeni bölüm (`kitap_bolum`,
 *     `metadata.bookId` + `chapterIndex`) eklenir. Bölümün adı Kitap ekranı
 *     gibi "Bölüm 3: Ad" diye yazılır; karşılaştırmada "Bölüm 3:" kısmı sayılmaz.
 *     19 Kasım: isteğe bağlı `eski` (bölümün beklenen yazısı). Verilirse ve bölümün
 *     yazısı ne `eski` ne de yeni `metin` ise Kemal bölümü bu arada değiştirmiştir:
 *     üzerine yazılmaz, listede "çakışma" diye görünür, Uygula atlar.
 *   - 16 Kasım (Kemal: Oyunlar'daki kartlar ve tasarım belgesi adımları boş, ajans
 *     doldurmak istiyor): `oyunKarti` (oyunun kartındaki `ozet`, `aciklama` ya da
 *     `depo` alanı; `oyun` oyunun adı ya da kimliği). Adı yazmaz, ad Kemal'in. `eski`
 *     verilir ve kayıttaki değer başkaysa çakışma olur, uygulanmaz. `gddBolumu`
 *     (`bolum` tasarım belgesinin adımı, `GDD_BOLUMLERI` kimliği; `metin` adımın
 *     yazısı). Adım hiç açılmamışsa ekrandaki "aç" düğmesinin açtığı kayıt açılır.
 *     Adım doluysa ve `eski` verilmemişse (ya da yazı `eski`den başkaysa) üzerine
 *     yazılmaz, çakışma olur. Çakışan karar listede "çakışma" diye görünür.
 *   - 16 Kasım'daki `kurucuBina` (Kurucu'da konan binayı taşı / sil) 23 Kasım'da kalktı
 *     (tek harita 11. adım: Kurucu silindi); dosyada kalan böyle bir satır listede görünmez.
 *   - 19 Kasım (Kemal: ajans zaman çizgisine dönem önerebilsin, "evet"): `donem`
 *     (`ad` dönemin adı, `bas` başlangıç yılı, isteğe bağlı `bit` bitiş yılı; yoksa ya
 *     da null ise açık uçlu). Zaman çizgisinin dönemleri `kkm_ayar` → `donemler`'e
 *     yazılır. `eski` yoksa eklenir: aynı adla dönem yoksa; aynı ad ve yıllarla varsa
 *     uygulanmış sayılır, başka yıllarla varsa çakışma olur. `eski` (`ad`, `bas`,
 *     `bit`) verilirse onu birebir tutan dönem yenisiyle değişir; tutan yoksa çakışma.
 *     Silme yok. Ayrıntı ve saf iş `donemKarari.ts`.
 *   - 24 Kasım (Kemal viki madde standardını onayladı): `bolumYaz` (`madde`, `bolum`
 *     bölümün başlığı, `metin`, isteğe bağlı `sira` (1 = ilk), `eski`, `eskiBaslik`).
 *     O başlıkta bölüm yoksa `sira`ya (yoksa sona) açılır; varsa ve boşsa ya da yazısı
 *     `eski` ile birebir aynıysa yazısı değişir, değilse çakışma (yeni bölüm de açılmaz).
 *     `eskiBaslik` bölümü o başlıkla bulur ve adını `bolum` yapar. `bolumSil` (`madde`,
 *     `bolum`, `eski`, isteğe bağlı `tekrar`): yazısı birebir `eski` olan bölüm çıkar;
 *     `tekrar` ise aynı bölümün kopyalarından ilki kalır. `gercekYer` (`madde`,
 *     `kaynakAdi`, `kaynakUrl`): madde "Gerçek yer" diye işaretlenir, başlığın yanındaki
 *     rozet kaynağı açar (`vikipediKaynagi.ts`). `alaniBosalt` (`madde`, `alan`, `eski`):
 *     künye alanı yalnız bugünkü değeri `eski` ise (ör. "Bilinmiyor") boşalır; alan boş
 *     yazıyla yazılır, metindeki "* Alan: Bilinmiyor" satırı da çıkar. Dördü de ikinci
 *     basışta bir şey yapmaz. Saf iş `vikiKarari.ts`.
 *   - 2 Aralık (Kemal: kişide "Yaşam" alanı kalktı, ayrı "Doğum" ve "Ölüm"): göç kararlarla
 *     yapılır. `alaniDegistir` `dogumYili` / `olumYili` alanına yazar (alan adı "Doğum",
 *     "Ölüm" ya da eski "Doğum yılı" da olur); boş alan, eski "Yaşam"dan okunan değerle dolu
 *     sayılmaz (`eski: ""` çalışır). Künyede olmayan `yasam` alanı yalnız `alaniBosalt` ve
 *     `alaniDegistir` için bulunur (`kunyeSorulari.ts` → `YASAM_ALANI`).
 *   - 24 Kasım (Kemal: "Feriha (Ercan)" maddesinin başlığı "Feriha Yıldız" olsun):
 *     `baslikDegistir` (`madde` kimlik ya da başlık, `eski` bugünkü başlık birebir,
 *     `yeni` yeni başlık). Başlık zaten `yeni` ise uygulanmış sayılır; başlık `eski`
 *     değilse ya da `yeni` başlıkta başka canlı madde varsa çakışma, uygulanmaz. Eski
 *     başlık ekrandan ad değiştirmedeki gibi `eskiAdlar` ve `adYayilacak`a girer (arama,
 *     metindeki bağlantılar kırılmaz; bağlar kimlikle). Saf iş `baslikKarari.ts`.
 *   - 3 Aralık (Kemal: "Yarınlara Umut Bağlayanlar" ile "… Serisi" tek kitap olsun): `kitapBirlestir`
 *     (`kitap` taşınacak kitabın adı, `hedefKitap` hedef kitabın adı, isteğe bağlı `sonraBolum` hedefte
 *     hangi bölümden sonra; yoksa sona). Bölümlerin kendisi taşınır (yazısına dokunulmaz), arkadakiler
 *     kayar; boşalan kitap kaydı silinir, adı hedefin `eskiAdlar`ına girer. Kitap ya da bölüm bulunamazsa
 *     çakışma. İkinci basışta bir şey yapmaz. Aynı gün `bolumTasi` (`bolum` bölümün kimliği ya da tam
 *     başlığı, `hedefKitap`, `sira` 1'den): tek bölüm o kitaba, o sıraya bağlanır; arkadakiler kayar, yazısına
 *     dokunulmaz; isteğe bağlı `yeniAd` başlığı "Bölüm N: yeniAd" yapar (ardından gelen `kitapBolumu` bu adla bulur).
 *     Aynı gün `kitapBolumu`na isteğe bağlı `durum` (bölümün durumu, ör. `taslak`) ve `kitapBolumuSil` (`kitap`,
 *     `bolum` tam başlık, `eski` yazısı birebir; tutmazsa çakışma, bölüm yoksa yapılmış).
 *     Zaten oradaysa uygulanmış sayılır; bölüm ya da kitap bulunamazsa çakışma. Saf iş `kitapBirlestir.ts`.
 *   - 8 Aralık (Kemal: "İlham kısmına konuştuklarımızdan örnek ilhamlar hazırlar mısın"): `ilhamEkle`
 *     (`baslik`, `ilhamTuru` `ilham` | `kaynak`, isteğe bağlı `baglanti`, `not`, `etiketler`, `bolum`
 *     ilhamın bölümü (`ilhamBolumleri.ts`), `baglar` marka, kurum, drop, ürün ya da viki maddesinin adı ya da
 *     kimliği). Ürünler → İlham ve kaynaklar'da ekranın "Kaydet"inin açtığı `ilham_madde`nin aynısını açar
 *     (görsel yok). Bulunamayan bağ atlanır, listede not olarak görünür. Aynı başlıkta canlı ilham kaydı varsa
 *     uygulanmış sayılır; tür ya da bölüm geçersizse çakışma. Saf iş `ilhamKarari.ts`.
 *   - 15 Aralık: bagKur'a isteğe bağlı `oneri` (bağ öneri olarak girer, soy ağacında kesik çizgi);
 *     `neden` bağın nedeni (`reason`) olur. Öneri bağı varsa yapılmış sayılır; onaylı bağ öneriye düşmez.
 *     Aynı gün isteğe bağlı `ara` (`[{ tarif, bag? }]`: kaynaktan hedefe yoldaki, vikide maddesi olmayan
 *     kişiler; `bag` kişinin yoldaki bir öncekine göre yeri: ebeveyni | çocuğu | kardeşi | eşi) ve `araSon`
 *     (hedefin son ara kişiye göre yeri). Madde açılmaz; soy ağacı ara kişileri boş "Adsız" kart çizer.
 *     `ikiYonlu`da ters kayda yol tersinden yazılır.
 *
 * Uygulanınca ajansın deposuna `kkm/uygulananlar/` altına bir makbuz yazılır;
 * ajansın akşam ve sabah raporu neyin işlendiğini oradan listeler.
 */

export const KARARLAR_YOLU = 'kkm/kararlar.json';
export const MAKBUZ_KLASORU = 'kkm/uygulananlar';

export type KararIslemi =
  | { kimlik: string; tur: 'sil'; id: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'alanaYaz'; anahtar: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'bagKur'; kaynak: string; hedef: string; bag: BagTuru; ikiYonlu?: boolean; oneri?: boolean; ara?: AraKisi[]; araSon?: AraBag; baslik: string; neden: string }
  | { kimlik: string; tur: 'bagSil'; kaynak: string; hedef: string; bag: BagTuru; ikiYonlu?: boolean; baslik: string; neden?: string }
  | { kimlik: string; tur: 'takmaAdEkle'; madde: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'metneEkle'; madde: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'gorselEkle'; madde: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'metniDegistir'; madde: string; eski: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'takmaAdSil'; madde: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'alaniDegistir'; madde: string; alan: string; eski?: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'metindenSil'; madde: string; eski: string; baslik: string; neden: string }
  /** 13 Kasım: künye ekranında olmayan eski bir alan (ör. merkezi, estDate, profile.konum); deger '' alanı boşaltır.
   *  Yalnız var olan yazı alanı değişir, yeni alan açılmaz; eski verilirse önce o değer aranır */
  | { kimlik: string; tur: 'eskiAlan'; madde: string; alan: string; eski?: string; deger: string; baslik: string; neden: string }
  | { kimlik: string; tur: 'markaKarti'; marka: string; alan: MarkaKartiAlani; eski?: string | string[]; deger: string | string[]; baslik: string; neden: string }
  | { kimlik: string; tur: 'yeniMadde'; baslik: string; maddeTur: string; metin?: string; baglar?: YeniMaddeBagi[]; neden?: string }
  | { kimlik: string; tur: 'yeniOyun'; baslik: string; metin?: string; neden?: string }
  | { kimlik: string; tur: 'kitapBolumu'; kitap: string; sira: number; baslik: string; metin: string; eski?: string; durum?: string; neden?: string }
  | { kimlik: string; tur: 'kitapBolumuSil'; kitap: string; bolum: string; eski: string; baslik?: string; neden?: string }
  | { kimlik: string; tur: 'oyunKarti'; oyun: string; alan: OyunKartiAlani; eski?: string; deger: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'gddBolumu'; oyun: string; bolum: string; eski?: string; metin: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'donem'; ad: string; bas: number; bit?: number | null; eski?: DonemYillari; baslik: string; neden?: string }
  | { kimlik: string; tur: 'bolumYaz'; madde: string; bolum: string; metin: string; sira?: number; eski?: string; eskiBaslik?: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'bolumSil'; madde: string; bolum: string; eski: string; tekrar?: boolean; baslik: string; neden?: string }
  | { kimlik: string; tur: 'gercekYer'; madde: string; kaynakAdi: string; kaynakUrl: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'alaniBosalt'; madde: string; alan: string; eski: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'baslikDegistir'; madde: string; eski: string; yeni: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'kitapBirlestir'; kitap: string; hedefKitap: string; sonraBolum?: string; baslik: string; neden?: string }
  | { kimlik: string; tur: 'bolumTasi'; bolum: string; hedefKitap: string; sira: number; baslik: string; yeniAd?: string; neden?: string }
  | IlhamEkleIslemi;

type BaslikDegistirIslemi = Extract<KararIslemi, { tur: 'baslikDegistir' }>;

type VikiStandardiIslemi = Extract<KararIslemi, { tur: 'bolumYaz' | 'bolumSil' | 'gercekYer' | 'alaniBosalt' }>;

type KitapBolumuIslemi = Extract<KararIslemi, { tur: 'kitapBolumu' }>;

/** "Bölüm 3: Devir teslim" → "Devir teslim" (Kitap ekranı bölüme sırasını önüne yazar) */
const bolumAdi = (t: string) => (t || '').replace(/^\s*bölüm\s+\d+\s*[:.\-–—]\s*/i, '').trim();
/** Bölümün kayıttaki başlığı */
export const bolumBasligi = (sira: number, baslik: string) => `Bölüm ${sira}: ${bolumAdi(baslik)}`;

/** Aynı başlıklı canlı kitaplar (Kitap ekranının listesiyle aynı süzgeç) */
const kitaplar = (items: Item[], ad: string) =>
  items.filter(i => i.area === 'kitap' && i.type === 'kitap_proje' && !i.archived && kucuk(i.title) === kucuk(ad));
/** Kitaptaki aynı adlı canlı bölümler */
const bolumler = (items: Item[], kitapId: string, ad: string) =>
  items.filter(i => i.area === 'kitap' && i.type === 'kitap_bolum' && !i.archived && i.metadata?.bookId === kitapId
    && kucuk(bolumAdi(i.title)) === kucuk(bolumAdi(ad)));

const kitapBolumuGecerli = (i: KitapBolumuIslemi) =>
  !!i.kitap?.trim() && !!bolumAdi(i.baslik || '') && typeof i.metin === 'string' && !!i.metin.trim()
  && typeof i.sira === 'number' && Number.isInteger(i.sira) && i.sira > 0;

/** Ne değişecek (saf iş): kitap açılacak mı, bölüm yeni mi, güncellenecek mi */
export function kitapBolumuPlani(items: Item[], i: KitapBolumuIslemi) {
  const k = kitaplar(items, i.kitap);
  const kitap = k.length === 1 ? k[0] : null;
  const b = kitap ? bolumler(items, kitap.id, i.baslik) : [];
  const bolum = b.length === 1 ? b[0] : null;
  // 19 Kasım: `eski` verilmişse bölümün yazısı ne o ne de yenisiyse Kemal bu arada değiştirmiştir; üzerine yazılmaz
  const simdi = (bolum?.notes || '').trim();
  const cakisma = !!bolum && i.eski !== undefined && simdi !== i.eski.trim() && simdi !== (i.metin || '').trim()
    ? 'bölümün yazısı bu arada değişmiş; üzerine yazılmaz' : null;
  return { kitap, cokKitap: k.length > 1, bolum, cokBolum: b.length > 1, cakisma };
}

/** Önizleme satırı: ne değişecek ve metnin başı (uzun senaryo kısaltılır) */
export function kitapBolumuOnizleme(items: Item[], i: KitapBolumuIslemi, sinir = 180): string {
  const p = kitapBolumuPlani(items, i);
  const kitap = p.cokKitap ? `"${i.kitap}" adıyla birden çok kitap var, atlanır`
    : p.kitap ? `"${i.kitap}" kitabına` : `"${i.kitap}" kitabı yeni açılır;`;
  const bolum = p.cokBolum ? 'aynı adla birden çok bölüm var, atlanır'
    : p.cakisma ? `Çakışma, uygulanmaz: ${p.cakisma}.`
    : p.bolum ? `${i.sira}. bölümün metni güncellenir` : `${i.sira}. bölüm eklenir`;
  const durum = i.durum?.trim() && p.bolum?.status !== i.durum.trim() ? ` (durumu: ${i.durum.trim()})` : '';
  const m = (i.metin || '').replace(/\s+/g, ' ').trim();
  const kisa = m.length > sinir ? `${m.slice(0, sinir).trimEnd()}… (${m.length} harf)` : m;
  return `${kitap} ${bolum}${durum} → ${kisa}`;
}

/**
 * Ajansın `kitapBolumuSil` kararı (3 Aralık, Kemal: ajansın yanlış adla açtığı "Bölüm 8: Karanlık gece 2"):
 * `kitap` adındaki kitapta tam başlığı `bolum` olan bölüm (başlık "Bölüm N:" dahil birebir, büyük-küçük harf
 * farkı sayılmaz) yalnız yazısı `eski` ile birebir aynıysa silinir; yazısı değişmişse çakışma. Bölüm yoksa
 * yapılmış sayılır (ikinci basışta bir şey yapmaz).
 */
export function kitapBolumuSilPlani(items: Item[], i: { kitap: string; bolum: string; eski: string }) {
  const k = kitaplar(items, i.kitap || '');
  if (k.length !== 1) return { yapildi: false, bolum: null as Item | null, cakisma: k.length ? `"${i.kitap}" adıyla birden çok kitap var` : `"${i.kitap}" kitabı bulunamadı` };
  const b = items.filter(x => x.area === 'kitap' && x.type === 'kitap_bolum' && !x.archived && x.metadata?.bookId === k[0].id
    && kucuk(x.title) === kucuk(i.bolum || ''));
  if (!b.length) return { yapildi: true, bolum: null as Item | null, cakisma: null };
  if (b.length > 1) return { yapildi: false, bolum: null as Item | null, cakisma: `"${i.bolum}" başlığında birden çok bölüm var` };
  if ((b[0].notes || '').trim() !== (i.eski || '').trim()) return { yapildi: false, bolum: b[0], cakisma: 'bölümün yazısı bu arada değişmiş; silinmez' };
  return { yapildi: false, bolum: b[0], cakisma: null as string | null };
}

export function kitapBolumuSilOnizleme(items: Item[], i: { kitap: string; bolum: string; eski: string }): string {
  const p = kitapBolumuSilPlani(items, i);
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}.`;
  if (p.yapildi) return `"${i.bolum}" zaten yok`;
  const kelime = (p.bolum!.notes || '').trim().split(/\s+/).filter(Boolean).length;
  return `"${i.kitap}" kitabından "${p.bolum!.title}" silinir (${kelime} kelime)`;
}

/** `yeniMadde`nin bağı: hedef maddenin kimliği ya da adı; `ikiYonlu` ise bağ hedefe de yazılır */
export interface YeniMaddeBagi { hedef: string; bag: BagTuru; ikiYonlu?: boolean }

/** `maddeTur` viki türü mü (kimliği ya da ekrandaki adı); değilse null */
export function maddeTuru(t: string): ItemType | null {
  const a = kucuk(t || '');
  return WIKI_TYPES.find(x => kucuk(x) === a || kucuk(TYPE_LABELS[x] || '') === a) || null;
}

/** Aynı adla canlı viki maddeleri */
const ayniAdli = (items: Item[], ad: string) =>
  items.filter(i => !i.archived && !i.isProposal && WIKI_TYPES.includes(i.type) && kucuk(i.title) === kucuk(ad));

/** Aynı adla canlı oyun kayıtları (Ürünler → Oyunlar) */
const ayniAdliOyun = (items: Item[], ad: string) =>
  items.filter(i => i.type === 'oyun_tanitim' && !i.archived && kucuk(i.title) === kucuk(ad));

type OyunKartiIslemi = Extract<KararIslemi, { tur: 'oyunKarti' }>;
type GddBolumuIslemi = Extract<KararIslemi, { tur: 'gddBolumu' }>;

/** `oyunKarti` ile yazılabilen kart alanları (Oyunlar → oyunun kartı); ad yok, ad Kemal'in */
export const OYUN_KARTI_ALANLARI = { ozet: 'Özet', aciklama: 'Açıklama', depo: 'Oyunun deposu' } as const;
export type OyunKartiAlani = keyof typeof OYUN_KARTI_ALANLARI;

/** Oyunu bulur: kimliği, kayıt başlığı ya da kartındaki adıyla; tek eşleşme yoksa null */
export function oyunBul(items: Item[], ad: string): Item | null {
  const canli = items.filter(i => i.type === 'oyun_tanitim' && !i.archived);
  const kimlikle = canli.find(i => i.id === (ad || '').trim());
  if (kimlikle) return kimlikle;
  const bas = ayniAdliOyun(items, ad);
  if (bas.length) return bas.length === 1 ? bas[0] : null;
  const adla = canli.filter(i => kucuk(String((i.metadata as Record<string, unknown> | undefined)?.ad || '')) === kucuk(ad));
  return adla.length === 1 ? adla[0] : null;
}

/** Kart alanının yazılacak hâli (depo "sahip/depo" biçimine çevrilir); geçersizse null */
function oyunKartiDegeri(alan: string, deger: unknown): string | null {
  if (!(alan in OYUN_KARTI_ALANLARI) || typeof deger !== 'string' || !deger.trim()) return null;
  return alan === 'depo' ? depoAdi(deger) : deger.trim();
}
const oyunKartiSimdi = (m: Item, alan: string) => String((m.metadata as Record<string, unknown> | undefined)?.[alan] ?? '').trim();

/** Ne olacak (saf iş): oyun, yazılacak değer, kayıttaki değer ve çakışma nedeni */
export function oyunKartiPlani(items: Item[], i: OyunKartiIslemi) {
  const oyun = oyunBul(items, i.oyun);
  const deger = oyunKartiDegeri(i.alan, i.deger);
  const simdi = oyun ? oyunKartiSimdi(oyun, i.alan) : '';
  const eski = i.eski === undefined ? undefined : (i.alan === 'depo' && i.eski.trim() ? depoAdi(i.eski) ?? i.eski.trim() : i.eski.trim());
  const yapildi = !!oyun && deger !== null && kucuk(simdi) === kucuk(deger);
  const cakisma = !oyun ? `oyun bulunamadı ya da aynı adla birden çok var (${i.oyun})`
    : deger === null ? `"${i.alan}" kartta yazılabilen bir alan değil ya da değer boş`
    : !yapildi && eski !== undefined && kucuk(simdi) !== kucuk(eski) ? `kartta bu alan bu arada değişmiş (kayıtta: ${simdi || 'boş'})`
    : null;
  return { oyun, deger, simdi, yapildi, cakisma };
}

/** Tasarım belgesi adımı: kimliği ya da ekrandaki adıyla */
const gddAdimi = (b: string) => GDD_BOLUMLERI.find(x => x.id === (b || '').trim() || kucuk(x.ad) === kucuk(b || '')) || null;

/** Ne olacak (saf iş): oyun, adım, adımın kaydı (yoksa açılır) ve çakışma nedeni */
export function gddBolumuPlani(items: Item[], i: GddBolumuIslemi) {
  const oyun = oyunBul(items, i.oyun);
  const adim = gddAdimi(i.bolum);
  const metin = typeof i.metin === 'string' ? i.metin.trim() : '';
  const kayitlar = oyun && adim ? gddBolumleri(items, oyun.id).filter(b => (b.metadata as Record<string, unknown> | undefined)?.bolumId === adim.id) : [];
  const kayit = kayitlar.length === 1 ? kayitlar[0] : null;
  const simdi = (kayit?.notes || '').trim();
  const yapildi = !!kayit && !!metin && simdi === metin;
  const cakisma = !oyun ? `oyun bulunamadı ya da aynı adla birden çok var (${i.oyun})`
    : !adim ? `"${i.bolum}" tasarım belgesinin bir adımı değil`
    : !metin ? 'metin boş'
    : kayitlar.length > 1 ? `bu adım için birden çok kayıt var (${adim.ad})`
    : !yapildi && simdi && (i.eski === undefined || simdi !== i.eski.trim()) ? (i.eski === undefined ? 'adım dolu; üzerine yazılmaz' : 'adımın yazısı bu arada değişmiş')
    : null;
  return { oyun, adim, metin, kayit, simdi, yapildi, cakisma };
}

/** Onay listesindeki satır: hangi oyun, hangi alan ya da adım, ne yazılacak; çakışma varsa başta */
export function oyunKarariOnizleme(items: Item[], i: OyunKartiIslemi | GddBolumuIslemi, sinir = 180): string {
  const kisalt = (s: string) => { const m = (s || '').replace(/\s+/g, ' ').trim(); return m.length > sinir ? `${m.slice(0, sinir).trimEnd()}… (${m.length} harf)` : m; };
  if (i.tur === 'oyunKarti') {
    const p = oyunKartiPlani(items, i);
    const ad = p.oyun ? (oyunKartiSimdi(p.oyun, 'ad') || p.oyun.title) : i.oyun;
    const yer = `${ad} · ${OYUN_KARTI_ALANLARI[i.alan] || i.alan}`;
    if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}. ${yer} → ${kisalt(String(i.deger ?? ''))}`;
    return `${yer}: ${p.simdi ? `${kisalt(p.simdi)} → ` : ''}${kisalt(p.deger || '')}`;
  }
  const p = gddBolumuPlani(items, i);
  const ad = p.oyun ? (oyunKartiSimdi(p.oyun, 'ad') || p.oyun.title) : i.oyun;
  const yer = `${ad} · Tasarım belgesi · ${p.adim?.ad || i.bolum}`;
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}. ${yer} → ${kisalt(p.metin)}`;
  return `${yer}${p.kayit ? (p.simdi ? ' (yazısı değişir)' : '') : ' (adım açılır)'} → ${kisalt(p.metin)}`;
}

/** Yeni maddenin kaydı (saf iş): bağlar çözülür, uymayan ya da bulunamayan bağ `atlanan`a */
export function yeniMaddeKaydi(items: Item[], islem: Extract<KararIslemi, { tur: 'yeniMadde' }>, id: string) {
  const tur = maddeTuru(islem.maddeTur) as ItemType;
  const relations: Array<{ targetId: string; type: BagTuru }> = [];
  const tersBaglar: Array<{ hedef: Item; bag: BagTuru }> = [];
  const atlanan: string[] = [];
  for (const b of Array.isArray(islem.baglar) ? islem.baglar : []) {
    const h = b && typeof b.hedef === 'string' ? maddeBul(items, b.hedef) : null;
    if (!h) { atlanan.push(`bağ kurulmadı: ${b?.hedef || '?'} bulunamadı ya da aynı adla birden çok var`); continue; }
    if (!bagUygun(b.bag, tur, h.type) || (b.ikiYonlu && !bagUygun(b.bag, h.type, tur))) { atlanan.push(`bağ kurulmadı: "${b.bag}" bu iki türe uymuyor (${h.title})`); continue; }
    if (!relations.some(r => r.targetId === h.id && r.type === b.bag)) relations.push({ targetId: h.id, type: b.bag });
    if (b.ikiYonlu) tersBaglar.push({ hedef: h, bag: b.bag });
  }
  const yeni: Omit<Item, 'createdAt' | 'updatedAt' | 'userId'> & { id: string } = {
    id, title: islem.baslik.trim(), area: 'duzada', type: tur, status: 'Fikir', priority: 'orta',
    tags: [], links: [], notes: (islem.metin || '').trim(), images: [], isProposal: false, archived: false,
    metadata: relations.length ? { relations } : {}
  };
  return { yeni, tersBaglar, atlanan };
}

/** `markaKarti` ile yazılabilen kart alanları; listeler dizi, ötekiler metin */
export const MARKA_KARTI_ALANLARI = {
  colorPalette: 'Renk paleti', selectedFont: 'Yazı', voiceTone: 'Ton', exemplaryWorks: 'Örnek işler',
  usageRulesDo: 'Yap', usageRulesDont: 'Yapma', slogan: 'Slogan',
} as const;
export type MarkaKartiAlani = keyof typeof MARKA_KARTI_ALANLARI;
const LISTE_ALANLARI: MarkaKartiAlani[] = ['colorPalette', 'exemplaryWorks', 'usageRulesDo', 'usageRulesDont'];

/** Değeri alanın biçimine çevirir (liste alanına tek metin gelirse satırlara böler); geçersizse null */
function kartDegeri(alan: string, deger: unknown): string | string[] | null {
  if (!(alan in MARKA_KARTI_ALANLARI)) return null;
  if (LISTE_ALANLARI.includes(alan as MarkaKartiAlani)) {
    const l = Array.isArray(deger) ? deger : String(deger ?? '').split('\n');
    const t = l.map(x => String(x).trim()).filter(Boolean);
    return t.length ? t : null;
  }
  const t = Array.isArray(deger) ? deger.join(' ').trim() : String(deger ?? '').trim();
  return t || null;
}
const kartAyni = (a: unknown, b: unknown) =>
  JSON.stringify(Array.isArray(a) ? a.map(x => kucuk(String(x))) : kucuk(String(a ?? '')))
  === JSON.stringify(Array.isArray(b) ? b.map(x => kucuk(String(x))) : kucuk(String(b ?? '')));
const kartBirebir = (a: unknown, b: unknown) =>
  JSON.stringify(Array.isArray(a) ? a.map(x => String(x).trim()) : String(a ?? '').trim())
  === JSON.stringify(Array.isArray(b) ? b.map(x => String(x).trim()) : String(b ?? '').trim());
const kartAlani = (m: Item, alan: string): unknown => (m.metadata?.brandKit as unknown as Record<string, unknown> | undefined)?.[alan];
const bosMu = (v: unknown) => (Array.isArray(v) ? v.length === 0 : !String(v ?? '').trim());

/** Metindeki "* Yaşam: …" satırının değeri (başlık birebir) */
const yasamSatiri = (m: Item): string =>
  parseKunye(m).fields.find(x => kucuk(x.label) === kucuk(YASAM_ALANI.label))?.value.trim() || '';

/** `alaniDegistir` için maddenin künye alanı (kimliği ya da adıyla); metin ve başlık değil */
function kunyeAlani(m: Item, alan: string) {
  const a = kucuk(alan);
  const anahtar = schemaKeyFor(m.type) || '';
  // Kişinin kalkan "Yaşam" alanı (2 Aralık): künyede yok ama göç için okunur ve boşaltılır
  const yasam = anahtar === 'kisi' && (a === kucuk(YASAM_ALANI.id) || a === kucuk(YASAM_ALANI.label))
    ? { id: YASAM_ALANI.id, label: YASAM_ALANI.label, fieldPath: YASAM_ALANI.fieldPath, esAdlar: [] as string[] } : null;
  const f = yasam || semaAlanlari(anahtar).find(x => (kucuk(x.id) === a || kucuk(x.label) === a
    || (x.esAdlar || []).some(e => kucuk(e) === a)) && x.fieldPath.startsWith('metadata.'));
  if (!f) return null;
  // 14 Kasım: ekrandaki değer değil kayıttaki ham değer (Mahalle ekranda "Çiftlik Mahallesi", kayıtta "çiftlik";
  // karşılaştırma ekrandakine bakınca karar uygulandıktan sonra da listede dönüp duruyordu)
  const ham = f.fieldPath.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), m as unknown);
  // Kayıtta boşsa ekrandakine bakılır: değer metindeki "* Konum: …" satırından da gelebilir (14 Kasım: yoksa
  // metinden gelen eski kararlar "uygulanmamış" sanılıp listeye geri dönüyordu)
  const hamYazi = typeof ham === 'string' || typeof ham === 'number' ? String(ham).trim() : '';
  // `yasamsiz`: boş Doğum / Ölüm eski "Yaşam"dan doldurulmuş görünmesin (göç kararı "zaten yapılmış" sanılmasın)
  const deger = hamYazi || (yasam ? yasamSatiri(m)
    : getKunyeFields(m, { includeEmpty: true, includeSecrets: true, yasamsiz: true }).find(x => x.id === f.id)?.value || '');
  return { yol: f.fieldPath, deger, ham: hamYazi, adlar: [f.label, ...(f.esAdlar || [])] };
}

/** `alaniBosalt`: ne olacak (saf iş); `yeni` boşaltılmış madde (kayıttaki alan '' olur, metindeki satır çıkar) */
function alaniBosaltHesabi(items: Item[], i: Extract<KararIslemi, { tur: 'alaniBosalt' }>) {
  const m = maddeBul(items, i.madde);
  const a = m && kunyeAlani(m, i.alan);
  if (!m) return { m, a, yapildi: false, cakisma: `madde bulunamadı ya da aynı adla birden çok var (${i.madde})`, yeni: null as Item | null };
  if (!a) return { m, a, yapildi: false, cakisma: `"${i.alan}" bu türün künyesinde yok`, yeni: null as Item | null };
  if (typeof i.eski !== 'string' || !i.eski.trim()) return { m, a, yapildi: false, cakisma: 'eski değer verilmemiş', yeni: null as Item | null };
  const p = alaniBosaltPlani(a.deger, i.eski);
  if (p.yapildi) return { m, a, yapildi: true, cakisma: null, yeni: null as Item | null };
  if (p.eskimis) return { m, a, yapildi: false, cakisma: `alan bu arada değişmiş (şimdi: ${a.deger})`, yeni: null as Item | null };
  let yeni: Item = a.ham ? alanaYaz(m, a.yol, '') : m;
  const notes = kunyeSatiriCikar(yeni.notes || '', e => a.adlar.some(ad => basliklarEslesir(e, ad)), i.eski);
  if (notes !== null) yeni = { ...yeni, notes };
  return { m, a, yapildi: false, cakisma: null, yeni: yeni === m ? null : yeni };
}

/** Viki standardı kararının planı (yeni bölüm kimliği `yeniId`) */
function vikiStandardiPlani(items: Item[], i: VikiStandardiIslemi, yeniId = 'bolum') {
  if (i.tur === 'alaniBosalt') {
    const h = alaniBosaltHesabi(items, i);
    return { m: h.m, yapildi: h.yapildi, cakisma: h.cakisma || (!h.yapildi && !h.yeni ? 'alan kayıtta ve metinde bulunamadı' : null), yeni: h.yeni,
      ne: h.a ? `${i.alan}: ${h.a.deger || 'boş'} → boş` : '' };
  }
  const m = maddeBul(items, i.madde);
  const p = i.tur === 'bolumYaz' ? bolumYazPlani(m, i, yeniId) : i.tur === 'bolumSil' ? bolumSilPlani(m, i) : null;
  if (p) return { m, yapildi: p.yapildi, cakisma: p.cakisma, ne: p.ne, yeni: m && p.bolumler ? { ...m, metadata: { ...(m.metadata || {}), wikiSections: p.bolumler } as Item['metadata'] } : null };
  const g = gercekYerPlani(m, i as Extract<KararIslemi, { tur: 'gercekYer' }>);
  return { m, yapildi: g.yapildi, cakisma: g.cakisma, ne: g.ne, yeni: m && g.metadata ? { ...m, metadata: g.metadata } : null };
}

/** Onay listesindeki satır: hangi madde, ne değişecek; çakışma varsa başta */
export function vikiKarariOnizleme(items: Item[], i: VikiStandardiIslemi, sinir = 180): string {
  const kisalt = (s: string) => { const t = (s || '').replace(/\s+/g, ' ').trim(); return t.length > sinir ? `${t.slice(0, sinir).trimEnd()}… (${t.length} harf)` : t; };
  const p = vikiStandardiPlani(items, i);
  const ad = p.m?.title || i.madde;
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}. ${ad}`;
  if (p.yapildi) return `${ad}: zaten yapılmış`;
  if (i.tur === 'bolumYaz') return `${ad} · ${p.ne} → ${kisalt(i.metin)}`;
  if (i.tur === 'bolumSil') return `${ad} · ${p.ne}: ${kisalt(i.eski)}`;
  if (i.tur === 'gercekYer') return `${ad} · ${p.ne} · ${i.kaynakUrl}`;
  return `${ad} · ${p.ne}`;
}

/** `baslikDegistir`: ne olacak (saf iş `baslikKarari.ts`) */
const baslikPlani = (items: Item[], i: BaslikDegistirIslemi) => baslikDegistirPlani(maddeBul(items, i.madde || ''), items, i);

/** Onay listesindeki satır: "Başlık: eski → yeni"; çakışma ya da yapılmışsa o */
export function baslikKarariOnizleme(items: Item[], i: BaslikDegistirIslemi): string {
  const p = baslikPlani(items, i);
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}. Başlık: ${i.eski} → ${i.yeni}`;
  if (p.yapildi) return `Başlık: ${i.yeni} (zaten yapılmış)`;
  return `Başlık: ${i.eski} → ${i.yeni}`;
}

const bolumlerOf = (m: Item) => ((m.metadata?.wikiSections as Array<{ content?: string }> | undefined) || []);
/** Metin ya da bölümlerden birinde geçiyor mu */
const metindeVar = (m: Item, parca: string) => (m.notes || '').includes(parca) || bolumlerOf(m).some(b => String(b.content || '').includes(parca));
/** Parçayı çıkarır, kalan boş satırları toplar */
const parcaCikar = (metin: string, parca: string) => metin.replace(parca, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/** Künye ekranında olmayan alanlar: korunanlar dışında, metadata içinde nokta yolu (profile.konum) */
const KORUNAN_ALANLAR = new Set(['relations', 'wikiSections', 'brandKit', 'aliases', 'eskiAdlar', 'images', 'depo']);
function eskiAlanDegeri(m: Item, yol: string): string | null {
  const p = yol.split('.');
  if (!p.length || KORUNAN_ALANLAR.has(p[0])) return null;
  let v: unknown = m.metadata;
  for (const k of p) { if (!v || typeof v !== 'object') return null; v = (v as Record<string, unknown>)[k]; }
  return typeof v === 'string' || typeof v === 'number' ? String(v) : null;
}
function eskiAlanaYaz(m: Item, yol: string, deger: string): Item {
  const p = yol.split('.');
  const kopya = (o: unknown) => ({ ...((o && typeof o === 'object') ? o as Record<string, unknown> : {}) });
  const md = kopya(m.metadata);
  let ic = md;
  for (const k of p.slice(0, -1)) { ic[k] = kopya(ic[k]); ic = ic[k] as Record<string, unknown>; }
  ic[p[p.length - 1]] = deger;
  return { ...m, metadata: md as Item['metadata'] };
}

const kucuk = (s: string) => (s || '').trim().replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

/**
 * 8 Aralık (İskele Koyu, "Bulunduğu Mahalleden" → "Bulunduğu mahalleden"): yalnız büyük / küçük harfi
 * düzelten karar. Bunda "zaten yapılmış mı" birebir bakılır; yoksa harf farkı görmeyen karşılaştırma kararı
 * uygulanmış sanıp listeden düşürüyordu. Öbür kararlar eskisi gibi harf farkına bakmaz (14 Kasım: ham değer).
 */
const yalnizHarfFarki = (eski: unknown, deger: unknown) =>
  typeof eski === 'string' && typeof deger === 'string' && kucuk(eski) === kucuk(deger) && eski.trim() !== deger.trim();
const degerTutar = (simdi: string, deger: string, eski?: string) =>
  (yalnizHarfFarki(eski, deger) ? (simdi || '').trim() === (deger || '').trim() : kucuk(simdi) === kucuk(deger));

/**
 * Maddeyi bulur: önce kimliğiyle (2 Kasım: aynı adla iki kayıt olunca, ör.
 * Dondurmacı Kızlar mekânı ve markası, ajans kimlik yazar), sonra başlık,
 * sonra takma ad; tek bir eşleşme yoksa null
 */
export function maddeBul(items: Item[], ad: string): Item | null {
  const a = kucuk(ad);
  const canli = items.filter(i => !i.archived && !i.isProposal && i.type !== 'aday');
  const kimlikle = canli.find(i => i.id === ad.trim());
  if (kimlikle) return kimlikle;
  const bas = canli.filter(i => kucuk(i.title) === a);
  if (bas.length) return bas.length === 1 ? bas[0] : null;
  const tak = canli.filter(i => takmaAdlar(i).some(t => kucuk(t) === a));
  return tak.length === 1 ? tak[0] : null;
}

const bagVar = (k: Item, hedefId: string, bag: string) =>
  ((k.metadata?.relations as Array<Record<string, unknown>> | undefined) || []).some(r => r?.targetId === hedefId && r.type === bag && !r.isProposal);
/** Öneri olsun olmasın o türden bağ var mı (`bagKur` + `oneri`) */
const bagVarHerhangi = (k: Item, hedefId: string, bag: string) =>
  ((k.metadata?.relations as Array<Record<string, unknown>> | undefined) || []).some(r => r?.targetId === hedefId && r.type === bag);

/** Kaynak maddeden hedefe giden o türden bağları çıkarır (öneri olanlar dahil); bağ yoksa null */
function bagCikar(kaynak: Item, hedefId: string, bag: string): Item | null {
  const eski = (kaynak.metadata?.relations as Array<Record<string, unknown>> | undefined) || [];
  const kalan = eski.filter(r => !(r?.targetId === hedefId && r.type === bag));
  if (kalan.length === eski.length) return null;
  return { ...kaynak, metadata: { ...(kaynak.metadata || {}), relations: kalan } as Item['metadata'], updatedAt: Date.now() };
}

/** Bu iş zaten uygulanmış mı (madde bulunamazsa hayır: denenir, makbuza neden yazılır) */
function yapilmis(items: Item[], i: KararIslemi): boolean {
  if (i.tur === 'bagKur') {
    const k = maddeBul(items, i.kaynak), h = maddeBul(items, i.hedef);
    // Öneri bağı (15 Aralık): öneri olarak yazılmış bağ da yapılmış sayılır
    const varMi = (m: Item, hedefId: string) => (i.oneri ? bagVarHerhangi : bagVar)(m, hedefId, i.bag);
    return !!k && !!h && varMi(k, h.id) && (!i.ikiYonlu || varMi(h, k.id));
  }
  if (i.tur === 'bagSil') {
    const k = maddeBul(items, i.kaynak), h = maddeBul(items, i.hedef);
    return !!k && !!h && !bagCikar(k, h.id, i.bag) && (!i.ikiYonlu || !bagCikar(h, k.id, i.bag));
  }
  if (i.tur === 'takmaAdEkle') {
    const m = maddeBul(items, i.madde);
    return !!m && (kucuk(m.title) === kucuk(i.deger) || takmaAdlar(m).some(t => kucuk(t) === kucuk(i.deger)));
  }
  if (i.tur === 'metneEkle') { const m = maddeBul(items, i.madde); return !!m && (m.notes || '').includes(i.deger.trim()); }
  if (i.tur === 'gorselEkle') { const m = maddeBul(items, i.madde); return !!m && (m.images || []).includes(i.deger.trim()); }
  // 13 Kasım: metin ya da bölümlerden birinde (Stadyum Mahallesi)
  // 14 Kasım: eski cümle artık metinde yoksa (sonraki bir karar sildi ya da değiştirdi) karar eskimiştir; listeye dönmez
  if (i.tur === 'metniDegistir') { const m = maddeBul(items, i.madde); return !!m && (!metindeVar(m, i.eski) || (i.deger.includes(i.eski) && metindeVar(m, i.deger.trim()))); }
  if (i.tur === 'eskiAlan') { const m = maddeBul(items, i.madde); const v = m && eskiAlanDegeri(m, i.alan); return v !== null && v !== undefined && degerTutar(v, i.deger, i.eski); }
  if (i.tur === 'takmaAdSil') { const m = maddeBul(items, i.madde); return !!m && !takmaAdlar(m).some(t => kucuk(t) === kucuk(i.deger)); }
  if (i.tur === 'alaniDegistir') { const m = maddeBul(items, i.madde); const a = m && kunyeAlani(m, i.alan); return !!a && degerTutar(a.deger, i.deger, i.eski); }
  if (i.tur === 'metindenSil') { const m = maddeBul(items, i.madde); return !!m && !!i.eski?.trim() && !metindeVar(m, i.eski); }
  if (i.tur === 'markaKarti') {
    const m = maddeBul(items, i.marka); const d = kartDegeri(i.alan, i.deger);
    if (!m || d === null) return false;
    // 8 Aralık: yalnız harf düzelten kart kararı birebir karşılaştırılır (alaniDegistir'deki gibi)
    const e = i.eski === undefined ? null : kartDegeri(i.alan, i.eski);
    return e !== null && kartAyni(e, d) && !kartBirebir(e, d) ? kartBirebir(kartAlani(m, i.alan), d) : kartAyni(kartAlani(m, i.alan), d);
  }
  if (i.tur === 'yeniMadde') { const t = maddeTuru(i.maddeTur); return !!t && ayniAdli(items, i.baslik).some(m => m.type === t); }
  if (i.tur === 'yeniOyun') return ayniAdliOyun(items, i.baslik).length > 0;
  if (i.tur === 'oyunKarti') return oyunKartiPlani(items, i).yapildi;
  if (i.tur === 'gddBolumu') return gddBolumuPlani(items, i).yapildi;
  if (i.tur === 'donem') return donemPlani(donemleriOku(items), i).yapildi;
  if (i.tur === 'bolumYaz' || i.tur === 'bolumSil' || i.tur === 'gercekYer' || i.tur === 'alaniBosalt') return vikiStandardiPlani(items, i).yapildi;
  if (i.tur === 'baslikDegistir') return baslikPlani(items, i).yapildi;
  if (i.tur === 'kitapBirlestir') return kitapBirlestirPlani(items, i).yapildi;
  if (i.tur === 'bolumTasi') return bolumTasiPlani(items, i).yapildi;
  if (i.tur === 'kitapBolumu') {
    const { bolum } = kitapBolumuPlani(items, i);
    return !!bolum && (bolum.notes || '').trim() === (i.metin || '').trim() && bolum.metadata?.chapterIndex === i.sira
      && (!i.durum?.trim() || bolum.status === i.durum.trim());
  }
  if (i.tur === 'kitapBolumuSil') return kitapBolumuSilPlani(items, i).yapildi;
  if (i.tur === 'ilhamEkle') return ilhamYapilmis(items, i);
  return false;
}

export interface KararDosyasi { olusturuldu: string; islemler: KararIslemi[] }

/** Ajansın kararlarını gizli depodan okur; dosya yoksa null */
export async function kararlariOku(anahtar: string): Promise<KararDosyasi | null> {
  try {
    const d = await ajansDosyasiOku(anahtar, KARARLAR_YOLU);
    const k = JSON.parse(base64Coz(d.content || '')) as Partial<KararDosyasi>;
    return { olusturuldu: k.olusturuldu || '', islemler: Array.isArray(k.islemler) ? k.islemler : [] };
  } catch (e) {
    // 404 iki şey olabilir: dosya yok ya da anahtar depoyu hiç göremiyor (2 Kasım'da ekran "henüz karar yok"
    // diyordu). Okuma sınırı ve izin (403) "dosya yok" sayılmaz (3 Aralık), olduğu gibi gösterilir.
    return dosyaYoksa(anahtar, AJANS_DEPOSU, e, null);
  }
}

/** Bugün hâlâ yapılabilecek işler (ikinci basışta boş döner) */
export function gecerliIslemler(items: Item[], islemler: KararIslemi[]): KararIslemi[] {
  const kimlik = new Map(items.map(i => [i.id, i]));
  const bosluklar = new Map(bosluklariCikar(items, { yazilabilirler: true }).map(b => [b.anahtar, b]));
  return islemler.filter(i => {
    if (i.tur === 'sil') { const k = kimlik.get(i.id); return !!k && k.type === 'aday' && !k.archived; }
    if (i.tur === 'alanaYaz') return !!i.deger?.trim() && bosluklar.has(i.anahtar);
    // Alan beklenen eski değerde değilse karar eskimiştir; listede durmaz
    if (i.tur === 'alaniDegistir' && i.eski !== undefined) {
      const m = maddeBul(items, i.madde), al = m && kunyeAlani(m, i.alan);
      if (al && kucuk(al.deger) !== kucuk(i.eski) && kucuk(al.deger) !== kucuk(i.deger)) return false;
    }
    // Geçersiz cinsiyet değeri ("Erkek" / "Kadın" dışı) listede durmaz (1 Aralık)
    if (i.tur === 'alaniDegistir') {
      const m = maddeBul(items, i.madde), al = m && kunyeAlani(m, i.alan);
      if (al && alaniDegistirDegeri(al.yol, i.deger) === null) return false;
    }
    // Kart alanı beklenen eski değerde değilse (ya da eski verilmeden doluysa değil) karar eskimiştir
    if (i.tur === 'markaKarti' && i.eski !== undefined) {
      const m = maddeBul(items, i.marka), v = m ? kartAlani(m, i.alan) : undefined;
      if (m && !kartAyni(v, kartDegeri(i.alan, i.eski) ?? '') && !kartAyni(v, kartDegeri(i.alan, i.deger)) && !(bosMu(v) && bosMu(i.eski))) return false;
    }
    if (i.tur === 'markaKarti') return !yapilmis(items, i);
    // Adı ya da türü geçersiz yeni madde listede durmaz
    if (i.tur === 'yeniMadde') return !!i.baslik?.trim() && !!maddeTuru(i.maddeTur) && !yapilmis(items, i);
    // Kitabı, adı ya da metni boş bölüm listede durmaz
    if (i.tur === 'yeniOyun') return !!i.baslik?.trim() && !yapilmis(items, i);
    if (i.tur === 'kitapBolumu') return kitapBolumuGecerli(i) && !yapilmis(items, i);
    // Çakışan oyun kararı listede kalır, "çakışma" diye görünür; Uygula onu atlar
    if (i.tur === 'oyunKarti' || i.tur === 'gddBolumu') return !yapilmis(items, i);
    // Dönem kararı da öyle: değişmiş ya da aynı adla başka yıllarda duran dönem "çakışma" diye görünür
    if (i.tur === 'donem') return !yapilmis(items, i);
    // Viki standardı (24 Kasım): çakışan bölüm kararı listede "çakışma" diye kalır; boşaltılacak alan
    // bu arada başka bir değer aldıysa karar eskimiştir, listede durmaz
    if (i.tur === 'alaniBosalt') { const h = alaniBosaltHesabi(items, i); return !h.yapildi && !(h.a && h.cakisma?.startsWith('alan bu arada')); }
    if (i.tur === 'bolumYaz' || i.tur === 'bolumSil' || i.tur === 'gercekYer') return !yapilmis(items, i);
    // Başlık kararı (24 Kasım): çakışan karar listede "çakışma" diye kalır, Uygula atlar
    if (i.tur === 'baslikDegistir') return !yapilmis(items, i);
    // Kitap birleştirme (3 Aralık): çakışan karar listede "çakışma" diye kalır, Uygula atlar
    if (i.tur === 'kitapBirlestir' || i.tur === 'bolumTasi' || i.tur === 'kitapBolumuSil') return !yapilmis(items, i);
    // İlham (8 Aralık): başlığı boş karar listede durmaz; geçersiz tür ya da bölüm "çakışma" diye kalır
    if (i.tur === 'ilhamEkle') return typeof i.baslik === 'string' && !!i.baslik.trim() && !yapilmis(items, i);
    // Sitedeki viki klasöründe olmayan yol listede durmaz
    if (i.tur === 'gorselEkle') return vikiGorseliMi(i.deger?.trim()) && !yapilmis(items, i);
    if (i.tur === 'eskiAlan') return typeof i.alan === 'string' && !!i.alan.trim() && !KORUNAN_ALANLAR.has(i.alan.split('.')[0]) && typeof i.deger === 'string' && !yapilmis(items, i);
    if (i.tur === 'bagKur' || i.tur === 'bagSil' || i.tur === 'takmaAdEkle' || i.tur === 'metneEkle' || i.tur === 'metniDegistir'
      || i.tur === 'takmaAdSil' || i.tur === 'alaniDegistir' || i.tur === 'metindenSil') return !yapilmis(items, i);
    return false;
  });
}

export interface Uygulama { uygulanan: KararIslemi[]; atlanan: Array<{ islem: KararIslemi; neden: string }> }

/**
 * İşleri sırayla uygular. Aynı maddeye birden çok cevap yazılabilsin diye
 * her yazıştan sonra maddenin son hâli kullanılır.
 */
/**
 * Silinen kaydın bağları (5 Aralık, KKM #358 kalıbı): `yaz.sil` (App → `handleDeleteItem`) öbür kayıtlardaki
 * bağı kayda yazarak temizler; burada yalnız bu turun bellekteki listesi de temizlenir. Yoksa aynı turda sonra
 * yazılan bir kayıt (ör. `kitapBolumuSil`'den sonra `bolumTasi`nın kaydırdığı bölüm) silinen bölüme bağıyla geri
 * yazılır. Kayda yazmaz.
 */
function silinenBaglariniCikar(guncel: Map<string, Item>, id: string) {
  guncel.delete(id);
  for (const k of [...guncel.values()]) {
    if ((k.links || []).includes(id)) guncel.set(k.id, { ...k, links: (k.links || []).filter(l => l !== id) });
  }
}

export async function kararlariUygula(
  items: Item[], islemler: KararIslemi[],
  yaz: {
    guncelle: (i: Item) => Promise<void>; sil: (id: string) => Promise<void>;
    /** `yeniMadde` ve `kitapBolumu` için; verilmezse yeni madde ve yeni kitap / bölüm atlanır */
    ekle?: (i: Omit<Item, 'createdAt' | 'updatedAt' | 'userId'> & { id: string }) => Promise<void>;
  },
  ilerleme?: (n: number) => void
): Promise<Uygulama> {
  const guncel = new Map(items.map(i => [i.id, i]));
  const sonuc: Uygulama = { uygulanan: [], atlanan: [] };
  let n = 0;
  for (const islem of islemler) {
    try {
      if (islem.tur === 'sil') {
        const k = guncel.get(islem.id);
        if (!k || k.type !== 'aday' || k.archived) { sonuc.atlanan.push({ islem, neden: 'öneri tepside yok' }); continue; }
        await yaz.sil(islem.id);
        silinenBaglariniCikar(guncel, islem.id);
      } else if (islem.tur === 'bagKur') {
        const liste = [...guncel.values()];
        const k = maddeBul(liste, islem.kaynak), h = maddeBul(liste, islem.hedef);
        if (!k || !h) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${!k ? islem.kaynak : islem.hedef})` }); continue; }
        // Öneri ve aradaki kişiler (15 Aralık); ters kayda yol tersinden yazılır
        const ara = araTemizle(islem.ara);
        const ek = { ...(islem.oneri ? { oneri: true, neden: islem.neden } : {}), ...(ara.length ? { ara, ...(araBagMi(islem.araSon) ? { araSon: islem.araSon } : {}) } : {}) };
        const k2 = bagEkle(k, h.id, islem.bag, ek);
        if (k2) { await yaz.guncelle(k2); guncel.set(k2.id, k2); }
        if (islem.ikiYonlu) {
          const ters = ara.length ? araTersi(ara, araBagMi(islem.araSon) ? islem.araSon : undefined) : null;
          const h2 = bagEkle(guncel.get(h.id) || h, k.id, islem.bag, { ...ek, ...(ters ? ters : {}) });
          if (h2) { await yaz.guncelle(h2); guncel.set(h2.id, h2); }
        }
      } else if (islem.tur === 'bagSil') {
        const liste = [...guncel.values()];
        const k = maddeBul(liste, islem.kaynak), h = maddeBul(liste, islem.hedef);
        if (!k || !h) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${!k ? islem.kaynak : islem.hedef})` }); continue; }
        const k2 = bagCikar(k, h.id, islem.bag);
        if (k2) { await yaz.guncelle(k2); guncel.set(k2.id, k2); }
        if (islem.ikiYonlu) {
          const h2 = bagCikar(guncel.get(h.id) || h, k.id, islem.bag);
          if (h2) { await yaz.guncelle(h2); guncel.set(h2.id, h2); }
        }
      } else if (islem.tur === 'yeniMadde') {
        if (!yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan yeni madde açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
        const liste = [...guncel.values()];
        if (!islem.baslik?.trim() || !maddeTuru(islem.maddeTur)) { sonuc.atlanan.push({ islem, neden: `ad boş ya da "${islem.maddeTur}" viki türü değil` }); continue; }
        const ayni = ayniAdli(liste, islem.baslik);
        if (ayni.length) { sonuc.atlanan.push({ islem, neden: `aynı adla madde zaten var (${ayni.map(m => TYPE_LABELS[m.type] || m.type).join(', ')})` }); continue; }
        const id = `madde_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const { yeni, tersBaglar, atlanan } = yeniMaddeKaydi(liste, islem, id);
        await yaz.ekle(yeni);
        guncel.set(id, { ...yeni, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
        for (const t of tersBaglar) {
          const h2 = bagEkle(guncel.get(t.hedef.id) || t.hedef, id, t.bag);
          if (h2) { await yaz.guncelle(h2); guncel.set(h2.id, h2); }
        }
        for (const neden of atlanan) sonuc.atlanan.push({ islem, neden });
      } else if (islem.tur === 'yeniOyun') {
        if (!yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan yeni oyun açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
        const ad = (islem.baslik || '').trim();
        if (!ad) { sonuc.atlanan.push({ islem, neden: 'oyunun adı boş' }); continue; }
        if (ayniAdliOyun([...guncel.values()], ad).length) { sonuc.atlanan.push({ islem, neden: 'aynı adla oyun zaten var' }); continue; }
        // OyunStudyo'daki "Yeni oyun" düğmesinin açtığı kaydın aynısı
        const id = `oyun_tanitim_${Date.now()}`;
        const yeni = {
          id, title: ad, area: 'oyun', type: 'oyun_tanitim', status: 'Fikir', priority: 'orta',
          tags: ['oyun', 'tanitim'], links: [], notes: (islem.metin || '').trim(), images: [], isProposal: false, archived: false,
          metadata: { ad, ...((islem.metin || '').trim() ? { ozet: (islem.metin || '').trim() } : {}) }
        } as unknown as Omit<Item, 'createdAt' | 'updatedAt' | 'userId'> & { id: string };
        await yaz.ekle(yeni);
        guncel.set(id, { ...yeni, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
      } else if (islem.tur === 'ilhamEkle') {
        if (!yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan ilham kaydı açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
        // Ekrandaki "Kaydet"in kimliği gibi (App → handleAddItem: tür_zaman_ek)
        const id = `ilham_madde_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const p = ilhamEklePlani([...guncel.values()], islem, id);
        if (p.engel) { sonuc.atlanan.push({ islem, neden: p.engel }); continue; }
        await yaz.ekle(p.kayit);
        guncel.set(id, { ...p.kayit, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
        for (const neden of p.atlanan) sonuc.atlanan.push({ islem, neden });
      } else if (islem.tur === 'kitapBolumu') {
        if (!kitapBolumuGecerli(islem)) { sonuc.atlanan.push({ islem, neden: 'kitap, bölüm adı, metin ya da sıra eksik' }); continue; }
        const liste = [...guncel.values()];
        const p = kitapBolumuPlani(liste, islem);
        if (p.cokKitap) { sonuc.atlanan.push({ islem, neden: `"${islem.kitap}" adıyla birden çok kitap var` }); continue; }
        if (p.cokBolum) { sonuc.atlanan.push({ islem, neden: `kitapta "${bolumAdi(islem.baslik)}" adıyla birden çok bölüm var` }); continue; }
        if (p.cakisma) { sonuc.atlanan.push({ islem, neden: p.cakisma }); continue; }
        if ((!p.kitap || !p.bolum) && !yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan kitap ya da bölüm açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
        const metin = islem.metin.trim();
        const baslik = bolumBasligi(islem.sira, islem.baslik);
        let kitap = p.kitap;
        if (!kitap) {
          const id = `book_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          // Kitap ekranının "Yeni kitap" kaydıyla aynı biçim; notu boş (kurgu metni yazılmaz)
          const yeni = {
            id, title: islem.kitap.trim(), area: 'kitap' as const, type: 'kitap_proje' as const, status: 'Planlandı', priority: 'orta' as const,
            tags: ['kitap-projesi'], links: [], notes: '', images: [], isProposal: false, archived: false, metadata: {},
          };
          await yaz.ekle!(yeni);
          kitap = { ...yeni, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item;
          guncel.set(id, kitap);
        }
        if (p.bolum) {
          const yeni: Item = { ...p.bolum, title: baslik, notes: metin, ...(islem.durum?.trim() ? { status: islem.durum.trim() } : {}), metadata: { ...(p.bolum.metadata || {}), bookId: kitap.id, chapterIndex: islem.sira }, updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        } else {
          const id = `chapter_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          // Kitap ekranının "Yeni bölüm" kaydıyla aynı biçim
          const yeni = {
            id, title: baslik, area: 'kitap' as const, type: 'kitap_bolum' as const, status: islem.durum?.trim() || 'taslak', priority: 'orta' as const,
            tags: ['bölüm', 'kitap-bölümü'], links: [kitap.id], notes: metin, images: [], isProposal: false, archived: false,
            metadata: { bookId: kitap.id, chapterIndex: islem.sira, chapterTodos: [] },
          };
          await yaz.ekle!(yeni);
          guncel.set(id, { ...yeni, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
        }
      } else if (islem.tur === 'oyunKarti') {
        const p = oyunKartiPlani([...guncel.values()], islem);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.oyun || p.deger === null) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'oyun bulunamadı' }); continue; }
        // Oyunlar → oyunun kartındaki "Kaydet" gibi: yalnız bu alan değişir
        const yeni: Item = { ...p.oyun, metadata: { ...(p.oyun.metadata || {}), [islem.alan]: p.deger }, updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else if (islem.tur === 'donem') {
        const liste = [...guncel.values()];
        const p = donemPlani(donemleriOku(liste), islem, `donem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.liste) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'dönem yazılamadı' }); continue; }
        // Zaman çizgisindeki "Ekle" gibi: `kkm_ayar`'ın öbür alanları olduğu gibi kalır
        const k = donemKaydi(liste, p.liste);
        if (k.guncel) {
          await yaz.guncelle(k.guncel);
          guncel.set(k.guncel.id, k.guncel);
        } else if (k.yeni) {
          if (!yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan ayar kaydı açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
          const id = `kkm_ayar_${Date.now()}`;
          await yaz.ekle({ ...k.yeni, id });
          guncel.set(id, { ...k.yeni, id, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
        }
      } else if (islem.tur === 'baslikDegistir') {
        const p = baslikPlani([...guncel.values()], islem);
        if (!p.yapildi) {
          if (p.cakisma || !p.yeni) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'değişecek bir şey yok' }); continue; }
          const yeni: Item = { ...p.yeni, updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        }
      } else if (islem.tur === 'kitapBirlestir') {
        const p = kitapBirlestirPlani([...guncel.values()], islem);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.kaynak || !p.hedefYeni) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'kitap bulunamadı' }); continue; }
        // Önce bölümler hedefe (yazı güvende), sonra arkadakiler kayar, sonra hedefin eski adı; en son boşalan kayıt silinir
        for (const b of [...p.tasinan, ...p.kayan.map(x => x.yeni)]) {
          const yeni: Item = { ...b, updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        }
        const hedef: Item = { ...p.hedefYeni, updatedAt: Date.now() };
        await yaz.guncelle(hedef);
        guncel.set(hedef.id, hedef);
        const kalan = [...guncel.values()].filter(b => b.type === 'kitap_bolum' && !b.archived && b.metadata?.bookId === p.kaynak!.id);
        if (kalan.length) { sonuc.atlanan.push({ islem, neden: `"${p.kaynak.title}" kitabında hâlâ ${kalan.length} bölüm var; kayıt silinmedi` }); continue; }
        await yaz.sil(p.kaynak.id);
        silinenBaglariniCikar(guncel, p.kaynak.id);
      } else if (islem.tur === 'kitapBolumuSil') {
        const p = kitapBolumuSilPlani([...guncel.values()], islem);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.bolum) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'bölüm bulunamadı' }); continue; }
        await yaz.sil(p.bolum.id);
        silinenBaglariniCikar(guncel, p.bolum.id);
      } else if (islem.tur === 'bolumTasi') {
        const p = bolumTasiPlani([...guncel.values()], islem);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.tasinan) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'bölüm bulunamadı' }); continue; }
        // Önce bölümün kendisi, sonra kayan bölümler
        for (const b of [p.tasinan, ...p.kayan.map(x => x.yeni)]) {
          const yeni: Item = { ...b, updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        }
      } else if (islem.tur === 'bolumYaz' || islem.tur === 'bolumSil' || islem.tur === 'gercekYer' || islem.tur === 'alaniBosalt') {
        const p = vikiStandardiPlani([...guncel.values()], islem, `bolum_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.yeni) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'değişecek bir şey yok' }); continue; }
        const yeni: Item = { ...p.yeni, updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else if (islem.tur === 'gddBolumu') {
        const p = gddBolumuPlani([...guncel.values()], islem);
        if (p.yapildi) { sonuc.uygulanan.push(islem); ilerleme?.(++n); continue; }
        if (p.cakisma || !p.oyun || !p.adim) { sonuc.atlanan.push({ islem, neden: p.cakisma || 'oyun ya da adım bulunamadı' }); continue; }
        if (p.kayit) {
          const yeni: Item = { ...p.kayit, notes: p.metin, updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        } else {
          if (!yaz.ekle) { sonuc.atlanan.push({ islem, neden: 'bu ekrandan belge adımı açılamıyor; Onay bekleyenler\'den uygula' }); continue; }
          const id = `gdd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          // Oyun ekranındaki tasarım belgesi "aç" düğmesinin açtığı kaydın aynısı
          const yeni = {
            id, title: p.adim.ad, area: 'oyun' as const, type: 'gdd_bolum' as const, status: 'Fikir', priority: 'orta' as const,
            tags: ['oyun', 'gdd'], links: [], notes: p.metin, images: [], isProposal: false, archived: false,
            metadata: { bolumId: p.adim.id, soru: p.adim.soru, oyunId: p.oyun.id },
          };
          await yaz.ekle(yeni);
          guncel.set(id, { ...yeni, createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item);
        }
      } else if (islem.tur === 'markaKarti') {
        const m = maddeBul([...guncel.values()], islem.marka);
        if (!m) { sonuc.atlanan.push({ islem, neden: `marka bulunamadı ya da aynı adla birden çok var (${islem.marka})` }); continue; }
        const d = kartDegeri(islem.alan, islem.deger);
        if (d === null) { sonuc.atlanan.push({ islem, neden: `"${islem.alan}" kartta yazılabilen bir alan değil ya da değer boş` }); continue; }
        const simdi = kartAlani(m, islem.alan);
        if (islem.eski !== undefined && !kartAyni(simdi, kartDegeri(islem.alan, islem.eski) ?? '') && !(bosMu(simdi) && bosMu(islem.eski))) {
          sonuc.atlanan.push({ islem, neden: 'kartta bu alan bu arada değişmiş' }); continue;
        }
        // Kart hiç açılmamışsa ekrandaki boş kartın alanlarıyla başlar
        const bk = { selectedLogo: '', ideaLogos: [], colorPalette: [], exemplaryWorks: [], ...(m.metadata?.brandKit || {}), [islem.alan]: d } as BrandKit;
        const yeni: Item = { ...m, metadata: { ...(m.metadata || {}), brandKit: bk }, updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else if (islem.tur === 'takmaAdSil' || islem.tur === 'alaniDegistir' || islem.tur === 'metindenSil') {
        const m = maddeBul([...guncel.values()], islem.madde);
        if (!m) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${islem.madde})` }); continue; }
        let yeni: Item;
        if (islem.tur === 'takmaAdSil') {
          const at = (l: unknown) => (Array.isArray(l) ? l.filter(t => typeof t === 'string' && kucuk(t) !== kucuk(islem.deger)) : l);
          if (!takmaAdlar(m).some(t => kucuk(t) === kucuk(islem.deger))) { sonuc.atlanan.push({ islem, neden: 'takma ad maddede yok' }); continue; }
          const md = { ...(m.metadata || {}) } as Record<string, unknown>;
          if (Array.isArray(md.aliases)) md.aliases = at(md.aliases);
          if (Array.isArray(md.eskiAdlar)) md.eskiAdlar = at(md.eskiAdlar);
          yeni = { ...m, metadata: md as Item['metadata'] };
        } else if (islem.tur === 'alaniDegistir') {
          const a = kunyeAlani(m, islem.alan);
          if (!a) { sonuc.atlanan.push({ islem, neden: `"${islem.alan}" bu türün künyesinde yok` }); continue; }
          if (islem.eski !== undefined && kucuk(a.deger) !== kucuk(islem.eski)) { sonuc.atlanan.push({ islem, neden: `alan bu arada değişmiş (şimdi: ${a.deger || 'boş'})` }); continue; }
          const d = alaniDegistirDegeri(a.yol, islem.deger);
          if (d === null) { sonuc.atlanan.push({ islem, neden: 'Cinsiyet yalnız "Erkek" ya da "Kadın" olur' }); continue; }
          yeni = alanaYaz(m, a.yol, d);
        } else {
          if (!islem.eski?.trim() || !metindeVar(m, islem.eski)) { sonuc.atlanan.push({ islem, neden: 'silinecek parça metinde yok' }); continue; }
          if ((m.notes || '').includes(islem.eski)) yeni = { ...m, notes: parcaCikar(m.notes || '', islem.eski) };
          else {
            const bolumler = (m.metadata?.wikiSections as WikiSection[] | undefined) || [];
            const n = bolumler.findIndex(b => String(b.content || '').includes(islem.eski));
            const kalan = parcaCikar(String(bolumler[n].content || ''), islem.eski);
            const liste = kalan ? bolumler.map((b, k) => (k === n ? { ...b, content: kalan } : b)) : bolumler.filter((_, k) => k !== n);
            yeni = { ...m, metadata: { ...(m.metadata || {}), wikiSections: liste } as Item['metadata'] };
          }
        }
        yeni = { ...yeni, updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else if (islem.tur === 'eskiAlan') {
        const m = maddeBul([...guncel.values()], islem.madde);
        if (!m) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${islem.madde})` }); continue; }
        const v = eskiAlanDegeri(m, islem.alan);
        if (v === null) { sonuc.atlanan.push({ islem, neden: `"${islem.alan}" bu maddede yazı alanı olarak yok` }); continue; }
        if (islem.eski !== undefined && kucuk(v) !== kucuk(islem.eski)) { sonuc.atlanan.push({ islem, neden: `alan bu arada değişmiş (şimdi: ${v || 'boş'})` }); continue; }
        const yeni = { ...eskiAlanaYaz(m, islem.alan, islem.deger.trim()), updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else if (islem.tur === 'gorselEkle') {
        const m = maddeBul([...guncel.values()], islem.madde);
        if (!m) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${islem.madde})` }); continue; }
        const yol = (islem.deger || '').trim();
        if (!vikiGorseliMi(yol)) { sonuc.atlanan.push({ islem, neden: `görsel yolu /viki/ ile başlamıyor (${yol || 'boş'})` }); continue; }
        const eski = m.images || [];
        // Aynı görsel zaten varsa ikinci kez eklenmez
        if (!eski.includes(yol)) {
          const yeni: Item = { ...m, images: [...eski, yol], updatedAt: Date.now() };
          await yaz.guncelle(yeni);
          guncel.set(yeni.id, yeni);
        }
      } else if (islem.tur === 'takmaAdEkle' || islem.tur === 'metneEkle' || islem.tur === 'metniDegistir') {
        const m = maddeBul([...guncel.values()], islem.madde);
        if (!m) { sonuc.atlanan.push({ islem, neden: `madde bulunamadı ya da aynı adla birden çok var (${islem.madde})` }); continue; }
        const metin = m.notes || '';
        let yeni: Item;
        if (islem.tur === 'takmaAdEkle') {
          const eski = Array.isArray(m.metadata?.aliases) ? (m.metadata!.aliases as string[]) : [];
          yeni = { ...m, metadata: { ...(m.metadata || {}), aliases: [...eski, islem.deger.trim()] } as Item['metadata'] };
        } else if (islem.tur === 'metneEkle') {
          yeni = { ...m, notes: metin.trim() ? `${metin.trimEnd()}\n\n${islem.deger.trim()}` : islem.deger.trim() };
        } else {
          if (!metindeVar(m, islem.eski)) { sonuc.atlanan.push({ islem, neden: 'değişecek cümle metinde yok' }); continue; }
          // Cümle metinde birden çok kez geçiyorsa hepsi değişir; yoksa karar her uygulamada geri gelir (5 Kasım, Fener Burnu).
          // 13 Kasım: bölümlerde de (Stadyum Mahallesi'nin Tarihçe ve Kamu binaları bölümleri)
          const degis = (t: string) => t.split(islem.eski).join(islem.deger.trim());
          const bolumler = (m.metadata?.wikiSections as WikiSection[] | undefined) || [];
          yeni = {
            ...m, notes: degis(metin),
            ...(bolumler.some(b => String(b.content || '').includes(islem.eski))
              ? { metadata: { ...(m.metadata || {}), wikiSections: bolumler.map(b => ({ ...b, content: degis(String(b.content || '')) })) } as Item['metadata'] }
              : {}),
          };
        }
        yeni = { ...yeni, updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      } else {
        const b = bosluklariCikar([...guncel.values()], { yazilabilirler: true }).find(x => x.anahtar === islem.anahtar);
        if (!b) { sonuc.atlanan.push({ islem, neden: 'alan bu arada dolmuş ya da madde yok' }); continue; }
        const yeni = { ...(b.yaz ? b.yaz(b.item, islem.deger.trim()) : alanaYaz(b.item, b.yol, islem.deger.trim())), updatedAt: Date.now() };
        await yaz.guncelle(yeni);
        guncel.set(yeni.id, yeni);
      }
      sonuc.uygulanan.push(islem);
    } catch (e) {
      sonuc.atlanan.push({ islem, neden: e instanceof Error ? e.message : String(e) });
    }
    ilerleme?.(++n);
  }
  return sonuc;
}

export interface KararAyrimi {
  /** Uygula'nın bugün gerçekten işleyeceği kararlar */
  uygulanabilir: KararIslemi[];
  /** Bugün uygulanamayan (çakışmalı) kararlar ve nedeni; Uygula bunları atlar, makbuza `atlanan` yazar */
  cakismali: Array<{ islem: KararIslemi; neden: string }>;
}

/**
 * Uygulanabilir / çakışmalı ayrımı (3 Aralık, Kemal: "Yarınlara Umut Bağlayanlar" başlık kararı her
 * Uygula'da çakışıp atlanıyor, satır listede "uygulanacak" gibi duruyor, Kemal tekrar tekrar basıyordu).
 * Uygula'nın aynısı kayıtların bellekteki kopyası üzerinde, sırayla denenir (önceki kararın açtığı madde
 * sonrakinde bulunur); hiçbir kayda yazılmaz. Atlanacak karar çakışmalıdır: ajans makbuzda görüp çözer,
 * Kemal'in Uygula sayısına ve bildirimlere girmez. Makbuzda atlanmış ama durumu değişmemiş karar da
 * aynı nedenle yine çakışmalı çıkar. `ekleVar`: ekranın yeni kayıt açabildiği (`yaz.ekle`) bilgisi.
 * Bir işin bir kısmı atlanan karar (ör. yeni maddenin uymayan bir bağı) uygulanabilir sayılır.
 */
export async function kararlariAyir(items: Item[], islemler: KararIslemi[], ekleVar = true): Promise<KararAyrimi> {
  const bos = async () => { /* deneme: yazılmaz */ };
  const deneme = await kararlariUygula(items, islemler, { guncelle: bos, sil: bos, ...(ekleVar ? { ekle: bos } : {}) });
  const yapilan = new Set<KararIslemi>(deneme.uygulanan);
  const neden = new Map<KararIslemi, string>();
  for (const a of deneme.atlanan) if (!yapilan.has(a.islem) && !neden.has(a.islem)) neden.set(a.islem, a.neden);
  return {
    uygulanabilir: islemler.filter(i => !neden.has(i)),
    cakismali: islemler.filter(i => neden.has(i)).map(islem => ({ islem, neden: neden.get(islem)! })),
  };
}

/**
 * Makbuzu ajansın deposuna yazar; adresini döner.
 * 15 Kasım: ajans ana dala yazarken basılınca GitHub 409 ("is at … but expected …")
 * dönüyor, makbuz düşüyordu; artık `ajansaYeniDosyaYaz` güncel dalla yeniden dener.
 */
export async function makbuzYaz(anahtar: string, sonuc: Uygulama, zaman = new Date()): Promise<string> {
  const iki = (x: number) => String(x).padStart(2, '0');
  // 14 Kasım: aynı dakikada iki kez basılınca makbuz yazılamıyordu (aynı ad, GitHub 422); saniye de adda
  const ad = `${iki(zaman.getDate())}-${iki(zaman.getMonth() + 1)}-${zaman.getFullYear()}-${iki(zaman.getHours())}${iki(zaman.getMinutes())}${iki(zaman.getSeconds())}`;
  const govde = {
    _aciklama: "Kemal KKM'de 'Ajansın kararlarını uygula'ya bastı; KKM'de işlenenler ve atlananlar.",
    uygulandi: zaman.toISOString(),
    uygulanan: sonuc.uygulanan,
    atlanan: sonuc.atlanan,
  };
  return ajansaYeniDosyaYaz(anahtar, `${MAKBUZ_KLASORU}/${ad}.json`, `${JSON.stringify(govde, null, 2)}\n`,
    `KKM: ajansın ${sonuc.uygulanan.length} kararı uygulandı`, 'makbuz');
}
