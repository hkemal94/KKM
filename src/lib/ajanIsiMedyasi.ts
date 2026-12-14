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
 */

export type MedyaTuru = 'resim' | 'video';

export interface IsMedyasi {
  tur: MedyaTuru;
  /** Ekranda gösterilecek dosya adı */
  ad: string;
  /** Sırayla denenecek adresler; ilk açılan gösterilir */
  adaylar: string[];
}

const RESIM = /\.(jpe?g|png|webp|gif|avif)$/i;
const VIDEO = /\.(mp4|webm|mov|m4v)$/i;
const BLOB = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(.+)$/;
/** Metindeki aday yollar: boşluk, tırnak, parantez içermeyen ve medya uzantısıyla biten parça */
const YOL = /[^\s`'"()<>[\]{},;]*\.(?:jpe?g|png|webp|gif|avif|mp4|webm|mov|m4v)(?![A-Za-z0-9])/gi;
const YEDEK_DALLAR = ['gece-turu-gorseller', 'main'];
/** Bir satırda en çok bu kadar resim / video (telefonda şerit uzamasın) */
export const EN_COK_MEDYA = 12;

export const medyaTuru = (yol: string): MedyaTuru | null => {
  const temiz = yol.split(/[?#]/)[0];
  return RESIM.test(temiz) ? 'resim' : VIDEO.test(temiz) ? 'video' : null;
};

const blobAdresi = (depo: string, dal: string, yol: string) => `https://github.com/${depo}/blob/${dal}/${yol}`;

/** Başka deponun GitHub sayfa adresi ham dosya adresine çevrilir; ajansınki olduğu gibi kalır */
export function hamAdres(adres: string, ajansDeposu = AJANS_DEPOSU): string {
  const m = adres.match(BLOB);
  if (!m || m[1].toLowerCase() === ajansDeposu.toLowerCase()) return adres;
  return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
}

const tekrarsiz = (l: string[]) => [...new Set(l)];

export function isMedyalari(
  o: { baglanti?: string; metin?: string; ozet?: string; sorular?: Array<{ soru: string; neden?: string }> },
  ajansDeposu = AJANS_DEPOSU
): IsMedyasi[] {
  const m = o.baglanti?.match(BLOB);
  const taban = m && m[1].toLowerCase() === ajansDeposu.toLowerCase() ? { dal: m[2], yol: m[3] } : null;
  const tabanKlasor = taban ? taban.yol.replace(/[^/]*$/, '') : '';
  const tabanAdi = taban ? taban.yol.slice(tabanKlasor.length) : '';
  const onEk = tabanAdi.includes('-') ? tabanAdi.slice(0, tabanAdi.indexOf('-') + 1) : '';

  const liste: IsMedyasi[] = [];
  const gorulen = new Set<string>();
  const ekle = (tur: MedyaTuru | null, adaylar: string[]) => {
    if (!tur || !adaylar.length || liste.length >= EN_COK_MEDYA) return;
    if (adaylar.some(a => gorulen.has(a))) return;
    adaylar.forEach(a => gorulen.add(a));
    liste.push({ tur, ad: decodeURIComponent(adaylar[0].split(/[?#]/)[0].split('/').pop() || ''), adaylar });
  };

  if (o.baglanti && /^https?:\/\//.test(o.baglanti)) ekle(medyaTuru(o.baglanti), [hamAdres(o.baglanti, ajansDeposu)]);

  const metin = [o.metin, o.ozet, ...(o.sorular || []).flatMap(s => [s.soru, s.neden])].filter(Boolean).join('\n');
  let onceki: string | null = null;
  for (const eslesme of metin.matchAll(YOL)) {
    let yol = eslesme[0].replace(/^\*+|\*+$/g, '');
    if (!yol) continue;
    if (yol.startsWith('-') && !/^https?:/.test(yol)) {
      // kısaltma: "…-1.jpg ve -2.jpg" → önceki yolun son "-parça.uzantı"sı değişir
      if (!onceki || !/-[^-/]+\.[A-Za-z0-9]+$/.test(onceki)) continue;
      yol = onceki.replace(/-[^-/]+\.[A-Za-z0-9]+$/, yol);
    }
    onceki = yol;
    const tur = medyaTuru(yol);
    if (/^https?:\/\//.test(yol)) { ekle(tur, [hamAdres(yol, ajansDeposu)]); continue; }
    if (yol.startsWith('/') || yol.startsWith('~') || !taban) continue;
    const goreli = yol.replace(/^\.\//, '');
    if (goreli.includes('/')) {
      ekle(tur, tekrarsiz([taban.dal, ...YEDEK_DALLAR]).map(d => blobAdresi(ajansDeposu, d, goreli)));
    } else {
      const adlar = tekrarsiz([goreli, ...(onEk && !goreli.startsWith(onEk) ? [onEk + goreli] : [])]);
      ekle(tur, adlar.map(a => blobAdresi(ajansDeposu, taban.dal, tabanKlasor + a)));
    }
  }
  return liste;
}
