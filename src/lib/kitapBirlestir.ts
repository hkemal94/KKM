import type { Item } from '../types';
import { canliBolumler, canliKitaplar, kitabinBolumleri } from './kitapRafi';

/**
 * Ajansın `kitapBirlestir` kararı (3 Aralık, Kemal: rafta iki kayıt var, "Yarınlara Umut
 * Bağlayanlar Serisi" ve "Yarınlara Umut Bağlayanlar"; tek kitap olsun). Saf iş: kayda
 * yazmaz, yalnız ne olacağını söyler; kayıt Kemal Onay bekleyenler'de "Uygula"ya basınca
 * değişir (`ajansKararlari.ts`).
 *
 * - `kitap` (taşınacak kitap) ve `hedefKitap` adla bulunur (Kitap ekranındaki kitap kaydı,
 *   `kitap_proje`); bulunamaz ya da aynı adla birden çok varsa çakışma.
 * - Taşınacak kitabın canlı bölümleri kendi sırasıyla hedefe geçer: bölümün kendisi taşınır
 *   (`metadata.bookId`), yazısına dokunulmaz. Hedefte `sonraBolum`'dan hemen sonra yer alır
 *   (bölüm adı; "Bölüm 3:" kısmı sayılmaz); verilmezse sona. Arkadaki bölümler gerektiği
 *   kadar kayar (`chapterIndex`); başlığında "Bölüm N:" olan bölümün numarası da yeni sırayla
 *   yazılır (Kitap ekranı bölüme sırasını böyle yazar).
 * - Kitap düzeyindeki veri (açıklama = `notes`, kapak = `images`) hedefte boşsa taşınır,
 *   doluysa dokunulmaz; ikisi de önizlemede söylenir.
 * - Sonra boşalan kitap kaydı silinir ve adı hedefin `eskiAdlar`ına girer.
 * - İkinci basışta: taşınacak kitap yok ve adı hedefin eski adlarında ise yapılmış sayılır.
 */
export interface KitapBirlestirKarari { kitap: string; hedefKitap: string; sonraBolum?: string }

const kucuk = (s: string) => (s || '').trim().replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');
/** "Bölüm 3: Devir teslim" → "Devir teslim" */
export const bolumAdiYalin = (t: string) => (t || '').replace(/^\s*bölüm\s+\d+\s*[:.\-–—]\s*/i, '').trim();
const onekVar = (t: string) => /^\s*bölüm\s+\d+\s*[:.\-–—]/i.test(t || '');
const siraOku = (b: Item) => { const n = Number(b.metadata?.chapterIndex); return Number.isFinite(n) && n > 0 ? n : null; };
const liste = (x: unknown): string[] => (Array.isArray(x) ? x.filter((a): a is string => typeof a === 'string') : []);

/** Kitap ekranının "Yeni kitap" kaydına gelen yer tutucu açıklama dolu sayılmaz */
const KITAP_YER_TUTUCU = 'Yeni kitap kurgusu notları...';
const aciklama = (k: Item) => { const t = (k.notes || '').trim(); return t === KITAP_YER_TUTUCU ? '' : t; };

const baslikla = (b: Item, n: number) => (onekVar(b.title) ? `Bölüm ${n}: ${bolumAdiYalin(b.title)}` : b.title);

/**
 * Ortak taşıma ve kaydırma (`kitapBirlestir`, `bolumTasi`): `tasinacak` bölümler hedefin `yer`inci bölümünden
 * önce (0 = en başa) arka arkaya yer alır; ilk sırası `ilkSira` (verilmezse öndeki bölümün sırasından sonra).
 * Arkadaki bölümler sırası çakışmadıkça yerinde kalır, çakışırsa kayar. Başlığında "Bölüm N:" olanın numarası
 * yeni sırayla yazılır (Kitap ekranının kuralı); bölümlerin yazısına dokunulmaz.
 */
