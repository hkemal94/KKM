/**
 * Yapılacaklar tablosu (22 Aralık, Kemal: "Bu tabloyu KKM'ye entegre edebilecek miyiz? Edebilirsek yap.").
 *
 * Tablo ajansın gizli deposunda, `yapilacaklar` dalında `yapilacaklar.json` olarak durur; KKM ve Kems
 * aynı dosyaya yazar. İki taraf birbirinin değişikliğini silmesin diye KKM hiçbir zaman ekrandaki
 * tablonun tamamını yazmaz: Kemal'in dokunduğu satırların dokunduğu alanları (`Bekleyen`) dosyanın o
 * anki hâlinin üstüne uygular (`birlestir`). Konuşmaya (`log`), `handledAt`, `bucket` gibi Kems'in
 * alanlarına ve tanımadığı alanlara dokunmaz.
 *
 * Saf iş: ağ ve tarayıcı yok (okuma ve yazma `yapilacaklarDeposu.ts`, ekranın durumu
 * `yapilacaklarDurumu.ts`).
 */

export type YapilacakDurumu = 'acik' | 'yap' | 'suruyor' | 'kontrol' | 'degis' | 'bitti' | 'sil';

/** Satırın altındaki konuşma; `at` ISO, `when` okunacak yazı */
export interface KonusmaSatiri { who: string; text: string; when?: string; at?: string }

export interface YapilacakSatiri {
  code: string; cat: string; title: string; desc?: string; kind?: string;
  status?: YapilacakDurumu; phase?: string; comment?: string; order?: number;
  /** `gorseller/` altındaki dosya adları */
  images?: string[]; visual?: boolean; from?: string;
  sent?: boolean; sentAt?: string; handled?: boolean; handledAt?: string; handledBy?: string;
  takenBy?: string; bucket?: string; changedAt?: string; log?: KonusmaSatiri[];
}
export interface GenelNot { id: string; text: string; when?: string; at?: string; done?: boolean }
export interface YapilacaklarDosyasi { surum: number; guncellendi: string; satirlar: YapilacakSatiri[]; notlar: GenelNot[] }

/** KKM'nin satırda değiştirebildiği alanlar */
export type SatirDegisikligi = Partial<Pick<YapilacakSatiri,
  'status' | 'changedAt' | 'phase' | 'comment' | 'sent' | 'sentAt' | 'handled' | 'takenBy'>>;

/** Kemal'in henüz yazılmamış değişiklikleri; anahtarlar `satirKimligi` */
export interface Bekleyen {
  alanlar: Record<string, SatirDegisikligi>;
  resimler: Record<string, string[]>;
  yeniler: YapilacakSatiri[];
  notlar: GenelNot[];
}

export const BOLUM_ADLARI: Record<string, string> = {
  A: 'Meta ve sosyal hesaplar', B: 'Sosyal medya içeriği', C: 'Canva ve tasarım düzeni', D: 'DK Lite', E: 'Minigolf',
  F: 'Cards Club', G: 'Dondurmacı Kızlar', H: 'The Imperial Kemskoy', I: 'Düzada Games', J: 'Kitap ve öyküler',
  K: 'Viki ve karakterler', L: 'Harita ve 3B', M: 'Pullar', N: 'Video', O: 'Kems Company ve merch', P: 'KKM',
  Q: 'Altyapı', R: 'Ajanlar ve akış', S: 'duck.ist', T: 'Yasal ve marka', U: 'Kurallar', V: 'Ajanlardan gelen sorular'
};
export const DURUM_ADLARI: Record<YapilacakDurumu, string> = {
  acik: 'Açık', yap: 'Yapılacak', suruyor: 'Sürüyor', kontrol: 'Kontrol et', degis: 'Değişsin', bitti: 'Bitti', sil: 'Silinsin'
};
/** Satırdaki düğmeler; "Sil" yalnız işaretler, satır silinmez */
export const DURUM_DUGMELERI: Array<[YapilacakDurumu, string]> = [
  ['yap', 'Yap'], ['suruyor', 'Sürüyor'], ['kontrol', 'Kontrol et'], ['degis', 'Değişsin'], ['bitti', 'Bitti'], ['sil', 'Sil']
];
export const TUR_ADLARI: Record<string, string> = { kayitli: 'kayıtlı', oneri: 'öneri', kontrol: 'kontrol edilecek', kural: 'kural', soru: 'soru' };
/** Faz: [değer, süzgeçteki uzun ad, satırdaki kısa ad] */
export const FAZLAR: Array<[string, string, string]> = [
  ['1', '1 · Şimdi (bu hafta)', '1 · Şimdi'], ['2', '2 · Temel (Ocak)', '2 · Temel'], ['3', '3 · Büyüme (Şubat+)', '3 · Büyüme'], ['park', 'Park', 'Park']
];
export const fazAdi = (faz: string) => FAZLAR.find(f => f[0] === faz)?.[2] || faz;
/** Gönderdiklerim'in grupları: [bucket, başlık, açıklama] */
export const GRUPLAR: Array<[string, string, string]> = [
  ['kemal', 'Senden bir adım bekliyor', 'Giriş, şifre, doğrulama ya da karar senin. Hazırlığı biz yapıyoruz.'],
  ['kol', "Kol'da", 'Kol yürütüyor; bitince sonucu satırın altına yazar.'],
  ['kems', "Kems'te", 'Kems yürütüyor; bitince sonucu satırın altına yazar.'],
  ['park', 'Park', 'Şimdilik bekliyor; sebebi satırda.'],
  ['', 'Henüz sıralanmadı', 'Yeni gönderdiklerin. Kol ya da Kems birazdan üstlenir.']
];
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
/** Eski yol haritasından alınan satırların `from` başı; sonra işin kimliği */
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

