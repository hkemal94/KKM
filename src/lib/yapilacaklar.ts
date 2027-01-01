/**
 * Yapılacaklar tablosu (22 Aralık, Kemal: "Bu tabloyu KKM'ye entegre edebilecek miyiz? Edebilirsek yap.").
 *
 * Tablo ajansın gizli deposunda, `yapilacaklar` dalında `yapilacaklar.json` olarak durur; KKM ve Kems
 * aynı dosyaya yazar. İki taraf birbirinin değişikliğini silmesin diye KKM hiçbir zaman ekrandaki
 * tablonun tamamını yazmaz: Kemal'in dokunduğu satırların dokunduğu alanları (`Bekleyen`) dosyanın o
 * anki hâlinin üstüne uygular (`birlestir`). Konuşmaya (`log`), `handledAt` gibi Kol ve Kems'in alanlarına ve
 * tanımadığı alanlara dokunmaz. Gönder, satırın eski grubunu (`bucket`) ve üstlenenini boşaltır: satır Sırada'ya girer.
 *
 * "Kol olarak yaz" açıkken (22 Aralık) Ajan Kolu üstlenir, cevap yazar, kapatır. Bunlar `Bekleyen`in ayrı
 * bölümlerinde durur (`kol`, `konusma`, `okunan`); Kemal'in düğmeleri onlara hiç yazmaz. Konuşma yalnız sona
 * eklenir. Kol'un gördüğünden beri başkası üstlendiyse ya da kapattıysa ezilmez, `cakisan` ile söylenir.
 *
 * Saf iş: ağ ve tarayıcı yok (okuma ve yazma `yapilacaklarDeposu.ts`, ekranın durumu
 * `yapilacaklarDurumu.ts`).
 */

import { kimdeAdi } from './isler';
import type { SatirCiktisi } from './satirCiktilari';

export type YapilacakDurumu = 'acik' | 'yap' | 'suruyor' | 'kontrol' | 'degis' | 'bitti' | 'sil';

/** Satırın altındaki konuşma; `at` ISO, `when` okunacak yazı */
export interface KonusmaSatiri { who: string; text: string; when?: string; at?: string }

export interface YapilacakSatiri {
  code: string; cat: string; title: string; desc?: string; kind?: string;
  status?: YapilacakDurumu; phase?: string; comment?: string; order?: number;
  /** `gorseller/` altındaki dosya adları */
  images?: string[]; visual?: boolean; from?: string;
  /** Ajansın çıktıları (`medya/` altında); yalnız ajans yazar, KKM okur (`satirCiktilari.ts`) */
  medya?: SatirCiktisi[];
  sent?: boolean; sentAt?: string; handled?: boolean; handledAt?: string; handledBy?: string;
  takenBy?: string; bucket?: string; changedAt?: string; log?: KonusmaSatiri[];
  /** İsteğe bağlı: iş ajansın üstünde ama Kemal'in yapacağı bir adım var; adımın kısa cümlesi. Yazan Kems, boşaltan Kemal'in Gönder'i. */
  kemalAdimi?: string;
  /** Kemal "Haftaya hatırlat" dedi: bu güne (YYYY-AA-GG) kadar senden beklenenlerde görünmez ve sayılmaz; yazan KKM, boşaltan Gönder */
  hatirlat?: string;
}
export interface GenelNot { id: string; text: string; when?: string; at?: string; done?: boolean }
export interface YapilacaklarDosyasi { surum: number; guncellendi: string; satirlar: YapilacakSatiri[]; notlar: GenelNot[] }

/** KKM'nin satırda değiştirebildiği alanlar */
export type SatirDegisikligi = Partial<Pick<YapilacakSatiri,
  'status' | 'changedAt' | 'phase' | 'comment' | 'sent' | 'sentAt' | 'handled' | 'takenBy' | 'bucket' | 'kemalAdimi' | 'hatirlat'>>;

/** Kol'un bir satırdaki yazılmamış işi. `gorulen`: düğmeye basıldığında satırın hâli; dosyada başkaysa yazılmaz. */
export interface KolIsi {
  sahip?: { takenBy: string; bucket: string; gorulen: { takenBy: string } };
  kapanis?: { handled: true; handledBy: string; handledAt: string; status?: YapilacakDurumu; changedAt?: string; gorulen: { takenBy: string; sentAt: string } }
    | { handled: false; gorulen: { handledAt: string } };
}

/** Henüz yazılmamış değişiklikler; anahtarlar `satirKimligi` */
export interface Bekleyen {
  alanlar: Record<string, SatirDegisikligi>;
  resimler: Record<string, string[]>;
  yeniler: YapilacakSatiri[];
  notlar: GenelNot[];
  /** Yalnız "Kol olarak yaz" açıkken dolar */
  kol: Record<string, KolIsi>;
  konusma: Record<string, KonusmaSatiri[]>;
  /** Kol'un okuduğu genel notların kimlikleri */
  okunan: string[];
}

