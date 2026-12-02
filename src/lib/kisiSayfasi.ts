import { kunyeDolu } from '../components/wiki/wikiSchema';

/**
 * Kişi maddesinin Profil sayfası (2 Aralık, Kemal: KKM gezisi 10. not). İki düzen denendi
 * (Yazı / Profil); Kemal Profil'i seçti, Yazı düzeni ve seçici kalktı. Profil şimdilik yalnız
 * pilot kişide (Ahmet Özdemir) görünür; öbür kişi sayfaları eskisi gibi. Hepsi yalnız ekranda
 * hesaplanır; kayda bir şey yazılmaz.
 *
 *  - Portrenin sağında, adın altında künyenin bütün dolu alanları ("Bilinmiyor" boş sayılır,
 *    `kunyeDolu`). Ad bir kez, başlıkta; Adı, Soyadı, Tam adı satırı tekrar etmez.
 *  - "Doğum yılı" ve "Yaşam" yerine ayrı "Doğum" ve "Ölüm" satırı; yalnız yıl ("1940", "1940–" değil).
 *    Ölüm boşsa satır yok.
 */

/**
 * Profil düzeninin açık olduğu kişiler (madde kimliği). Kemal onaylayınca bütün kişilere
 * yaymak için bu satır `'herkes'` olur.
 */
export const PROFIL_PILOTU: readonly string[] | 'herkes' = [
  'madde_1795530051659_ze3ru', // Ahmet Özdemir
];

/** Bu kişi maddesi Profil düzeninde mi gösterilir */
export const profilDuzeninde = (maddeId: string): boolean =>
  typeof PROFIL_PILOTU === 'string' || PROFIL_PILOTU.includes(maddeId);

export interface KunyeSatiri { id: string; label: string; value: string }

/** Süren yıldaki tire düşer: "1940–" → "1940" */
export const yalnizYil = (s: string): string => s.trim().replace(/\s*[–—-]\s*$/, '').trim();

/** Doğum ve ölüm, "Doğum yılı" ve "Yaşam"tan: "1920–1987" → 1920 / 1987; "1940–" → 1940 / — */
export function dogumOlum(dogumYili: string, yasam: string): { dogum: string; olum: string } {
  const dy = kunyeDolu(dogumYili || '') ? yalnizYil(dogumYili) : '';
  const y = kunyeDolu(yasam || '') ? yasam.trim() : '';
  const m = y.match(/^(.*?)\s*[–—-]\s*(.*)$/);
  const yasamDogum = yalnizYil(m ? m[1] : y);
  const olum = m ? m[2].trim() : '';
  return { dogum: dy || yasamDogum, olum: kunyeDolu(olum) ? olum : '' };
}

/** Hesaplanan "Çocukları" satırının kimliği (ekranda bağlantı olur) */
export const COCUK_HESAP = 'cocuk_hesap';

const adListesi = (s: string): string[] =>
  s.split(/\s*(?:,|;|\bve\b)\s*/i).map(x => x.trim().toLocaleLowerCase('tr')).filter(Boolean).sort();

/**
 * Künyeye hesaplanan "Çocukları" satırı (2 Aralık, Kemal). Künyede elle yazılmış
 * "Çocukları" / "Çocuğu" satırı aynı adları taşıyorsa (sıra fark etmez) tek satır kalır,
 * hesaplanan onun yerine oturur; farklıysa ikisi de görünür ("Eşi" gibi). Kayda yazılmaz.
 */
export function cocukSatiriEkle(satirlar: KunyeSatiri[], cocukAdlari: string[]): KunyeSatiri[] {
  if (!cocukAdlari.length) return satirlar;
  const hesap: KunyeSatiri = { id: COCUK_HESAP, label: 'Çocukları', value: cocukAdlari.join(', ') };
  const istenen = adListesi(hesap.value).join('|');
  const n = satirlar.findIndex(s => s.id !== COCUK_HESAP
    && /^çocu(kları|ğu)$/.test(s.label.trim().toLocaleLowerCase('tr'))
    && adListesi(s.value).join('|') === istenen);
  if (n >= 0) return satirlar.map((s, i) => (i === n ? hesap : s));
  return [...satirlar, hesap];
}

/** Başlıkta zaten yazan ad alanları; profilde tekrar edilmez */
const AD_ALANLARI = new Set(['tam_ad', 'adi', 'soyadi']);
const YIL_ALANLARI = new Set(['dogumYili', 'yasam']);

/**
 * Profilde adın altındaki satırlar: künyenin dolu alanları, künyedeki sırasıyla. Ad alanları
 * çıkar; "Doğum yılı" ve "Yaşam" hangisi önce geliyorsa onun yerine "Doğum" ve "Ölüm" oturur.
 * Aynı başlık ve değerle ikinci kez gelen satır (ör. hesaplanan "Eşi") tekrar edilmez.
 */
export function profilKunyesi(satirlar: KunyeSatiri[]): KunyeSatiri[] {
  const deger = (id: string) => satirlar.find(s => s.id === id)?.value || '';
  const { dogum, olum } = dogumOlum(deger('dogumYili'), deger('yasam'));
  const cikti: KunyeSatiri[] = [];
  const gorulen = new Set<string>();
  let yillarKondu = false;
  for (const s of satirlar) {
    if (AD_ALANLARI.has(s.id)) continue;
    if (YIL_ALANLARI.has(s.id)) {
      if (yillarKondu) continue;
      yillarKondu = true;
      if (dogum) cikti.push({ id: 'dogum_profil', label: 'Doğum', value: dogum });
      if (olum) cikti.push({ id: 'olum_profil', label: 'Ölüm', value: olum });
      continue;
    }
    if (!kunyeDolu(s.value)) continue;
    const anahtar = `${s.label.trim().toLocaleLowerCase('tr')}|${s.value.trim()}`;
    if (gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    cikti.push({ ...s, value: s.value.trim() });
  }
  return cikti;
}