export const bosBekleyen = (): Bekleyen => ({ alanlar: {}, resimler: {}, yeniler: [], notlar: [] });
export const bekleyenSayisi = (b: Bekleyen) =>
  new Set([...Object.keys(b.alanlar), ...Object.keys(b.resimler), ...b.yeniler.map(satirKimligi)]).size + b.notlar.length;
export const bekleyenVarMi = (b: Bekleyen) => bekleyenSayisi(b) > 0;

export const satirDegistir = (b: Bekleyen, kimlik: string, d: SatirDegisikligi): Bekleyen =>
  ({ ...b, alanlar: { ...b.alanlar, [kimlik]: { ...b.alanlar[kimlik], ...d } } });
export const resimEkle = (b: Bekleyen, kimlik: string, ad: string): Bekleyen =>
  ({ ...b, resimler: { ...b.resimler, [kimlik]: [...new Set([...(b.resimler[kimlik] || []), ad])] } });

/** Aynı düğmeye ikinci basış "Açık"a döner */
export const durumDegisikligi = (s: YapilacakSatiri, d: YapilacakDurumu, simdi: Date): SatirDegisikligi =>
  ({ status: (s.status || 'acik') === d ? 'acik' : d, changedAt: simdi.toISOString() });
export const gonderDegisikligi = (simdi: Date): SatirDegisikligi =>
  ({ sent: true, sentAt: simdi.toISOString(), handled: false, takenBy: '' });
export const geriAlDegisikligi = (): SatirDegisikligi => ({ sent: false, handled: false, takenBy: '' });

export const okunurZaman = (d: Date) =>
  d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

export const yeniSatir = (bolum: string, baslik: string, not: string, simdi: Date, ek = Math.random().toString(36).slice(2, 6)): YapilacakSatiri => ({
  code: '', cat: bolum, title: baslik.trim(), desc: '', kind: 'kayitli', status: 'acik', phase: '',
  comment: not.trim().slice(0, NOT_SINIRI), order: 0, images: [], visual: false, from: `${YENI_ONEK}${simdi.getTime().toString(36)}${ek}`
});

/** Eski yol haritasında Kemal'in eklediği, bitmemiş iş (`kkm_ayar.isler`) */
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
 * kalır. `eksik`: Kemal'in değiştirdiği ama dosyada artık bulunmayan satırlar.
 */
export function birlestir(dosya: YapilacaklarDosyasi, b: Bekleyen): { dosya: YapilacaklarDosyasi; eksik: string[] } {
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
    if (d.sent && s.sentAt === d.sentAt) { delete degisen.sent; delete degisen.handled; delete degisen.takenBy; }
    satirlar[i] = { ...s, ...degisen };
  }
  for (const [kimlik, adlar] of Object.entries(b.resimler)) {
    const i = yer.get(kimlik);
    if (i === undefined) { eksik.add(kimlik); continue; }
    satirlar[i] = { ...satirlar[i], images: [...new Set([...(satirlar[i].images || []), ...adlar])] };
  }
  const notKimlikleri = new Set(dosya.notlar.map(n => n.id));
  const notlar = [...dosya.notlar, ...b.notlar.filter(n => !notKimlikleri.has(n.id))];
  return { dosya: { ...dosya, satirlar, notlar }, eksik: [...eksik] };
}