export const BOLUM_ADLARI: Record<string, string> = {
  A: 'Meta ve sosyal hesaplar', B: 'Sosyal medya içeriği', C: 'Canva ve tasarım düzeni', D: 'DK Lite', E: 'Minigolf',
  F: 'Cards Club', G: 'Dondurmacı Kızlar', H: 'The Imperial Kemskoy', I: 'Düzada Games', J: 'Kitap ve öyküler',
  K: 'Viki ve karakterler', L: 'Harita ve 3B', M: 'Pullar', N: 'Video', O: 'Kems Company ve merch', P: 'KKM',
  Q: 'Altyapı', R: 'Ajanlar ve akış', S: 'duck.ist', T: 'Yasal ve marka', U: 'Kurallar', V: 'Ajanlardan gelen sorular',
  W: 'Onaydan (geçici)'
};
export const DURUM_ADLARI: Record<YapilacakDurumu, string> = {
  acik: 'Açık', yap: 'Yapılacak', suruyor: 'Sürüyor', kontrol: 'Kontrol et', degis: 'Değişsin', bitti: 'Bitti', sil: 'Silinsin'
};
/** Satırdaki düğmeler; "Sil" yalnız işaretler, satır silinmez */
export const DURUM_DUGMELERI: Array<[YapilacakDurumu, string]> = [
  ['yap', 'Yap'], ['suruyor', 'Sürüyor'], ['kontrol', 'Kontrol et'], ['degis', 'Değişsin'], ['bitti', 'Bitti'], ['sil', 'Sil']
];
export const TUR_ADLARI: Record<string, string> = { kayitli: 'kayıtlı', oneri: 'öneri', kontrol: 'kontrol edilecek', kural: 'kural', soru: 'soru' };
/** Faz: [satırda yazan değer, ekrandaki ad]. Ada ay ya da hafta yazılmaz, eskir (23 Aralık) */
export const FAZLAR: Array<[string, string]> = [['1', '1 · Şimdi'], ['2', '2 · Temel'], ['3', '3 · Büyüme'], ['park', 'Park']];
export const fazAdi = (faz: string) => FAZLAR.find(f => f[0] === faz)?.[1] || faz;
/** Satırın sekmesi; ekrandaki sırayla */
export type Gorunum = 'liste' | 'gonder' | 'kapandi';
export const YER_ADLARI: Record<Gorunum, string> = { liste: 'Senden beklenen', gonder: 'Ajansın işleri', kapandi: 'Kapandı' };
/** Ajansın işleri'ndeki satırın yeri; şeritteki sırayla */
export type GonderiKovasi = 'ajansta' | 'sirada' | 'park';
export const KOVA_ADLARI: Record<GonderiKovasi, string> = { ajansta: 'Ajansta', sirada: 'Sırada', park: 'Park' };
/** Ajansın işleri'ndeki grupların açıklaması; başlıkları şeritteki adlar */
const KOVA_ACIKLAMALARI: Record<GonderiKovasi, string> = {
  ajansta: 'Kol ya da Kems üstlendi; bitince sonuç satırın altına yazılır.',
  sirada: 'Henüz üstlenen yok. Kol ya da Kems birazdan üstlenir.',
  park: 'Şimdilik bekliyor; sebebi satırda.'
};
/** Ajansta'nın alt başlıkları; üçü birlikte Ajansta'yı verir */
const USTLENENLER: Array<[string, string, (s: YapilacakSatiri) => boolean]> = [
  ['kol', "Kol'da", s => s.takenBy === 'Kol'], ['kems', "Kems'te", s => s.takenBy === 'Kems'],
  ['baska', 'Ajanlarda', s => s.takenBy !== 'Kol' && s.takenBy !== 'Kems']
];
/** Üstlenenin ekrandaki adı: tabloda ajan dosyasının adı da yazabilir ("video-editoru" → "Video Editörü") */
export const ustlenenAdi = (k: string) => (k === 'Kemal' ? k : kimdeAdi(k));
export const NOT_SINIRI = 4000;

// ------------------------------------------------------------------ dosya

/** Dosyanın metni → tablo. Tanınmayan dosya hata verir; üstüne asla boş tablo yazılmaz. */
export function tabloyuCoz(ham: string): YapilacaklarDosyasi {
  let d: Partial<YapilacaklarDosyasi> | null = null;
  try { d = JSON.parse(ham); } catch { /* aşağıda */ }
  if (!d || typeof d !== 'object' || !Array.isArray(d.satirlar)) throw new Error('tablo dosyası tanınmadı');
  return { ...d, surum: d.surum ?? 1, guncellendi: d.guncellendi || '', satirlar: d.satirlar, notlar: Array.isArray(d.notlar) ? d.notlar : [] };
}
export const tabloMetni = (d: YapilacaklarDosyasi) => `${JSON.stringify(d, null, 2)}\n`;

/** Ekrandan açılan satırların `from` başı; satır bununla tanınır (kodu yazılırken kesinleşir) */
export const YENI_ONEK = 'KKM yeni satır · ';
/** Eski yol haritasında Kemal'in eklediği, bitmemiş iş (`kkm_ayar.isler`; `lib/kkmAyari.ts` okur) */
export const ESKI_ONEK = 'KKM yol haritası · ';

/** Satırın değişmeyen kimliği: KKM'den açılanda `from`, öbürlerinde kod */
export const satirKimligi = (s: YapilacakSatiri) =>
  (s.from?.startsWith(YENI_ONEK) || s.from?.startsWith(ESKI_ONEK) ? s.from : s.code);

