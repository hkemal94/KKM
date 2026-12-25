import type { Icerik, Platform, Profil } from './icerikProfilleri';
import { MECRALAR, TURLER, type Mecra, type Olcu } from './icerikEsleme';
import { gonderiYazisiCoz, kopyaMetni } from './gonderiYazisi';
import { onizlemeYollari } from './icerikTakvimi';

/**
 * Gönderi → "Nereye gidecek" listesi (Kemal, 26 Aralık 2026). Tablo `icerikEsleme.ts`. Saf: kayda ve dosyaya
 * yazmaz, yazıyı kesmez, bir şey paylaşmaz. Tabloda olmayan tür ya da profilde `null`: liste çıkmaz.
 */
export interface HedefSatiri {
  platform: Platform;
  hesap: string;
  /** Hesap bugün var mı; yoksa gönderi oraya gitmez */
  acik: boolean;
  mecra: Mecra;
  olcu?: Olcu;
  /** Bu türde geçerli yazı sınırı; `null` = sınır yok ya da bilinmiyor */
  metinSiniri: number | null;
  uyarilar: string[];
}
export interface Nereye {
  hedefler: HedefSatiri[];
  reklam: string;
  not?: string;
  /** Yazı görselin içinde: ayrı yazı gitmez */
  yazisiz: boolean;
  /** Kayıttaki kanallar tablodan farklıysa kayıttakiler, değilse `null` */
  kayittaFarkli: Platform[] | null;
}
type Gonderi = Pick<Icerik, 'profil' | 'tur' | 'kanallar' | 'asama' | 'ozet' | 'onizleme' | 'onizlemeler'>;

const sayi = (n: number) => n.toLocaleString('tr-TR');

/** Sayılacak yazı. Fikirdeki düz özet gönderi yazısı değil, sayılmaz */
function yazi(i: Gonderi): string {
  const y = gonderiYazisiCoz(i.ozet);
  return y.duz && (i.asama === 'fikir' || i.asama === 'beklemede') ? '' : kopyaMetni(y);
}

export function nereyeGidecek(i: Gonderi, profiller: Profil[]): Nereye | null {
  const kural = TURLER[i.tur];
  const liste = kural?.hedefler?.[i.profil];
  if (!Array.isArray(liste)) return null;
  const metin = yazi(i);
  const harf = [...metin].length;
  const etiketler = metin.match(/#[\p{L}\p{N}_]+/gu)?.length || 0;
  const sayfa = onizlemeYollari(i).length;

  const hedefler = liste.flatMap((h): HedefSatiri[] => {
    const [platform, baskasi] = h.split(':') as [Platform, string?];
    const sahip = baskasi || i.profil;
    const mecra = MECRALAR[platform];
    const kanal = profiller.find(p => p.id === sahip)?.kanallar.find(k => k.platform === platform) || mecra.hesaplar[sahip];
    if (!kanal) return [];
    const metinSiniri = kural.metin !== undefined ? kural.metin : mecra.metin;
    const uyarilar: string[] = [];
    if (kanal.acik) {
      if (metinSiniri && harf > metinSiniri) uyarilar.push(`Yazı ${sayi(harf)} harf; sınır ${sayi(metinSiniri)}.`);
      if (kural.metin !== null && mecra.etiket && etiketler > mecra.etiket) uyarilar.push(`${etiketler} etiket var; en çok ${mecra.etiket}.`);
      if (mecra.sayfa && sayfa > mecra.sayfa) uyarilar.push(`${sayfa} görsel var; en çok ${mecra.sayfa}.`);
    }
    return [{ platform, hesap: kanal.hesap, acik: kanal.acik, mecra, olcu: kural.olculer[platform], metinSiniri, uyarilar }];
  });

  // Açılmamış hesap fark sayılmaz: kayıtta olması da olmaması da bir şeyi değiştirmiyor
  const kapali = new Set(hedefler.filter(h => !h.acik).map(h => h.platform));
  const acik = new Set(hedefler.filter(h => h.acik).map(h => h.platform));
  const kayit = [...new Set(i.kanallar || [])];
  const kayitAcik = kayit.filter(k => !kapali.has(k));
  const farkli = kayit.length > 0 && (kayitAcik.length !== acik.size || kayitAcik.some(k => !acik.has(k)));
  return { hedefler, reklam: kural.reklam, not: kural.not, yazisiz: kural.metin === null, kayittaFarkli: farkli ? kayit : null };
}

/** Tür satırında ve süzgeçte görünen kanallar: tablodaki açık hesaplar; paylaşılmış ya da tabloda olmayan gönderide kayıttaki */
export function gorunenKanallar(i: Gonderi, profiller: Profil[]): Platform[] {
  const n = i.asama === 'paylasildi' ? null : nereyeGidecek(i, profiller);
  return n ? [...new Set(n.hedefler.filter(h => h.acik).map(h => h.platform))] : i.kanallar || [];
}
