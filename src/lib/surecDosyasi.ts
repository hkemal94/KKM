import { belgeyiOku } from './depoBelgesi';
import { onbellekKur } from './onbellek';
import { ASAMALAR } from '../components/oyun/OyunSureci';

/**
 * Oyunun süreci: hangi fazdayız, her fazda ne bitti, sırada ne var, Kemal'de ne var (24 Aralık, Kemal: "fikirden
 * yayına tümünü görebileceğim bir yapı, faz faz ilerlemeli").
 *
 * Oyunun deposunda durur (`docs/surec.json`), ajans öneri PR'ıyla günceller; KKM yalnız okur. Dosya yoksa oyunun
 * ekranı eskisi gibi kalır (Bugün, Yayın). Biçimi:
 * {
 *   "oyun": "…", "guncelleme": "2026-12-24", "faz": "konsept",
 *   "fazlar": { "konsept": { "bitti": ["…"], "sirada": ["…"], "sende": ["…"] }, "gdd": { … } }
 * }
 * `faz` ve o fazın en az bir satırı zorunlu; öbür fazlar ve listeler yazılmayabilir (boş bölüm görünmez). Dosya bozuksa,
 * faz tanınmıyorsa ya da zorunlu alan eksikse hata çıkmaz, dosya yokmuş gibi eski ekran gelir.
 * Fazın durumu ayrıca yazılmaz, `faz`dan hesaplanır: öncekiler bitti, o faz "buradayız", sonrakilerin sırası gelmedi.
 * Böylece iki faz aynı anda açık olamaz. Faz kimlikleri `OyunSureci.ts` → `ASAMALAR`. Yayının maddeleri burada değil,
 * `docs/cikis-hazirlik.json`'dadır.
 */
export const SUREC_YOLU = 'docs/surec.json';

export interface FazIsleri { bitti: string[]; sirada: string[]; sende: string[] }
export interface Surec { faz: string; guncelleme: string; fazlar: Record<string, FazIsleri> }
export type FazDurumu = 'bitti' | 'simdi' | 'sonra';

const satirlar = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()) : []);

/** Dosyanın metni → süreç; bozuk ya da eksikse null (ekran eskisi gibi kalır) */
export function sureciCoz(ham: string): Surec | null {
  let d: { faz?: unknown; guncelleme?: unknown; fazlar?: Record<string, Partial<Record<keyof FazIsleri, unknown>> | null> } | null = null;
  try { d = JSON.parse(ham); } catch { return null; }
  if (!d || typeof d.faz !== 'string' || !ASAMALAR.some(a => a.id === d.faz)) return null;
  const fazlar: Surec['fazlar'] = {};
  for (const a of ASAMALAR) {
    const f = d.fazlar?.[a.id];
    fazlar[a.id] = { bitti: satirlar(f?.bitti), sirada: satirlar(f?.sirada), sende: satirlar(f?.sende) };
  }
  const simdi = fazlar[d.faz];
  if (!simdi.bitti.length && !simdi.sirada.length && !simdi.sende.length) return null;
  return { faz: d.faz, guncelleme: typeof d.guncelleme === 'string' ? d.guncelleme : '', fazlar };
}

export function fazDurumu(s: Surec, fazId: string): FazDurumu {
  const sira = (id: string) => ASAMALAR.findIndex(a => a.id === id);
  const fark = sira(fazId) - sira(s.faz);
  return fark < 0 ? 'bitti' : fark === 0 ? 'simdi' : 'sonra';
}

const onbellek = onbellekKur<Surec | null>(5 * 60_000);
/** Oyunun süreci; dosya yoksa ya da okunamadıysa null */
export const sureciOku = (depo: string): Promise<Surec | null> =>
  onbellek.al(depo, async () => sureciCoz((await belgeyiOku(depo, [SUREC_YOLU])).metin)).catch(() => null);