/** Bölümün sıradaki kodu: en büyük numaranın bir fazlası (silinen satırın kodu yeniden verilmez) */
export function siradakiKod(satirlar: YapilacakSatiri[], bolum: string): string {
  const enBuyuk = satirlar.reduce((n, s) => {
    const m = /^([A-Za-zÇĞİÖŞÜçğıöşü]+)(\d+)$/.exec(s.code || '');
    return m && m[1] === bolum ? Math.max(n, Number(m[2])) : n;
  }, 0);
  return `${bolum}${String(enBuyuk + 1).padStart(2, '0')}`;
}

const sade = (s?: string) => (s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr');

// ------------------------------------------------------------- değişiklikler

export const bosBekleyen = (): Bekleyen => ({ alanlar: {}, resimler: {}, yeniler: [], notlar: [], kol: {}, konusma: {}, okunan: [] });
export const bekleyenSayisi = (b: Bekleyen) =>
  new Set([...Object.keys(b.alanlar), ...Object.keys(b.resimler), ...b.yeniler.map(satirKimligi), ...Object.keys(b.kol), ...Object.keys(b.konusma)]).size
  + b.notlar.length + b.okunan.length;
export const bekleyenVarMi = (b: Bekleyen) => bekleyenSayisi(b) > 0;

/** Son basılan geçerli: Gönder / Geri al Kol'un bekleyen işini, durum düğmesi kapanışın durumunu düşürür */
export const satirDegistir = (b: Bekleyen, kimlik: string, d: SatirDegisikligi): Bekleyen => {
  const { [kimlik]: is, ...oburleri } = b.kol;
  let kol = b.kol;
  if (is && 'sent' in d) kol = oburleri;
  else if (is?.kapanis?.handled && 'status' in d) {
    const { status: _durum, changedAt: _zaman, ...kapanis } = is.kapanis;
    kol = { ...b.kol, [kimlik]: { ...is, kapanis } };
  }
  return { ...b, kol, alanlar: { ...b.alanlar, [kimlik]: { ...b.alanlar[kimlik], ...d } } };
};
export const resimEkle = (b: Bekleyen, kimlik: string, ad: string): Bekleyen =>
  ({ ...b, resimler: { ...b.resimler, [kimlik]: [...new Set([...(b.resimler[kimlik] || []), ad])] } });

const kapali = (d?: string) => d === 'bitti' || d === 'sil';
/** Satır Kemal'e döner: ajansın grubu da boşalır, yoksa `satirYeri` onu ajansta sayar */
const gonderimiBosalt = { sent: false, handled: false, takenBy: '', bucket: '' };
/** Satırdaki Kemal adımının cümlesi; yoksa boş */
export const kemalAdimi = (s: YapilacakSatiri) => (typeof s.kemalAdimi === 'string' ? s.kemalAdimi.trim() : '');
const adimiBosalt = (s?: YapilacakSatiri): SatirDegisikligi => ({ ...(s?.kemalAdimi ? { kemalAdimi: '' } : {}), ...(s?.hatirlat ? { hatirlat: '' } : {}) });
/** İş ajansın, yalnız bir adımı Kemal'in (cevabı beklenen satır değil) */
export const yalnizAdimMi = (s: YapilacakSatiri) => s.bucket !== 'kemal' && !!kemalAdimi(s);
/**
 * Aynı düğmeye ikinci basış "Açık"a döner. İşlenmiş satıra açık bir durum verilirse satır Liste'ye döner.
 * Cevabı beklenen satıra Bitti ya da Sil denirse beklenen kalmaz: satır Kapandı'ya geçer.
 * İşi ajansın, adımı Kemal'in olan satırda Bitti "adımımı yaptım" demektir: iş kapanmaz, ajansa gönderilir.
 */
export const durumDegisikligi = (s: YapilacakSatiri, d: YapilacakDurumu, simdi: Date): SatirDegisikligi => {
  const status = (s.status || 'acik') === d ? 'acik' : d;
  if (kapali(status) && yalnizAdimMi(s) && kemaldeMi(s)) return { status, changedAt: simdi.toISOString(), ...gonderDegisikligi(simdi, s) };
  return { status, changedAt: simdi.toISOString(), ...(s.handled && !kapali(status) ? { ...gonderimiBosalt, ...adimiBosalt(s) } : kemaldeMi(s) && s.sent && kapali(status) ? { sent: false } : {}) };
};
/** Yeniden göndermek de budur: eski grup, üstlenen ve kapanış boşalır, satır Sırada'ya girer. Kemal'in adımı varsa o da kalkar. */
export const gonderDegisikligi = (simdi: Date, s?: YapilacakSatiri): SatirDegisikligi =>
  ({ sent: true, sentAt: simdi.toISOString(), handled: false, takenBy: '', bucket: '', ...adimiBosalt(s) });
export const geriAlDegisikligi = (): SatirDegisikligi => ({ ...gonderimiBosalt });
/** Kapandı'dan Liste'ye: Bitti ve Silinsin "Açık"a döner, öbür durumlar kalır */
export const listeyeAlDegisikligi = (s: YapilacakSatiri, simdi: Date): SatirDegisikligi =>
  ({ ...gonderimiBosalt, ...adimiBosalt(s), ...(kapali(s.status) ? { status: 'acik', changedAt: simdi.toISOString() } : {}) });
/** "Geri al": `d`nin dokunduğu alanların satırdaki eski değerleri. Boş alan `undefined` olmaz (taslakta kaybolur). */
export const tersi = (s: YapilacakSatiri, d: SatirDegisikligi): SatirDegisikligi =>
  Object.fromEntries(Object.keys(d).map(a => [a, s[a as keyof SatirDegisikligi] ?? (a === 'sent' || a === 'handled' ? false : a === 'status' ? 'acik' : '')])) as SatirDegisikligi;

export const okunurZaman = (d: Date) =>
  d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

// --------------------------------------------------------- Kol olarak yazma

export const KOL = 'Kol';
/** Satır Kol'dan başkasının üstündeyse onun adı */
export const baskasi = (s: YapilacakSatiri) => (s.takenBy && s.takenBy !== KOL ? s.takenBy : '');
const kolIsi = (b: Bekleyen, s: YapilacakSatiri, d: KolIsi): Bekleyen =>
  ({ ...b, kol: { ...b.kol, [satirKimligi(s)]: { ...b.kol[satirKimligi(s)], ...d } } });

/** Satırı bir gruba verir; `kol` üstlenmektir, öbürlerinde üstlenen boşalır. `s` ekrandaki satır. */
export function kimeGecti(b: Bekleyen, s: YapilacakSatiri, bucket: string): Bekleyen {
  // Yazılmamış önceki basışın sonucu ekranda görünür; asıl görülen, ondan önceki hâldir
  const once = b.kol[satirKimligi(s)]?.sahip;
  const gorulen = once && !baskasi(s) ? once.gorulen : { takenBy: s.takenBy || '' };
  return kolIsi(b, s, { sahip: { takenBy: bucket === 'kol' ? KOL : '', bucket, gorulen } });
}
export const kolCevabi = (b: Bekleyen, s: YapilacakSatiri, metin: string, simdi: Date): Bekleyen => {
  const text = metin.trim().slice(0, NOT_SINIRI);
  const kimlik = satirKimligi(s);
  return text ? { ...b, konusma: { ...b.konusma, [kimlik]: [...(b.konusma[kimlik] || []), { who: KOL, text, when: okunurZaman(simdi), at: simdi.toISOString() }] } } : b;
};
export const kolKapat = (b: Bekleyen, s: YapilacakSatiri, status: YapilacakDurumu, sonuc: string, simdi: Date): Bekleyen =>
  kolIsi(kolCevabi(b, s, sonuc, simdi), s, {
    kapanis: { handled: true, handledBy: KOL, handledAt: simdi.toISOString(), status, changedAt: simdi.toISOString(), gorulen: { takenBy: s.takenBy || '', sentAt: s.sentAt || '' } }
  });
export const kolYenidenAc = (b: Bekleyen, s: YapilacakSatiri): Bekleyen =>
  kolIsi(b, s, { kapanis: { handled: false, gorulen: { handledAt: s.handledAt || '' } } });
export const notOkundu = (b: Bekleyen, id: string): Bekleyen => ({ ...b, okunan: [...new Set([...b.okunan, id])] });

/** Kol'un işini satıra uygular; araya giren olduysa o parça uygulanmaz, `soyle` ile bildirilir */
function kolUygula(ilk: YapilacakSatiri, is: KolIsi, soyle: (ne: string) => void): YapilacakSatiri {
  let s = ilk;
  const arayaGiren = (gorulen: string) => (baskasi(s) !== gorulen ? ustlenenAdi(baskasi(s)) : '');
  if (is.sahip) {
    const { gorulen, ...yeni } = is.sahip;
    const kim = arayaGiren(gorulen.takenBy);
    if (!kim) s = { ...s, ...yeni };
    // Zaten istenen gruptaysa (önceki deneme yazmış, o da üstlenmiş) söylenecek bir şey yok
    else if (yeni.takenBy || s.bucket !== yeni.bucket) soyle(`bu arada ${kim} üstlenmiş, ${yeni.takenBy ? 'üstlenmen' : 'grup değişikliğin'} yazılmadı`);
  }
  if (is.kapanis?.handled) {
    const { gorulen, ...yeni } = is.kapanis;
    if (s.handledAt === yeni.handledAt) return s; // önceki deneme zaten yazmış; sonra yeniden açıldıysa öyle kalır
    const kim = arayaGiren(gorulen.takenBy);
    if (kim) soyle(`bu arada ${kim} üstlenmiş, kapatılmadı`);
    else if (s.handled && s.handledBy !== KOL) soyle(`bu arada ${s.handledBy || 'başkası'} kapatmış, onunki kaldı`);
    else if ((s.sentAt || '') !== gorulen.sentAt) soyle('Kemal bu arada yeniden göndermiş, kapatılmadı');
    else s = { ...s, ...yeni };
  } else if (is.kapanis?.handled === false && s.handled) {
    if (s.handledBy !== KOL && (s.handledAt || '') !== is.kapanis.gorulen.handledAt) soyle(`bu arada ${s.handledBy || 'başkası'} yeniden kapatmış, açılmadı`);
    else s = { ...s, handled: false };
  }
  return s;
}

const ayniKonusma = (a: KonusmaSatiri, b: KonusmaSatiri) => a.at === b.at && a.who === b.who && a.text === b.text;
/** Yalnız sona ekler; aynı satır (zaman, kim, metin) ikinci kez girmez */
const konusmayaEkle = (log: KonusmaSatiri[] | undefined, yeniler: KonusmaSatiri[]) =>
  yeniler.reduce((l, y) => (l.some(x => ayniKonusma(x, y)) ? l : [...l, y]), Array.isArray(log) ? log : []);

/** Ekranda en yeni mesaj en üstte (Kemal, 22 Aralık): saatine göre; saati olmayan kayıttaki yerini korur. Kayıt değişmez. */
export const enYeniUstte = (log: KonusmaSatiri[] | undefined) => {
  let son = '';
  return (Array.isArray(log) ? log : []).map((l, i) => ({ ...l, i, sira: l.at ? (son = l.at) : son }))
    .sort((a, b) => b.sira.localeCompare(a.sira) || b.i - a.i);
};

/** Kol'un açtığı satır: yazısı Kemal'in notuna değil açıklamaya girer, Sırada'ya düşer; `from` tanıma önekiyle başlar */
export function kolunSatiri(s: YapilacakSatiri, simdi: Date): YapilacakSatiri {
  const gun = simdi.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' });
  return { ...s, sent: true, sentAt: simdi.toISOString(), desc: s.comment, comment: '', from: `${s.from} · ${KOL} · ${gun}` };
}

export const yeniSatir = (bolum: string, baslik: string, not: string, simdi: Date, ek = Math.random().toString(36).slice(2, 6)): YapilacakSatiri => ({
  code: '', cat: bolum, title: baslik.trim(), desc: '', kind: 'kayitli', status: 'acik', phase: '',
  comment: not.trim().slice(0, NOT_SINIRI), order: 0, images: [], visual: false, from: `${YENI_ONEK}${simdi.getTime().toString(36)}${ek}`
});

/** Eski yol haritasında Kemal'in eklediği, bitmemiş iş (`kkm_ayar.isler`; `lib/kkmAyari.ts` okur) */
export interface EskiIs { id: string; ad: string; paket: string; not?: string }
const PAKET_BOLUMU: Record<string, string> = { H: 'L', W: 'K', M: 'O', K: 'P' };
/** Tabloda olmayan eski işler, yeni satır olarak (aynı iş ya da aynı başlık varsa atlanır) */
export function eskiIslerdenSatirlar(isler: EskiIs[], satirlar: YapilacakSatiri[]): YapilacakSatiri[] {
  const kaynaklar = new Set(satirlar.map(s => s.from));
  const basliklar = new Set(satirlar.map(s => sade(s.title)));
  const sonuc: YapilacakSatiri[] = [];
  for (const i of isler) {
    const from = `${ESKI_ONEK}${i.id}`;
    if (!sade(i.ad) || kaynaklar.has(from) || basliklar.has(sade(i.ad))) continue;
    kaynaklar.add(from); basliklar.add(sade(i.ad));
    sonuc.push({
      code: '', cat: PAKET_BOLUMU[i.paket] || 'P', title: i.ad.trim(), desc: i.not?.trim() || '', kind: 'kayitli', status: 'acik',
      phase: '', comment: '', order: 0, images: [], visual: false, from
    });
  }
  return sonuc;
}

// --------------------------------------------------------------- birleştirme

/**
 * Bekleyen değişiklikleri dosyanın verilen (taze) hâline uygular. Aynı bekleyen iki kez uygulansa da
 * sonuç aynıdır (yazma olup cevabı gelmediyse yeniden denenebilsin). Dokunulmayan satırlar aynı nesne
 * kalır. `eksik`: değiştirilen ama dosyada artık bulunmayan satırlar. `cakisan`: Kol'un, araya giren
 * olduğu için uygulanmayan işleri (okunacak cümle).
 */
export function birlestir(dosya: YapilacaklarDosyasi, b: Bekleyen): { dosya: YapilacaklarDosyasi; eksik: string[]; cakisan: string[] } {
  const satirlar = [...dosya.satirlar];
  for (const y of b.yeniler) {
    if (satirlar.some(s => s.from === y.from)) continue;
    if (y.from?.startsWith(ESKI_ONEK) && satirlar.some(s => sade(s.title) === sade(y.title))) continue;
    satirlar.push({ ...y, code: siradakiKod(satirlar, y.cat), order: satirlar.reduce((n, s) => Math.max(n, s.order ?? 0), -1) + 1 });
  }
  const yer = new Map(satirlar.map((s, i) => [satirKimligi(s), i]));
  const eksik = new Set<string>();
  for (const [kimlik, d] of Object.entries(b.alanlar)) {
    const i = yer.get(kimlik);
    if (i === undefined) { eksik.add(kimlik); continue; }
    const s = satirlar[i];
    const degisen = { ...d };
    // Bu gönderim dosyaya zaten girdiyse Kems'in bu arada üstlenmesi (takenBy, handled) geri alınmaz
    if (d.sent && s.sentAt === d.sentAt) { delete degisen.sent; delete degisen.handled; delete degisen.takenBy; delete degisen.bucket; delete degisen.kemalAdimi; delete degisen.hatirlat; }
    satirlar[i] = { ...s, ...degisen };
  }
  for (const [kimlik, adlar] of Object.entries(b.resimler)) {
    const i = yer.get(kimlik);
    if (i === undefined) { eksik.add(kimlik); continue; }
    satirlar[i] = { ...satirlar[i], images: [...new Set([...(satirlar[i].images || []), ...adlar])] };
  }
  const cakisan: string[] = [];
  for (const [kimlik, is] of Object.entries(b.kol)) {
    const i = yer.get(kimlik);
    if (i === undefined) { eksik.add(kimlik); continue; }
    satirlar[i] = kolUygula(satirlar[i], is, ne => cakisan.push(`${satirlar[i].code}: ${ne}`));
  }
  for (const [kimlik, yeniler] of Object.entries(b.konusma)) {
    const i = yer.get(kimlik);
    if (i === undefined) { eksik.add(kimlik); continue; }
    satirlar[i] = { ...satirlar[i], log: konusmayaEkle(satirlar[i].log, yeniler) };
  }
  const notKimlikleri = new Set(dosya.notlar.map(n => n.id));
  const notlar = [...dosya.notlar, ...b.notlar.filter(n => !notKimlikleri.has(n.id))].map(n => (b.okunan.includes(n.id) && !n.done ? { ...n, done: true } : n));
  return { dosya: { ...dosya, satirlar, notlar }, eksik: [...eksik], cakisan };
}

const ayni = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Yazılanlar bekleyenden düşer; yazma sürerken yapılan yeni değişiklikler kalır */
export function yazilaniCikar(b: Bekleyen, yazilan: Bekleyen): Bekleyen {
  const alanlar: Bekleyen['alanlar'] = {};
  for (const [kimlik, d] of Object.entries(b.alanlar)) {
    const eski = (yazilan.alanlar[kimlik] || {}) as Record<string, unknown>;
    // Gönder ya da "Geri al" yazma sürerken geldiyse yanındaki alanlar da kalır (Kems arada üstlenmiş olabilir)
    const gonderim = 'sent' in d && (d.sent !== eski.sent || (d.sent && d.sentAt !== eski.sentAt));
    const kalan = Object.entries(d).filter(([a, v]) => eski[a] !== v || (gonderim && ['sent', 'handled', 'takenBy', 'bucket', 'kemalAdimi', 'hatirlat'].includes(a)));
    if (kalan.length) alanlar[kimlik] = Object.fromEntries(kalan) as SatirDegisikligi;
  }
  const resimler: Bekleyen['resimler'] = {};
  for (const [kimlik, adlar] of Object.entries(b.resimler)) {
    const kalan = adlar.filter(a => !yazilan.resimler[kimlik]?.includes(a));
    if (kalan.length) resimler[kimlik] = kalan;
  }
  const kol: Bekleyen['kol'] = {};
  for (const [kimlik, is] of Object.entries(b.kol)) {
    const eski = yazilan.kol[kimlik];
    const kalan: KolIsi = {};
    if (is.sahip && !ayni(is.sahip, eski?.sahip)) kalan.sahip = eski?.sahip ? { ...is.sahip, gorulen: { takenBy: eski.sahip.takenBy } } : is.sahip;
    if (is.kapanis && !ayni(is.kapanis, eski?.kapanis)) kalan.kapanis = is.kapanis;
    if (kalan.sahip || kalan.kapanis) kol[kimlik] = kalan;
  }
  const konusma: Bekleyen['konusma'] = {};
  for (const [kimlik, l] of Object.entries(b.konusma)) {
    const kalan = l.filter(x => !yazilan.konusma[kimlik]?.some(y => ayniKonusma(x, y)));
    if (kalan.length) konusma[kimlik] = kalan;
  }
  const satirlar = new Set(yazilan.yeniler.map(y => y.from));
  const notlar = new Set(yazilan.notlar.map(n => n.id));
  return {
    alanlar, resimler, kol, konusma, okunan: b.okunan.filter(id => !yazilan.okunan.includes(id)),
    yeniler: b.yeniler.filter(y => !satirlar.has(y.from)), notlar: b.notlar.filter(n => !notlar.has(n.id))
  };
}

// ------------------------------------------------------------------- görünüm

/** `kova`: Ajansın işleri'nde yalnız o grup; boşsa hepsi */
export interface Suzgec { ara: string; durum: string; faz: string; bolum: string; kova?: GonderiKovasi | '' }

const uyar = (s: YapilacakSatiri, f: Suzgec) => {
  const q = sade(f.ara);
  return (!f.bolum || s.cat === f.bolum) && (!q || sade([s.code, s.title, s.desc, s.comment, kemalAdimi(s)].join(' ')).includes(q));
};
const sirala = (a: YapilacakSatiri, b: YapilacakSatiri) => (a.order ?? 0) - (b.order ?? 0) || a.code.localeCompare(b.code);

// Şerit, sekmeler, bölümler ve grup başlıkları satırın yerini yalnız bu üç işlevden öğrenir; sayılar bu yüzden hep tutar.
/** Satırın tek durumu; boş ya da tanınmayan durum Açık sayılır */
export const satirDurumu = (s: YapilacakSatiri): YapilacakDurumu => (s.status && Object.hasOwn(DURUM_ADLARI, s.status) ? s.status : 'acik');
/**
 * Satırın tek yeri (22 Aralık, Kemal: "Bitti yapılanlar veya cevap verilenler hâlâ listede durmasın"; 23 Aralık: "Benden
 * beklenmiyorsa listemde durmasın"). Kemal'den beklenenler: cevabı beklenen satırlar (`bucket` kemal; `sent` ne olursa olsun) ve
 * Kemal'in açıp henüz göndermediği satırlar. 24 Aralık: `kemalAdimi` yazılı satır da listededir, iş kimin üstünde olursa olsun. Ajansın üstündeki satır, onu ajans açmış olsa da (`sent` yok), listeye girmez.
 * Kemal "Bitti" deyip not yazarak gönderebilir; notu işlenene kadar satır Ajansın işleri'nde durur.
 */
export function satirYeri(s: YapilacakSatiri): Gorunum {
  if (s.handled) return 'kapandi';
  if (!s.sent && kapali(s.status)) return 'kapandi';
  if (s.bucket === 'kemal' || kemalAdimi(s)) return 'liste';
  return s.sent || s.bucket || s.takenBy ? 'gonder' : 'liste';
}
/**
 * Kemal'in cevabı ya da eylemi beklenen satır mı. KKM'nin her yerindeki "senden bekleyen / senden beklenen" yalnız bununla
 * sayılır (tek kaynak): satır Kemal'de ve "Haftaya hatırlat"la bekletilmiyor. Gönderilmemiş satırlar girmez.
 */
export const sendenBekliyorMu = (s: YapilacakSatiri, simdi = new Date()) => kemaldeMi(s) && !bekletiliyorMu(s, simdi);
/** Satır Kemal'de: cevabı ya da adımı beklenir, bekletilmiş olsa da */
export const kemaldeMi = (s: YapilacakSatiri) => satirYeri(s) === 'liste' && (s.bucket === 'kemal' || !!kemalAdimi(s));
const gunYazisi = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** "Haftaya hatırlat" denmiş ve günü gelmemiş; o gün kendiliğinden listeye döner (satır değişmez) */
export const bekletiliyorMu = (s: YapilacakSatiri, simdi = new Date()) => kemaldeMi(s) && typeof s.hatirlat === 'string' && s.hatirlat > gunYazisi(simdi);
export const haftayaHatirlat = (simdi: Date): SatirDegisikligi => ({ hatirlat: gunYazisi(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 7)) });
export const sendenBekleyenler = (satirlar: YapilacakSatiri[]) => satirlar.filter(s => sendenBekliyorMu(s));
/** Tablonun okunuşu: `satirlar` null ise `neden`; `eski` son okuma olmadı, satırlar tarayıcıda kalan hâl (sebebi yazar) */
export interface SatirOkumasi { satirlar: YapilacakSatiri[] | null; neden?: string; ajans?: boolean; eski?: string }
export interface SendenOkumasi { satirlar: YapilacakSatiri[] | null; neden?: string; eski: boolean; okunuyor: boolean }
/** Okunamayan tablo 0 değildir: `satirlar` null (ekranda "—"). Eski hâldeki 0 da "yok" sayılmaz; satır varsa "son bilinen" diye görünür. */
export function sendenOku(o: SatirOkumasi): SendenOkumasi {
  if (!o.satirlar) return { satirlar: null, neden: o.neden, eski: false, okunuyor: !!o.neden?.includes('okunuyor') };
  const l = sendenBekleyenler(o.satirlar);
  return o.eski && !l.length ? { satirlar: null, neden: o.eski, eski: false, okunuyor: false } : { satirlar: l, neden: o.eski, eski: !!o.eski, okunuyor: false };
}
/**
 * Ajansın işleri'ndeki satırın tek kovası, öbürlerinde null. Ajansta: satırda üstlenen adı var (kartta "Kol üstlendi").
 * Üstlenen yoksa `bucket` kol, kems, boş ya da tanınmayan olsa da satır Sırada'dır.
 */
