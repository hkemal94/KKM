import { AJANS_DEPOSU } from './ajansDeposu';

/**
 * Ajanın işindeki resim ve videolar (13 Aralık, Kemal: "bir şey hakkında soru soruyorsan o şeyi
 * sorunun üzerinde göstermen gerekir. Tekrardan açıp videoyu veya resmi aramak istemiyorum";
 * soru turunda: "Resim ya da video sorunun hemen üstünde; birden çoksa yan yana").
 *
 * Satırın bağlantısı (`baglanti`) ve metinlerinde (`metin`, `ozet`, soruların yazısı) geçen
 * görsel / video yolları tek listeye çıkar. Saf iş; hiçbir şey okumaz, yazmaz.
 *
 * Yollar nasıl çözülür:
 *   - tam GitHub adresi: ajansın deposundaysa olduğu gibi (gizli depo; ekran anahtarla okur),
 *     başka depodaysa ham adrese (raw.githubusercontent.com) çevrilir; başka adres olduğu gibi
 *   - `gorseller/2026-12-11/x.jpg` gibi klasörlü yol: ajansın deposunda, bağlantının dalında;
 *     yoksa gece turu görsellerinin dalında, yoksa ana dalda
 *   - yalnız dosya adı (`is2-merkez-1.jpg`): bağlantının klasöründe; bulunmazsa bağlantının
 *     dosya adının ön eki eklenerek (`antigravity-is2-merkez-1.jpg`)
 *   - `-2.jpg` gibi kısaltma: bir önceki yolun son parçası değişir (`…-1.jpg` ve `-2.jpg`)
 *   - `/tmp/…` gibi bilgisayardaki yollar atlanır (KKM'den açılmaz)
 * Klasörlü ya da çıplak yol yalnız bağlantı ajansın deposundaysa çözülür (dalı oradan bilinir).
 *
 * 14 Aralık (Kemal: "tekrardan açıp videoyu veya resmi aramak istemiyorum"): PDF ve Google Drive /
 * Dokümanlar bağlantısı da "belge" olarak listeye girer; ekranda soruların üstünde küçük önizleme
 * (geniş ekranda) ve "Aç" düğmesi. `ac` belgenin tarayıcıda açılacak adresi, `onizleme` Google'ın
 * gömülü önizleme adresi.
 */

export type MedyaTuru = 'resim' | 'video' | 'belge';

export interface IsMedyasi {
  tur: MedyaTuru;
  /** Ekranda gösterilecek dosya adı */
  ad: string;
  /** Sırayla denenecek adresler; ilk açılan gösterilir */
  adaylar: string[];
  /** Belgede: tarayıcıda açılacak adres (GitHub sayfası ya da Google bağlantısı) */
  ac?: string;
  /** Google Drive / Dokümanlar belgesinde gömülü önizleme adresi */
  onizleme?: string;
}

const RESIM = /\.(jpe?g|png|webp|gif|avif)$/i;
const VIDEO = /\.(mp4|webm|mov|m4v)$/i;
const BELGE = /\.pdf$/i;
/** Google Drive dosyası ya da Dokümanlar / Tablolar / Slaytlar belgesi: kimliği ve türü */
const GOOGLE = /^https:\/\/(?:drive|docs)\.google\.com\/(file|document|spreadsheets|presentation)\/d\/([\w-]+)/;
const BLOB = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(.+)$/;
/** Metindeki aday yollar: boşluk, tırnak, parantez içermeyen ve medya uzantısıyla biten parça */
const YOL = /[^\s`'"()<>[\]{},;]*\.(?:jpe?g|png|webp|gif|avif|mp4|webm|mov|m4v|pdf)(?![A-Za-z0-9])/gi;
const YEDEK_DALLAR = ['gece-turu-gorseller', 'main'];
/** Bir satırda en çok bu kadar resim / video (telefonda şerit uzamasın) */
export const EN_COK_MEDYA = 12;

export const medyaTuru = (yol: string): MedyaTuru | null => {
  const temiz = yol.split(/[?#]/)[0];
  return RESIM.test(temiz) ? 'resim' : VIDEO.test(temiz) ? 'video' : BELGE.test(temiz) ? 'belge' : null;
};

/** Google belgesinin gömülü önizleme adresi; Google bağlantısı değilse null */
export function googleOnizleme(adres: string): string | null {
  const m = adres.match(GOOGLE);
  if (!m) return null;
  return m[1] === 'file' ? `https://drive.google.com/file/d/${m[2]}/preview` : `https://docs.google.com/${m[1]}/d/${m[2]}/preview`;
}