/** Yazılanlar bekleyenden düşer; yazma sürerken yapılan yeni değişiklikler kalır */
export function yazilaniCikar(b: Bekleyen, yazilan: Bekleyen): Bekleyen {
  const alanlar: Bekleyen['alanlar'] = {};
  for (const [kimlik, d] of Object.entries(b.alanlar)) {
    const eski = (yazilan.alanlar[kimlik] || {}) as Record<string, unknown>;
    // "Geri al" yazma sürerken geldiyse yanındaki alanlar da kalır (Kems arada üstlenmiş olabilir)
    const geriAl = d.sent === false && eski.sent !== false;
    const kalan = Object.entries(d).filter(([a, v]) => eski[a] !== v || (geriAl && (a === 'handled' || a === 'takenBy')));
    if (kalan.length) alanlar[kimlik] = Object.fromEntries(kalan) as SatirDegisikligi;
  }
  const resimler: Bekleyen['resimler'] = {};
  for (const [kimlik, adlar] of Object.entries(b.resimler)) {
    const kalan = adlar.filter(a => !yazilan.resimler[kimlik]?.includes(a));
    if (kalan.length) resimler[kimlik] = kalan;
  }
  const satirlar = new Set(yazilan.yeniler.map(y => y.from));
  const notlar = new Set(yazilan.notlar.map(n => n.id));
  return { alanlar, resimler, yeniler: b.yeniler.filter(y => !satirlar.has(y.from)), notlar: b.notlar.filter(n => !notlar.has(n.id)) };
}

// ------------------------------------------------------------------- görünüm

export type Gorunum = 'liste' | 'gonder' | 'kapandi';
export interface Suzgec { ara: string; durum: string; faz: string; bolum: string }

const uyar = (s: YapilacakSatiri, f: Suzgec) => {
  const q = sade(f.ara);
  return (!f.bolum || s.cat === f.bolum) && (!q || sade([s.code, s.title, s.desc, s.comment].join(' ')).includes(q));
};
const sirala = (a: YapilacakSatiri, b: YapilacakSatiri) => (a.order ?? 0) - (b.order ?? 0) || a.code.localeCompare(b.code);

export interface Kume { anahtar: string; baslik: string; aciklama?: string; satirlar: YapilacakSatiri[] }

/** Seçili sekmede görünecek satırlar, başlıklarıyla. Faz süzgecinde "-" fazsızlar. */
export function kumeler(tum: YapilacakSatiri[], g: Gorunum, f: Suzgec): Kume[] {
  const a = tum.filter(s => uyar(s, f));
  if (g === 'kapandi') {
    const l = a.filter(s => s.sent && s.handled).sort((x, y) => (y.handledAt || '').localeCompare(x.handledAt || ''));
    return l.length ? [{ anahtar: 'kapandi', baslik: 'Kapandı', satirlar: l }] : [];
  }
  if (g === 'gonder') {
    const l = a.filter(s => s.sent && !s.handled).sort(sirala);
    const bilinen = new Set(GRUPLAR.map(x => x[0]));
    return GRUPLAR.map(([k, baslik, aciklama]) => ({
      anahtar: k || 'sirasiz', baslik, aciklama, satirlar: l.filter(s => (bilinen.has(s.bucket || '') ? s.bucket || '' : '') === k)
    })).filter(k => k.satirlar.length);
  }
  const l = a.filter(s => !s.sent && (!f.durum || (s.status || 'acik') === f.durum) && (!f.faz || (f.faz === '-' ? !s.phase : s.phase === f.faz))).sort(sirala);
  return [...new Set(l.map(s => s.cat))].sort().map(c => ({ anahtar: c, baslik: `${c} · ${BOLUM_ADLARI[c] || c}`, satirlar: l.filter(s => s.cat === c) }));
}

export function sayilar(tum: YapilacakSatiri[]) {
  const d = (x: YapilacakDurumu) => tum.filter(s => (s.status || 'acik') === x).length;
  return {
    satir: tum.length, acik: d('acik'), yap: d('yap'), suruyor: d('suruyor'), bitti: d('bitti'), sil: d('sil'),
    gonderildi: tum.filter(s => s.sent).length, bekleyen: tum.filter(s => s.sent && !s.handled).length, kapandi: tum.filter(s => s.sent && s.handled).length
  };
}

/** Kol ve Kems'in son yazdıkları, yeniden eskiye (`at`'e göre) */
export function sonHareketler(tum: YapilacakSatiri[], kac = 8) {
  return tum.flatMap(s => (Array.isArray(s.log) ? s.log : []).filter(l => l.who !== 'Kemal').map(l => ({ ...l, code: s.code, title: s.title })))
    .sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, kac);
}