export function gonderiKovasi(s: YapilacakSatiri): GonderiKovasi | null {
  if (satirYeri(s) !== 'gonder') return null;
  if (s.bucket === 'park') return 'park';
  return s.takenBy ? 'ajansta' : 'sirada';
}
/** Sırada: henüz üstlenen yok. KKM'nin her yerindeki "Sırada" bu satırlardır (Yapılacaklar, ajanların binası); fazı küçük olan önde */
export const siradakiler = (satirlar: YapilacakSatiri[]) =>
  satirlar.filter(s => gonderiKovasi(s) === 'sirada').sort((a, b) => (Number(a.phase) || 9) - (Number(b.phase) || 9) || sirala(a, b));

/** `toplam`: süzgeç olmadan gruptaki satır sayısı (şeritteki sayı); `alt`: Ajansta'da kimde olduğu */
export interface Kume { anahtar: string; baslik: string; aciklama?: string; satirlar: YapilacakSatiri[]; toplam?: number; alt?: Kume[] }

/** Kemal'den beklenenlerin grupları: önce cevabı beklenenler */
const LISTE_GRUPLARI: Array<[string, string, string, (s: YapilacakSatiri) => boolean]> = [
  ['bekliyor', 'Cevabını bekleyenler', "Cevabını satırın notuna yaz, Gönder'e bas; satır listenden çıkar.", s => kemaldeMi(s) && !yalnizAdimMi(s)],
  ['adim', 'Senin adımın olanlar', "İş ajansın, bir adımı senin. Adımı yapınca Gönder'e bas; iş ajansa döner.", s => kemaldeMi(s) && yalnizAdimMi(s)],
  ['taslak', 'Göndermediklerin', "Senin açtığın ya da geri aldığın satırlar. Gönder'e basana kadar ajans başlamaz.", s => !kemaldeMi(s)]
];