export function yerlestir(hedefBolumleri: Item[], yer: number, tasinacak: Item[], hedefId: string, ilkSira?: number) {
  let son = ilkSira !== undefined ? ilkSira - 1 : yer > 0 ? (siraOku(hedefBolumleri[yer - 1]) ?? yer) : 0;
  const tasinan = tasinacak.map(b => {
    son += 1;
    const eskiKitap = b.metadata?.bookId;
    const links = (b.links || []).map(l => (l === eskiKitap ? hedefId : l));
    return { ...b, title: baslikla(b, son), links: links.includes(hedefId) ? links : [...links, hedefId],
      metadata: { ...(b.metadata || {}), bookId: hedefId, chapterIndex: son } } as Item;
  });
  const kayan: Array<{ eski: number | null; yeni: Item }> = [];
  for (const b of hedefBolumleri.slice(yer)) {
    const eski = siraOku(b);
    const n = eski !== null && eski > son ? eski : son + 1;
    son = n;
    const title = baslikla(b, n);
    if (n !== eski || title !== b.title) kayan.push({ eski, yeni: { ...b, title, metadata: { ...(b.metadata || {}), chapterIndex: n } } as Item });
  }
  return { tasinan, kayan };
}

export interface KitapBirlestirPlani {
  yapildi: boolean;
  cakisma: string | null;
  kaynak: Item | null;
  hedef: Item | null;
  /** `sonraBolum`'un hedefteki adı (yoksa sona eklenir) */
  sonraAdi: string | null;
  /** Hedefe geçen bölümler (yeni hâliyle) */
  tasinan: Item[];
  /** Hedefte sırası ya da başlık numarası değişen bölümler: [eski sıra, yeni hâli] */
  kayan: Array<{ eski: number | null; yeni: Item }>;
  /** Hedef kitabın yeni hâli (eski ad, taşınan açıklama / kapak) */
  hedefYeni: Item | null;
  /** Hedefe taşınan kitap verisi ("açıklama", "kapak") */
  tasinanVeri: string[];
  /** Taşınacak kitapta olup hedefte dolu olduğu için taşınmayan veri */
  kalanVeri: string[];
}

const bos = (p: Partial<KitapBirlestirPlani>): KitapBirlestirPlani => ({
  yapildi: false, cakisma: null, kaynak: null, hedef: null, sonraAdi: null,
  tasinan: [], kayan: [], hedefYeni: null, tasinanVeri: [], kalanVeri: [], ...p,
});

export function kitapBirlestirPlani(items: Item[], k: KitapBirlestirKarari): KitapBirlestirPlani {
  const kaynakAdi = (k.kitap || '').trim(), hedefAdi = (k.hedefKitap || '').trim();
  if (!kaynakAdi || !hedefAdi) return bos({ cakisma: 'taşınacak ya da hedef kitabın adı boş' });
  if (kucuk(kaynakAdi) === kucuk(hedefAdi)) return bos({ cakisma: 'iki kitabın adı aynı' });
  const kitaplar = canliKitaplar(items);
  const adla = (ad: string) => kitaplar.filter(b => kucuk(b.title) === kucuk(ad));
  const h = adla(hedefAdi), s = adla(kaynakAdi);
  if (h.length !== 1) return bos({ cakisma: h.length ? `"${hedefAdi}" adıyla birden çok kitap var` : `"${hedefAdi}" kitabı bulunamadı` });
  const hedef = h[0];
  const eskiAdlar = liste(hedef.metadata?.eskiAdlar);
  if (!s.length && eskiAdlar.some(a => kucuk(a) === kucuk(kaynakAdi))) return bos({ yapildi: true, hedef });
  if (s.length !== 1) return bos({ hedef, cakisma: s.length ? `"${kaynakAdi}" adıyla birden çok kitap var` : `"${kaynakAdi}" kitabı bulunamadı` });
  const kaynak = s[0];

  const bolumler = canliBolumler(items);
  const hedefBolumleri = kitabinBolumleri(bolumler, hedef.id);
  const kaynakBolumleri = kitabinBolumleri(bolumler, kaynak.id);
  let yer = hedefBolumleri.length;
  let sonraAdi: string | null = null;
  const sonra = (k.sonraBolum || '').trim();
  if (sonra) {
    const n = hedefBolumleri.map((b, i) => (kucuk(bolumAdiYalin(b.title)) === kucuk(bolumAdiYalin(sonra)) ? i : -1)).filter(i => i >= 0);
    if (n.length !== 1) return bos({ kaynak, hedef, cakisma: n.length ? `hedefte "${sonra}" adıyla birden çok bölüm var` : `hedefte "${sonra}" bölümü bulunamadı` });
    yer = n[0] + 1;
    sonraAdi = bolumAdiYalin(hedefBolumleri[n[0]].title);
  }

  const { tasinan, kayan } = yerlestir(hedefBolumleri, yer, kaynakBolumleri, hedef.id);

  // Kitap düzeyindeki veri: hedefte boşsa taşınır, doluysa dokunulmaz
  const tasinanVeri: string[] = [], kalanVeri: string[] = [];
  let hedefYeni: Item = { ...hedef, metadata: { ...(hedef.metadata || {}), eskiAdlar: [...eskiAdlar.filter(a => kucuk(a) !== kucuk(kaynak.title)), kaynak.title.trim()] } as Item['metadata'] };
  if (aciklama(kaynak) && aciklama(kaynak) !== aciklama(hedef)) {
    if (!aciklama(hedef)) { hedefYeni = { ...hedefYeni, notes: kaynak.notes }; tasinanVeri.push('açıklama'); } else kalanVeri.push('açıklama');
  }
  const kapak = (kaynak.images || []).filter(x => typeof x === 'string' && x);
  if (kapak.length) {
    if (!(hedef.images || []).length) { hedefYeni = { ...hedefYeni, images: kapak }; tasinanVeri.push('kapak'); } else kalanVeri.push('kapak');
  }
  return { yapildi: false, cakisma: null, kaynak, hedef, sonraAdi, tasinan, kayan, hedefYeni, tasinanVeri, kalanVeri };
}

