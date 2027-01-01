import type { Item } from '../types';
import { maddeGorseli, portreMi, siluetMi, vikiGorseliMi } from './maddeGorseli';
import { satirYeri, sendenBekliyorMu, type YapilacakSatiri } from './yapilacaklar';

/**
 * Ana sayfanın saf işleri (1 Ocak 2027, Kemal'in onayladığı örnek ekran). Ağ yok, hiçbir yere yazmaz.
 * Test: `anaSayfa.test.ts`.
 */

const GUN_MS = 86_400_000;

// ------------------------------------------------------------ Senden ne bekleniyor

/**
 * Yapılacaklar satırının açıklamasındaki numaralı seçenekler ("1) … (önerimiz)"). Ajans hep bu biçimde yazar
 * (`araclar/yapilacaklar.py`). `soru` seçeneklerden önceki yazı; seçeneklerden sonraki kullanım notu alınmaz.
 */
export interface Secenek { no: number; metin: string; onerilen: boolean }
export function secenekleriAyir(desc: string | undefined): { soru: string; secenekler: Secenek[] } {
  const satirlar = (desc || '').split('\n');
  const secenekler: Secenek[] = [];
  let ilk = -1;
  satirlar.forEach((s, i) => {
    const m = /^\s*(\d)\)\s+(.+?)\s*$/.exec(s);
    if (!m || Number(m[1]) !== secenekler.length + 1) return;
    if (ilk < 0) ilk = i;
    secenekler.push({ no: secenekler.length + 1, metin: m[2].replace(/\s*\(önerimiz\)$/, ''), onerilen: /\(önerimiz\)$/.test(m[2]) });
  });
  // Tek numaralı satır seçenek değil, yazının parçasıdır
  if (secenekler.length < 2) return { soru: (desc || '').trim(), secenekler: [] };
  return { soru: satirlar.slice(0, ilk).join('\n').trim(), secenekler };
}
/** Seçilen cevap nota yazılır; satırda Kemal'in eski notu varsa altında kalır */
export const secenekNotu = (s: Secenek, eski = '') => [`${s.no}) ${s.metin}`, eski.trim()].filter(Boolean).join('\n');

// -------------------------------------------------------------------- Unutulanlar

export const UNUTMA_GUNU = 14;
export const UNUTULAN_SAYISI = 5;

/** Satıra son dokunuş (ms); hiçbir tarihi yoksa null: yaşı bilinmiyor, uydurulmaz */
export function sonDokunus(s: YapilacakSatiri): number | null {
  const anlar = [s.changedAt, s.sentAt, s.handledAt, ...(Array.isArray(s.log) ? s.log.map(l => l?.at) : [])]
    .map(x => Date.parse(x || '')).filter(x => !Number.isNaN(x));
  return anlar.length ? Math.max(...anlar) : null;
}
/** Haftanın pazartesisi, yerel gece yarısı */
export function pazartesi(simdi: Date): Date {
  const d = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
/**
 * Pazartesi günü 14 gündür dokunulmamış açık satırlar, en eskisi önce, en çok 5. Liste haftada bir yenilenir; hafta
 * içinde dokunulan satır hemen düşer. Park'takiler, kurallar ve zaten Kemal'i bekleyenler (sayfanın başında) girmez.
 */
export function unutulanlar(satirlar: YapilacakSatiri[], simdi: Date): Array<{ satir: YapilacakSatiri; gun: number }> {
  const sinir = pazartesi(simdi).getTime() - UNUTMA_GUNU * GUN_MS;
  return satirlar
    .filter(s => satirYeri(s) !== 'kapandi' && s.bucket !== 'park' && s.phase !== 'park' && s.kind !== 'kural' && !sendenBekliyorMu(s))
    .flatMap(satir => { const an = sonDokunus(satir); return an !== null && an <= sinir ? [{ satir, an }] : []; })
    .sort((a, b) => a.an - b.an).slice(0, UNUTULAN_SAYISI)
    .map(({ satir, an }) => ({ satir, gun: Math.floor((simdi.getTime() - an) / GUN_MS) }));
}

// -------------------------------------------------------------- Düzada'dan bir parça

const PARCA_TURLERI = new Set(['yer', 'cadde', 'meydan', 'yer_adi', 'ada', 'mekân', 'dükkân', 'kulüp', 'kisi', 'karakter', 'olay']);

/** Maddenin yazısından ilk bir iki cümle; künye satırı ("Kuruluş: 1954") ve başlık atlanır. Hiçbir şey eklenmez. */
export function ilkCumleler(metin: string | undefined, enFazla = 170): string {
  const govde = (metin || '').split('\n').map(s => s.trim()).filter(s => s && !/^#/.test(s) && !/^[^.!?:]{1,40}:\s/.test(s)).join(' ').replace(/\*\*/g, '');
  // "19. yüzyıl" cümle sonu değildir: ardından büyük harf gelmeli
  const cumleler = govde.split(/(?<=[.!?])\s+(?=[\p{Lu}"“])/u).filter(c => /[.!?]$/.test(c));
  let sonuc = '';
  for (const c of cumleler) {
    const yeni = `${sonuc} ${c.trim()}`.trim();
    if (yeni.length > enFazla) break;
    sonuc = yeni;
  }
  return sonuc;
}

export interface AdaParcasi { item: Item; gorsel: string; yazi: string }
/** Günün parçası: çizimi ve yazısı olan viki maddeleri sırayla döner; aynı gün hep aynı madde */
export function adaParcasi(items: Item[], simdi: Date): AdaParcasi | null {
  const adaylar = items.flatMap(item => {
    if (item.archived || item.isProposal || !PARCA_TURLERI.has(item.type)) return [];
    const gorsel = maddeGorseli(item);
    if (!vikiGorseliMi(gorsel) || siluetMi(gorsel) || portreMi(gorsel)) return [];
    const bolumler = (item.metadata?.wikiSections as Array<{ content?: string }> | undefined) || [];
    const yazi = [item.notes, ...bolumler.map(b => b?.content)].map(m => ilkCumleler(m)).find(Boolean);
    return yazi ? [{ item, gorsel, yazi }] : [];
  }).sort((a, b) => a.item.id.localeCompare(b.item.id));
  if (!adaylar.length) return null;
  const gun = Math.floor(Date.UTC(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()) / GUN_MS);
  return adaylar[gun % adaylar.length];
}