const kapanisZamani = (s: YapilacakSatiri) => (s.handled ? s.handledAt : s.changedAt) || '';
/** Seçili sekmede görünecek satırlar, başlıklarıyla. Faz süzgeci yalnız Liste'de ("-" fazsızlar), durum süzgeci Ajansın işleri dışında. */
export function kumeler(tum: YapilacakSatiri[], g: Gorunum, f: Suzgec): Kume[] {
  const yerdeki = tum.filter(s => satirYeri(s) === g);
  const a = yerdeki.filter(s => uyar(s, f) && (g === 'gonder' || !f.durum || satirDurumu(s) === f.durum)).sort(sirala);
  if (g === 'kapandi') {
    a.sort((x, y) => kapanisZamani(y).localeCompare(kapanisZamani(x)));
    return a.length ? [{ anahtar: g, baslik: YER_ADLARI[g], satirlar: a, toplam: yerdeki.length }] : [];
  }
  if (g === 'gonder') {
    return (Object.keys(KOVA_ADLARI) as GonderiKovasi[]).filter(k => !f.kova || f.kova === k).map((k): Kume => {
      const hepsi = yerdeki.filter(s => gonderiKovasi(s) === k), satirlar = a.filter(s => gonderiKovasi(s) === k);
      const alt = USTLENENLER.map(([anahtar, baslik, onda]) => ({ anahtar, baslik, satirlar: satirlar.filter(onda), toplam: hepsi.filter(onda).length }));
      return { anahtar: k, baslik: KOVA_ADLARI[k], aciklama: KOVA_ACIKLAMALARI[k], satirlar, toplam: hepsi.length, ...(k === 'ajansta' ? { alt: alt.filter(x => x.satirlar.length) } : {}) };
    }).filter(k => k.satirlar.length);
  }
  const l = a.filter(s => !f.faz || (f.faz === '-' ? !s.phase : s.phase === f.faz));
  return LISTE_GRUPLARI.map(([anahtar, baslik, aciklama, onda]) => ({ anahtar, baslik, aciklama, satirlar: l.filter(onda), toplam: yerdeki.filter(onda).length })).filter(k => k.satirlar.length);
}

