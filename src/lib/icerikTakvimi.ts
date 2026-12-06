import { haftaKaydir, haftaKoduCoz, isoHaftaKodu } from './icerikHaftalik';

/**
 * İçerik takvimi ve önizleme resimleri (6 Aralık, Kemal: "Görmüyorum ki bunları,
 * KKM'de bana gösterdiğin bir sayfa olsun"; "Diğer haftaları bilmiyorum").
 *
 * Ajans `kkm/icerik.json`'daki satıra isteğe bağlı iki şey yazar:
 * - `hafta`: ISO hafta, "2026-W50" (gönderinin hangi haftaya ait olduğu);
 * - `onizleme`: ajans deposunda resim yolu, ör. "icerik-onizleme/ic-abc.jpg";
 *   çok sayfalı gönderide `onizlemeler` dizisi (sırayla sayfalar).
 * Resim önce `gece-turu-gorseller` dalında, yoksa ana dalda aranır.
 *
 * Saf; dosyaya da kayda da yazmaz. Test: `icerikTakvimi.test.ts`.
 */

interface TakvimSatiri { tarih: string; hafta?: unknown }
interface OnizlemeSatiri { onizleme?: unknown; onizlemeler?: unknown }

/** Satırın resim yolları, sırayla; yoksa boş dizi. Baştaki "/" atılır, tekrar eden yol bir kez. */
export function onizlemeYollari(s: OnizlemeSatiri): string[] {
  const ham = Array.isArray(s.onizlemeler) && s.onizlemeler.some(x => typeof x === 'string' && x.trim())
    ? s.onizlemeler : [s.onizleme];
  const yollar = ham.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim().replace(/^\/+/, ''));
  return [...new Set(yollar)];
}

export type HaftaEtiketi = 'bu' | 'gelecek' | 'gecen' | null;
export interface TakvimHaftasi<T> { kod: string; etiket: HaftaEtiketi; satirlar: T[] }
export interface Takvim<T> { haftalar: TakvimHaftasi<T>[]; haftasiz: T[] }

export const ETIKET_ADI: Record<Exclude<HaftaEtiketi, null>, string> = { bu: 'Bu hafta', gelecek: 'Gelecek hafta', gecen: 'Geçen hafta' };

/**
 * Hafta hafta düzen: önce bu hafta ve gelecek hafta (boş olsalar da), sonra daha
 * ileri haftalar (yakından uzağa), sonra önceki haftalar (yeniden eskiye).
 * Satırın haftası yalnız `hafta` alanı; alanı olmayan ya da bozuk olan "Haftası yok"a
 * düşer. Hafta içinde açılış sırasıyla. (Haftalık sayaç `hafta` yoksa açılış gününe
 * bakar; ajans her yeni satıra `hafta` yazınca ikisi aynı sayar.)
 */
export function takvimGrupla<T extends TakvimSatiri>(satirlar: T[], simdi = new Date()): Takvim<T> {
  const bu = isoHaftaKodu(simdi);
  const gelecek = haftaKaydir(bu, 1);
  const gecen = haftaKaydir(bu, -1);
  const kutular = new Map<string, T[]>([[bu, []], [gelecek, []]]);
  const haftasiz: T[] = [];
  for (const s of satirlar) {
    const h = haftaKoduCoz(s.hafta);
    if (!h) { haftasiz.push(s); continue; }
    const l = kutular.get(h);
    if (l) l.push(s); else kutular.set(h, [s]);
  }
  const sirali = (l: T[]) => [...l].sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
  // "2026-W50" biçimi sözlük sırasıyla zaman sırasıdır
  const ileri = [...kutular.keys()].filter(k => k > gelecek).sort();
  const geri = [...kutular.keys()].filter(k => k < bu).sort().reverse();
  const etiket = (k: string): HaftaEtiketi => (k === bu ? 'bu' : k === gelecek ? 'gelecek' : k === gecen ? 'gecen' : null);
  return {
    haftalar: [bu, gelecek, ...ileri, ...geri].map(kod => ({ kod, etiket: etiket(kod), satirlar: sirali(kutular.get(kod) || []) })),
    haftasiz: sirali(haftasiz),
  };
}