const blobAdresi = (depo: string, dal: string, yol: string) => `https://github.com/${depo}/blob/${dal}/${yol}`;

/** Başka deponun GitHub sayfa adresi ham dosya adresine çevrilir; ajansınki olduğu gibi kalır */
export function hamAdres(adres: string, ajansDeposu = AJANS_DEPOSU): string {
  const m = adres.match(BLOB);
  if (!m || m[1].toLowerCase() === ajansDeposu.toLowerCase()) return adres;
  return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
}

const tekrarsiz = (l: string[]) => [...new Set(l)];

type Soru = { id?: string; soru: string; neden?: string; gorseller?: unknown };
type Satir = { baglanti?: string; metin?: string; ozet?: string; sorular?: Soru[] };
type Cozum = { tur: MedyaTuru; adaylar: string[]; ac?: string; onizleme?: string };

/**
 * Yol çözücü: satırın bağlantısından tabanı (ajansın deposundaki dal ve klasör) çıkarır, verilen
 * yolu sırayla denenecek adreslere çevirir. "-2.jpg" kısaltması aynı çözücüye verilen bir önceki
 * yola göre çözülür; her tarama (metin, bir sorunun görselleri) kendi çözücüsünü açar.
 */
function yolCozucu(baglanti: string | undefined, ajansDeposu: string) {
  const m = baglanti?.match(BLOB);
  const taban = m && m[1].toLowerCase() === ajansDeposu.toLowerCase() ? { dal: m[2], yol: m[3] } : null;
  const tabanKlasor = taban ? taban.yol.replace(/[^/]*$/, '') : '';
  const tabanAdi = taban ? taban.yol.slice(tabanKlasor.length) : '';
  const onEk = tabanAdi.includes('-') ? tabanAdi.slice(0, tabanAdi.indexOf('-') + 1) : '';
  let onceki: string | null = null;
  return (ham: string): Cozum | null => {
    let yol = ham.trim().replace(/^\*+|\*+$/g, '');
    if (!yol) return null;
    if (yol.startsWith('-') && !/^https?:/.test(yol)) {
      // kısaltma: "…-1.jpg ve -2.jpg" → önceki yolun son "-parça.uzantı"sı değişir
      if (!onceki || !/-[^-/]+\.[A-Za-z0-9]+$/.test(onceki)) return null;
      yol = onceki.replace(/-[^-/]+\.[A-Za-z0-9]+$/, yol);
    }
    onceki = yol;
    if (/^https?:\/\//.test(yol)) {
      const onizleme = googleOnizleme(yol);
      if (onizleme) return { tur: 'belge', adaylar: [yol], ac: yol, onizleme };
      const tur = medyaTuru(yol);
      return tur ? { tur, adaylar: [hamAdres(yol, ajansDeposu)], ac: yol } : null;
    }
    const tur = medyaTuru(yol);
    if (!tur || yol.startsWith('/') || yol.startsWith('~') || !taban) return null;
    const goreli = yol.replace(/^\.\//, '');
    if (goreli.includes('/')) return { tur, adaylar: tekrarsiz([taban.dal, ...YEDEK_DALLAR]).map(d => blobAdresi(ajansDeposu, d, goreli)) };
    const adlar = tekrarsiz([goreli, ...(onEk && !goreli.startsWith(onEk) ? [onEk + goreli] : [])]);
    return { tur, adaylar: adlar.map(a => blobAdresi(ajansDeposu, taban.dal, tabanKlasor + a)) };
  };
}

/** Çözümleri tekrarsız listeye toplar (en çok `EN_COK_MEDYA`); `haric`teki adresler hiç girmez */
function toplayici(haric: Set<string> = new Set()) {
  const liste: IsMedyasi[] = [];
  const gorulen = new Set<string>(haric);
  const ekle = (c: Cozum | null) => {
    if (!c || !c.adaylar.length || liste.length >= EN_COK_MEDYA) return;
    if (c.adaylar.some(a => gorulen.has(a))) return;
    c.adaylar.forEach(a => gorulen.add(a));
    const ad = c.onizleme ? 'Google belgesi' : decodeURIComponent(c.adaylar[0].split(/[?#]/)[0].split('/').pop() || '');
    liste.push({ tur: c.tur, ad, adaylar: c.adaylar, ...(c.tur === 'belge' ? { ac: c.ac || c.adaylar[0] } : {}), ...(c.onizleme ? { onizleme: c.onizleme } : {}) });
  };
  return { liste, ekle };
}

/** Sorunun `gorseller` alanı: yalnız yazı olan, boş olmayan öğeler (eski satırda alan yok: boş liste) */
const soruYollari = (s: Soru): string[] =>
  Array.isArray(s.gorseller) ? s.gorseller.filter((y): y is string => typeof y === 'string' && !!y.trim()) : [];

/**
 * Her sorunun kendi resimleri (15 Aralık, Kemal: "her soru kendi resmini tam o sorunun üstünde
 * göstersin"). Soruya isteğe bağlı `gorseller: string[]` alanı: yol ya da adres, çözümü yukarıdaki
 * kurallarla aynı (tam adres, klasörlü yol, dosya adı, "-2.jpg" kısaltması; resim, video, belge).
 * Sonuç soru kimliğine göre; `gorseller`ı olmayan soru listede yer almaz. Saf iş.
 */
export function soruMedyalari(o: Satir, ajansDeposu = AJANS_DEPOSU): Record<string, IsMedyasi[]> {
  const sonuc: Record<string, IsMedyasi[]> = {};
  for (const s of o.sorular || []) {
    const yollar = soruYollari(s);
    if (!s.id || !yollar.length) continue;
    const coz = yolCozucu(o.baglanti, ajansDeposu);
    const { liste, ekle } = toplayici();
    yollar.forEach(y => ekle(coz(y)));
    if (liste.length) sonuc[s.id] = liste;
  }
  return sonuc;
}

/**
 * Satırın genel şeridi: bağlantıdaki ve metinlerde geçen resim / video / belge. Bir sorunun
 * `gorseller`ında geçen dosya burada tekrar görünmez (15 Aralık); hiçbir sorusunda `gorseller`
 * olmayan satırda sonuç öncekiyle aynı.
 */
export function isMedyalari(o: Satir, ajansDeposu = AJANS_DEPOSU): IsMedyasi[] {
  const haric = new Set(Object.values(soruMedyalari(o, ajansDeposu)).flat().flatMap(m => m.adaylar));
  const { liste, ekle } = toplayici(haric);

  if (o.baglanti && /^https?:\/\//.test(o.baglanti)) ekle(yolCozucu(undefined, ajansDeposu)(o.baglanti));

  const coz = yolCozucu(o.baglanti, ajansDeposu);
  const metin = [o.metin, o.ozet, ...(o.sorular || []).flatMap(s => [s.soru, s.neden])].filter(Boolean).join('\n');
  for (const eslesme of metin.matchAll(YOL)) ekle(coz(eslesme[0]));
  return liste;
}