/** `taslak`: gönderilmemiş satırlar; `bekletilen`: haftaya hatırlatılacaklar. İkisi de `yer.liste`den çıkınca kalan, "senden beklenen" sayısıdır */
export interface Sayaclar { toplam: number; taslak: number; bekletilen: number; yer: Record<Gorunum, number>; kova: Record<GonderiKovasi, number> }
/** Şeridin ve sekmelerin sayıları: liste + üç kova + kapandı = toplam (testte). Genel notlar satır değildir, sayılmaz. */
export function sayaclar(tum: YapilacakSatiri[]): Sayaclar {
  const s: Sayaclar = { toplam: tum.length, taslak: 0, bekletilen: 0, yer: { liste: 0, gonder: 0, kapandi: 0 }, kova: { ajansta: 0, sirada: 0, park: 0 } };
  for (const x of tum) {
    s.yer[satirYeri(x)]++;
    if (satirYeri(x) === 'liste' && !kemaldeMi(x)) s.taslak++;
    if (bekletiliyorMu(x)) s.bekletilen++;
    const k = gonderiKovasi(x);
    if (k) s.kova[k]++;
  }
  return s;
}

/** Satırın yerini belirleyen alanlar */
const YER_ALANLARI = ['status', 'sent', 'handled', 'handledAt', 'bucket', 'takenBy', 'kemalAdimi'] as const;
export type Yerler = Map<string, Pick<YapilacakSatiri, typeof YER_ALANLARI[number]>>;
export const yerleriAl = (satirlar: YapilacakSatiri[]): Yerler =>
  new Map(satirlar.map(s => [satirKimligi(s), { status: s.status, sent: s.sent, handled: s.handled, handledAt: s.handledAt, bucket: s.bucket, takenBy: s.takenBy, kemalAdimi: s.kemalAdimi }]));