/** "Giriş" → "Giriş'ten", "Bilmem" → "Bilmem'den"; harfle bitmeyen ad "… bölümünden" */
function ayrilma(ad: string): string {
  const t = ad.trim();
  const sonHarf = t.slice(-1).toLocaleLowerCase('tr');
  if (!/\p{L}/u.test(sonHarf)) return `${t} bölümünden`;
  const unluler = [...t.toLocaleLowerCase('tr')].filter(c => 'aıoueiöü'.includes(c));
  const kalin = 'aıou'.includes(unluler[unluler.length - 1] || 'e');
  return `${t}'${'fstkçşhp'.includes(sonHarf) ? 't' : 'd'}${kalin ? 'an' : 'en'}`;
}

/** Onay listesindeki satır: hangi bölümler nereye, ne kayar, hangi kayıt silinir */
export function kitapBirlestirOnizleme(items: Item[], k: KitapBirlestirKarari): string {
  const p = kitapBirlestirPlani(items, k);
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}.`;
  if (p.yapildi) return `${k.hedefKitap}: zaten birleştirilmiş`;
  const adlar = p.tasinan.map(b => bolumAdiYalin(b.title)).join(', ');
  const yer = p.sonraAdi ? ` (${ayrilma(p.sonraAdi)} sonra)` : ' (sona)';
  const parcalar = [
    `${adlar ? `${adlar} → ` : 'Taşınacak bölüm yok; '}${p.hedef!.title}${adlar ? yer : ''}; '${p.kaynak!.title}' kaydı silinir, adı eski adlara girer.`,
    p.kayan.length ? `Kayan: ${p.kayan.map(x => `${bolumAdiYalin(x.yeni.title)} (${x.eski ?? '?'} → ${x.yeni.metadata?.chapterIndex})`).join(', ')}.` : '',
    p.tasinanVeri.length ? `Hedefe taşınır: ${p.tasinanVeri.join(', ')}.` : '',
    p.kalanVeri.length ? `Taşınmaz (hedefte dolu): ${p.kalanVeri.join(', ')}.` : '',
  ];
  return parcalar.filter(Boolean).join(' ');
}

/**
 * Ajansın `bolumTasi` kararı (3 Aralık, Kemal): kitabı olmayan ya da yanlış kitapta duran tek bir bölüm
 * bir kitaba bağlanır. `bolum` bölümün kayıt kimliği ya da tam başlığı (arşivsiz `kitap_bolum`, tek eşleşme),
 * `hedefKitap` kitabın adı, `sira` hedefteki sırası (1'den). Bölüm o sıraya konur, hedefte o sıradan
 * itibaren olanlar gerektiği kadar kayar; yazısına dokunulmaz. İsteğe bağlı `yeniAd` verilirse bölümün başlığı
 * "Bölüm N: yeniAd" olur (Kitap ekranının ve `kitapBolumu`nun biçimi; aynı listede ardından gelen `kitapBolumu`
 * bölümü bu adla bulur). Zaten hedefte o sıradaysa (ve `yeniAd` verildiyse adı da tutuyorsa) yapılmış sayılır.
 */
export interface BolumTasiKarari { bolum: string; hedefKitap: string; sira: number; yeniAd?: string }

export function bolumTasiPlani(items: Item[], k: BolumTasiKarari) {
  const bos = { yapildi: false, bolum: null as Item | null, hedef: null as Item | null, eskiKitap: null as Item | null, tasinan: null as Item | null, kayan: [] as Array<{ eski: number | null; yeni: Item }> };
  const ad = (k.bolum || '').trim(), hedefAdi = (k.hedefKitap || '').trim();
  if (!ad || !hedefAdi) return { ...bos, cakisma: 'bölüm ya da hedef kitap boş' };
  if (typeof k.sira !== 'number' || !Number.isInteger(k.sira) || k.sira < 1) return { ...bos, cakisma: 'sıra 1 ya da daha büyük bir tam sayı olmalı' };
  const kitaplar = canliKitaplar(items);
  const h = kitaplar.filter(b => kucuk(b.title) === kucuk(hedefAdi));
  if (h.length !== 1) return { ...bos, cakisma: h.length ? `"${hedefAdi}" adıyla birden çok kitap var` : `"${hedefAdi}" kitabı bulunamadı` };
  const hedef = h[0];
  const bolumler = canliBolumler(items);
  const kimlikle = bolumler.filter(b => b.id === ad);
  const b = kimlikle.length ? kimlikle : bolumler.filter(x => kucuk(x.title) === kucuk(ad));
  if (b.length !== 1) return { ...bos, hedef, cakisma: b.length ? `"${ad}" başlığında birden çok bölüm var` : `"${ad}" bölümü bulunamadı` };
  const bolum = b[0];
  const eskiKitap = kitaplar.find(x => x.id === bolum.metadata?.bookId) || null;
  const yeniAd = (k.yeniAd || '').trim();
  const adTutuyor = !yeniAd || kucuk(bolumAdiYalin(bolum.title)) === kucuk(bolumAdiYalin(yeniAd));
  if (bolum.metadata?.bookId === hedef.id && siraOku(bolum) === k.sira && adTutuyor) return { ...bos, yapildi: true, bolum, hedef, eskiKitap, cakisma: null };
  const hedefBolumleri = kitabinBolumleri(bolumler, hedef.id).filter(x => x.id !== bolum.id);
  const yer = hedefBolumleri.filter(x => (siraOku(x) ?? Infinity) < k.sira).length;
  const { tasinan, kayan } = yerlestir(hedefBolumleri, yer, [bolum], hedef.id, k.sira);
  const ilk = yeniAd ? ({ ...tasinan[0], title: `Bölüm ${k.sira}: ${bolumAdiYalin(yeniAd)}` } as Item) : tasinan[0];
  return { yapildi: false, cakisma: null, bolum, hedef, eskiKitap, tasinan: ilk, kayan };
}

/** Onay listesindeki satır: "'Bölüm' → 'Kitap', 5. sıra; sonrakiler bir kayar" */
export function bolumTasiOnizleme(items: Item[], k: BolumTasiKarari): string {
  const p = bolumTasiPlani(items, k);
  if (p.cakisma) return `Çakışma, uygulanmaz: ${p.cakisma}.`;
  if (p.yapildi) return `'${p.bolum!.title}': zaten ${p.hedef!.title} kitabında ${k.sira}. sırada`;
  const yeniAd = p.tasinan!.title !== p.bolum!.title ? ` (başlığı '${p.tasinan!.title}' olur)` : '';
  const nereden = p.eskiKitap && p.eskiKitap.id !== p.hedef!.id ? ` '${p.eskiKitap.title}' kitabından çıkar.` : '';
  const kayan = p.kayan.length ? `; sonrakiler kayar: ${p.kayan.map(x => `${bolumAdiYalin(x.yeni.title)} (${x.eski ?? '?'} → ${x.yeni.metadata?.chapterIndex})`).join(', ')}` : '';
  return `'${p.bolum!.title}' → '${p.hedef!.title}', ${k.sira}. sıra${yeniAd}${kayan}.${nereden}`;
}
