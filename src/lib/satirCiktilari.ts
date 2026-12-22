import { AJANS_DEPOSU } from './ajansDeposu';
import { githubHam } from './oyunAyarlari';
import { YAPILACAKLAR_DALI } from './yapilacaklarDeposu';
import type { YapilacakSatiri } from './yapilacaklar';

/**
 * Yapılacaklar satırındaki ajans çıktıları (22 Aralık, Kemal: "Çıktıların kontrolünü de KKM tablosundan
 * yapayım; videoları oradan izler, sesleri dinlerim."). Satırın `medya` alanını ajans yazar, KKM yalnız
 * okur; dosya ajansın gizli deposunda `medya/<ad>`. Dosya yalnız Kemal dokununca iner, yalnız bellekte
 * durur, diske yazılmaz.
 */
export type CiktiTuru = 'video' | 'ses' | 'gorsel' | 'belge';
export interface SatirCiktisi { ad: string; tur: CiktiTuru; baslik?: string }

export const MEDYA_KLASORU = 'medya';
const TURLER: CiktiTuru[] = ['video', 'ses', 'gorsel', 'belge'];

/** Satırın gösterilebilen çıktıları; tanınmayan ya da bozuk olan atlanır, aynı dosya bir kez */
export function satirCiktilari(s: Pick<YapilacakSatiri, 'medya'>): SatirCiktisi[] {
  const gorulen = new Set<string>();
  return (Array.isArray(s.medya) ? s.medya : []).filter(m => {
    if (!m || typeof m.ad !== 'string' || !m.ad || /[/\\]|^\.+$/.test(m.ad) || !TURLER.includes(m.tur) || gorulen.has(m.ad)) return false;
    gorulen.add(m.ad);
    return true;
  });
}

const MIME: Record<string, string> = {
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  pdf: 'application/pdf', md: 'text/markdown;charset=utf-8', txt: 'text/plain;charset=utf-8'
};
const uzanti = (ad: string) => /\.([a-z0-9]+)$/i.exec(ad)?.[1].toLowerCase() || '';
/** GitHub ham dosyaya kendi türünü yazar; Safari doğru tür olmadan oynatmaz. Tanınmayan tür (html gibi) hiç çalıştırılmaz, iner. */
export function mimeTuru({ ad, tur }: Pick<SatirCiktisi, 'ad' | 'tur'>): string {
  const t = MIME[uzanti(ad)] || 'application/octet-stream';
  return tur === 'ses' ? t.replace(/^video\/(mp4|webm)$/, 'audio/$1') : t;
}
/** Ekranda yazı olarak okunan belge */
export const yaziMi = (ad: string) => ['md', 'txt'].includes(uzanti(ad));

/** İnenler, en son kullanılan sonda; toplam sınırı aşınca en eskiler bırakılır (telefonun belleği) */
const ONBELLEK_SINIRI = 60 * 1024 * 1024;
const onbellek = new Map<string, Blob>();
function sakla(ad: string, b: Blob) {
  onbellek.delete(ad); onbellek.set(ad, b);
  let toplam = [...onbellek.values()].reduce((n, x) => n + x.size, 0);
  for (const [k, x] of onbellek) {
    if (toplam <= ONBELLEK_SINIRI || k === ad) break;
    onbellek.delete(k); toplam -= x.size;
  }
}
export const ciktiyiUnut = (ad: string) => { onbellek.delete(ad); };

/** Bu kadar süre hiç veri gelmezse indirme bırakılır */
const DURMA_SINIRI_MS = 45_000;

/**
 * Çıktıyı indirir. GitHub'ın içerik ucu 1 MB'tan büyük dosyada içeriği boş döner; bu yüzden ham istek.
 * `ilerleme`: yüzde; GitHub boyu söylemezse null.
 */
export async function ciktiyiIndir(anahtar: string, c: SatirCiktisi, ilerleme: (yuzde: number | null) => void, vazgec: AbortSignal): Promise<Blob> {
  const hazir = onbellek.get(c.ad);
  if (hazir) { sakla(c.ad, hazir); return hazir; }
  const kesici = new AbortController();
  const birak = () => kesici.abort();
  vazgec.addEventListener('abort', birak);
  let z: ReturnType<typeof setTimeout> | undefined;
  let durdu = false;
  const canli = () => { clearTimeout(z); z = setTimeout(() => { durdu = true; kesici.abort(); }, DURMA_SINIRI_MS); };
  try {
    canli();
    const r = await githubHam(anahtar, `/repos/${AJANS_DEPOSU}/contents/${MEDYA_KLASORU}/${encodeURIComponent(c.ad)}?ref=${YAPILACAKLAR_DALI}`, kesici.signal);
    // Sıkıştırılmış yanıtta boy inen veriyle tutmaz
    const boy = r.headers.get('content-encoding') ? 0 : Number(r.headers.get('content-length')) || 0;
    const parcalar: BlobPart[] = [];
    if (r.body) {
      const okuyucu = r.body.getReader();
      for (let inen = 0; ;) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        canli();
        parcalar.push(value);
        inen += value.length;
        ilerleme(boy ? Math.min(99, Math.floor((inen / boy) * 100)) : null);
      }
    } else parcalar.push(await r.arrayBuffer());
    const b = new Blob(parcalar, { type: mimeTuru(c) });
    if (!b.size) throw new Error('dosya boş geldi');
    sakla(c.ad, b);
    return b;
  } catch (e) {
    if (durdu) throw new Error('GitHub yanıt vermedi');
    if (e instanceof TypeError) throw new Error('bağlantı koptu');
    throw e;
  } finally {
    clearTimeout(z);
    vazgec.removeEventListener('abort', birak);
  }
}