/** Kemal not yazarken arkadan gelen güncelleme satırları yerinden oynatmasın: satırlar tutulan yerleriyle; değişmeyen satır aynı nesne */
export const yerleriTut = (satirlar: YapilacakSatiri[], tutulan: Yerler): YapilacakSatiri[] =>
  (!tutulan.size ? satirlar : satirlar.map(s => {
    const y = tutulan.get(satirKimligi(s));
    return !y || YER_ALANLARI.every(a => y[a] === s[a]) ? s : { ...s, ...y };
  }));

/** Genel notlar yeniden eskiye: okunmayanlar not kutusunda, okunanlar Son hareketler'de görünür */
export function notlariAyir(notlar: GenelNot[]): { okunmayan: GenelNot[]; okunan: GenelNot[] } {
  const l = [...notlar].sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  return { okunmayan: l.filter(n => !n.done), okunan: l.filter(n => n.done) };
}

/** Kol ve Kems'in son yazdıkları, yeniden eskiye (`at`'e göre) */
export function sonHareketler(tum: YapilacakSatiri[], kac = 8) {
  return tum.flatMap(s => (Array.isArray(s.log) ? s.log : []).filter(l => l.who !== 'Kemal').map(l => ({ ...l, code: s.code, title: s.title })))
    .sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, kac);
}
