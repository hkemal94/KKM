import { GithubHatasi } from './oyunAyarlari';
import type { Okunan, Yazilan } from './yapilacaklarDeposu';
import {
  bekleyenSayisi, bekleyenVarMi, birlestir, bosBekleyen, kimeGecti, kolCevabi, kolKapat, kolYenidenAc, notOkundu, okunurZaman, resimEkle,
  satirDegistir, satirKimligi, yazilaniCikar, type Bekleyen, type SatirDegisikligi, type YapilacakDurumu, type YapilacakSatiri, type YapilacaklarDosyasi
} from './yapilacaklar';

/**
 * Yapılacaklar tablosunun ekrandaki durumu (22 Aralık). Ekrandan bağımsız yaşar: Kemal başka sayfaya
 * geçse de bekleyen yazma sürer.
 *
 * - Kemal'in değişikliği hemen ekrana işlenir ve bu tarayıcıda taslak olarak saklanır; tıklamalar
 *   `BIRIKTIRME_MS` biriktirilip tek yazmayla gider, "Gönder" hemen gider.
 * - Yazma düşerse taslak durur; "Yeniden dene", bağlantının geri gelmesi ya da sıradaki okuma yeniden dener.
 * - Son okunan tablo da bu tarayıcıda durur: sayfa hemen açılır, güncel hâli arkadan gelir.
 * - Firestore'a hiçbir şey yazılmaz.
 *
 * Ağ, saklama ve saat dışarıdan verilir (`yapilacaklarDurumu.test.ts`).
 */
export const BIRIKTIRME_MS = 4_000;
/** Açık ve görünür sayfada okuma aralığı */
export const OKUMA_ARALIGI_MS = 30_000;
/** GitHub'ın okuma sınırı dolduysa bu kadar beklenir */
const SINIR_BEKLEMESI_MS = 5 * 60_000;
const YAZMA_SINIRI_MS = 60_000;

const TASLAK_YERI = 'kkm-yapilacaklar-taslak';
const SON_YERI = 'kkm-yapilacaklar-son';

export interface GorselIsi { kimlik: string; ad: string; onizleme: string; hata?: string }
export interface TabloDurumu {
  /** Dosyanın son hâli + bekleyen değişiklikleri; henüz okunmadıysa null */
  tablo: YapilacaklarDosyasi | null;
  /** Dal ya da dosya yok: tablo henüz taşınmadı */
  yok: boolean;
  okunuyor: boolean;
  /** Son başarılı okuma (ms) */
  okundu: number;
  okumaHatasi: string | null;
  kayit: 'bos' | 'bekliyor' | 'kaydediliyor' | 'kaydedildi' | 'hata';
  kayitHatasi: string | null;
  bekleyen: number;
  /** Yazılmamış değişikliği olan satırların kimlikleri */
  bekleyenSatirlar: string[];
  /** Yazılamayan değişiklik (satır tabloda artık yok ya da Kol'un işinde araya giren oldu) */
  uyari: string | null;
  /** Yüklenen ya da yüklenemeyen görseller */
  gorseller: GorselIsi[];
}

export interface Baglanti {
  anahtar: () => string;
  oku: (anahtar: string, etag?: string) => Promise<Okunan>;
  yaz: (anahtar: string, b: Bekleyen) => Promise<Yazilan>;
  gorselYaz: (anahtar: string, ad: string, veri: string) => Promise<void>;
  sakla: { al: (yer: string) => string | null; koy: (yer: string, deger: string | null) => void };
  simdi?: () => number;
}

const ileti = (e: unknown) => {
  if (e instanceof TypeError) return 'internet bağlantısı yok ya da GitHub\'a ulaşılamadı';
  return e instanceof Error ? e.message : String(e);
};
/** Yeniden denemek işe yaramaz: anahtarın yazma izni yok, anahtar geçersiz */
const kaliciMi = (e: unknown) => e instanceof GithubHatasi && !e.sinir && (e.durum === 401 || e.durum === 403);

const sureli = <T,>(p: Promise<T>, ms: number): Promise<T> => {
  let z: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<T>((_, red) => { z = setTimeout(() => red(new Error('GitHub yanıt vermedi')), ms); })]).finally(() => clearTimeout(z));
};

export function tabloKur(bag: Baglanti) {
  const simdi = bag.simdi || Date.now;
  let sunucu: YapilacaklarDosyasi | null = null;
  let etag: string | undefined;
  let bekleyen: Bekleyen = bosBekleyen();
  /** KKM'nin üstüne yazdığı sürümler: GitHub'ın okuma ucu yazmadan sonra kısa süre eskisini verebilir */
  const eskiSurumler = new Set<string>();
  /** Adı → bu tarayıcıdaki resim (az önce eklenen görsel yeniden inmesin) */
  const yerelResimler = new Map<string, string>();
  const gorselVerisi = new Map<string, string>();
  let zamanlayici: ReturnType<typeof setTimeout> | null = null;
  let yaziliyor: Promise<void> | null = null;
  let yazmaSayaci = 0;
  let okuma: Promise<void> | null = null;
  let sinirSonu = 0;
  let kalici = false;
  let durum: TabloDurumu = {
    tablo: null, yok: false, okunuyor: false, okundu: 0, okumaHatasi: null, kayit: 'bos', kayitHatasi: null, bekleyen: 0, bekleyenSatirlar: [], uyari: null, gorseller: []
  };
  const dinleyiciler = new Set<() => void>();
  const guncelle = (d: Partial<TabloDurumu>) => { durum = { ...durum, ...d }; dinleyiciler.forEach(f => f()); };
  const ciz = (d: Partial<TabloDurumu> = {}) =>
    guncelle({ tablo: sunucu ? birlestir(sunucu, bekleyen).dosya : null, bekleyen: bekleyenSayisi(bekleyen), bekleyenSatirlar: Object.keys(bekleyen.alanlar), ...d });
  const taslagiSakla = () => bag.sakla.koy(TASLAK_YERI, bekleyenVarMi(bekleyen) ? JSON.stringify(bekleyen) : null);
  const sonuSakla = () => { if (sunucu) bag.sakla.koy(SON_YERI, JSON.stringify({ dosya: sunucu, etag })); };

  // Bu tarayıcıda kalan taslak ve son okunan tablo
  try { bekleyen = { ...bosBekleyen(), ...JSON.parse(bag.sakla.al(TASLAK_YERI) || '{}') }; } catch { /* bozuksa boş */ }
  try {
    const s = JSON.parse(bag.sakla.al(SON_YERI) || 'null') as { dosya: YapilacaklarDosyasi; etag?: string } | null;
    if (s && Array.isArray(s.dosya?.satirlar) && Array.isArray(s.dosya.notlar)) { sunucu = s.dosya; etag = s.etag; }
  } catch { /* yok */ }
  ciz(bekleyenVarMi(bekleyen) ? { kayit: 'bekliyor' } : {});

  const planla = (ms: number) => {
    if (zamanlayici) clearTimeout(zamanlayici);
    zamanlayici = setTimeout(() => { zamanlayici = null; void yaz(); }, ms);
  };

  /** Bekleyenleri şimdi yazar; yazma sürüyorsa bitince kalanı da yazar */
  function yaz(): Promise<void> {
    if (zamanlayici) { clearTimeout(zamanlayici); zamanlayici = null; }
    if (yaziliyor) return yaziliyor.then(() => (bekleyenVarMi(bekleyen) && durum.kayit !== 'hata' ? yaz() : undefined));
    const anahtar = bag.anahtar();
    if (!anahtar || !bekleyenVarMi(bekleyen)) return Promise.resolve();
    const gonderilen = bekleyen;
    guncelle({ kayit: 'kaydediliyor', kayitHatasi: null });
    yaziliyor = sureli(bag.yaz(anahtar, gonderilen), YAZMA_SINIRI_MS).then(s => {
      if (s.eskiSha !== s.sha) eskiSurumler.add(s.eskiSha);
      eskiSurumler.delete(s.sha);
      sunucu = s.dosya; etag = undefined;
      bekleyen = yazilaniCikar(bekleyen, gonderilen);
      kalici = false;
      taslagiSakla(); sonuSakla();
      const kalan = bekleyenVarMi(bekleyen);
      ciz({
        kayit: kalan ? 'bekliyor' : 'kaydedildi', yok: false, okundu: simdi(), okumaHatasi: null,
        ...(s.eksik.length || s.cakisan.length ? { uyari: [...s.cakisan, ...(s.eksik.length ? [eksikUyarisi(s.eksik, gonderilen)] : [])].join(' · ') } : {})
      });
      if (kalan && !zamanlayici) planla(BIRIKTIRME_MS);
    }).catch(e => {
      kalici = kaliciMi(e);
      guncelle({ kayit: 'hata', kayitHatasi: ileti(e) });
    }).finally(() => { yazmaSayaci++; yaziliyor = null; });
    return yaziliyor;
  }

  const eksikUyarisi = (eksik: string[], b: Bekleyen) =>
    `Tabloda artık bulunmayan satıra yazılamadı: ${eksik.map(k => {
      const n = b.alanlar[k]?.comment;
      const c = b.konusma[k]?.map(l => l.text).join(' / ');
      return `${k}${n ? ` (notun: "${n}")` : ''}${c ? ` (cevabın: "${c}")` : ''}`;
    }).join(', ')}`;

  function degistir(yeni: Bekleyen, hemen = false) {
    bekleyen = yeni;
    taslagiSakla();
    ciz({ kayit: 'bekliyor', kayitHatasi: null });
    if (hemen) void yaz(); else planla(BIRIKTIRME_MS);
  }

  /** Dosyayı okur; değişmediyse yalnız saat ilerler. `zorla`: Yenile düğmesi. */
  function oku(zorla = false): Promise<void> {
    const anahtar = bag.anahtar();
    if (!anahtar) return Promise.resolve();
    if (okuma) return okuma;
    if (!zorla && simdi() < sinirSonu) return Promise.resolve();
    const basta = yazmaSayaci;
    guncelle({ okunuyor: true });
    okuma = sureli(bag.oku(anahtar, sunucu ? etag : undefined), YAZMA_SINIRI_MS).then(o => {
      // Okuma sürerken yazıldıysa gelen hâl eski olabilir; bir sonraki okuma alır
      if (basta !== yazmaSayaci || yaziliyor) { guncelle({ okunuyor: false }); return; }
      const temel = { okunuyor: false, okumaHatasi: null, okundu: simdi() };
      if (o.tur === 'yok') { sunucu = null; etag = undefined; bag.sakla.koy(SON_YERI, null); ciz({ ...temel, yok: true }); return; }
      if (o.tur === 'dosya' && !eskiSurumler.has(o.sha)) { sunucu = o.dosya; etag = o.etag; sonuSakla(); ciz({ ...temel, yok: false }); return; }
      guncelle(temel);
    }).catch(e => {
      if (e instanceof GithubHatasi && e.sinir) sinirSonu = simdi() + SINIR_BEKLEMESI_MS;
      guncelle({ okunuyor: false, okumaHatasi: ileti(e) });
    }).finally(() => { okuma = null; });
    return okuma;
  }

  const gorselDurumu = (ad: string, d: Partial<GorselIsi> | null) =>
    guncelle({ gorseller: d ? durum.gorseller.map(g => (g.ad === ad ? { ...g, ...d } : g)) : durum.gorseller.filter(g => g.ad !== ad) });

  async function gorselGonder(ad: string): Promise<void> {
    const is = durum.gorseller.find(g => g.ad === ad);
    const veri = gorselVerisi.get(ad);
    if (!is || !veri) return;
    gorselDurumu(ad, { hata: undefined });
    try {
      await sureli(bag.gorselYaz(bag.anahtar(), ad, veri), YAZMA_SINIRI_MS);
      gorselVerisi.delete(ad);
      gorselDurumu(ad, null);
      degistir(resimEkle(bekleyen, is.kimlik, ad), true);
    } catch (e) { gorselDurumu(ad, { hata: ileti(e) }); }
  }

  return {
    durum: () => durum,
    abone: (f: () => void) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; },
    satir: (kimlik: string, d: SatirDegisikligi, hemen = false) => degistir(satirDegistir(bekleyen, kimlik, d), hemen),
    // "Kol olarak yaz" açıkken; hepsi hemen gider. `s` ekrandaki satır.
    kimeGecti: (s: YapilacakSatiri, bucket: string) => degistir(kimeGecti(bekleyen, s, bucket), true),
    cevapYaz: (s: YapilacakSatiri, metin: string) => degistir(kolCevabi(bekleyen, s, metin, new Date(simdi())), true),
    kapat: (s: YapilacakSatiri, d: YapilacakDurumu, sonuc: string) => degistir(kolKapat(bekleyen, s, d, sonuc, new Date(simdi())), true),
    yenidenAc: (s: YapilacakSatiri) => degistir(kolYenidenAc(bekleyen, s), true),
    notOkundu: (id: string) => degistir(notOkundu(bekleyen, id), true),
    /** Yeni satırları ekler (kodları yazılırken kesinleşir); ekrandaki satırları döner */
    satirEkle(yeniler: YapilacakSatiri[]): YapilacakSatiri[] {
      if (!yeniler.length) return [];
      degistir({ ...bekleyen, yeniler: [...bekleyen.yeniler, ...yeniler] }, true);
      const kimlikler = new Set(yeniler.map(y => y.from));
      return (durum.tablo?.satirlar || []).filter(s => kimlikler.has(s.from));
    },
    notEkle(metin: string) {
      const t = new Date(simdi());
      degistir({ ...bekleyen, notlar: [...bekleyen.notlar, {
        id: `kkm-${t.getTime().toString(36)}`, text: metin, when: okunurZaman(t), at: t.toISOString(), done: false
      }] }, true);
    },
    /** `dataUrl`: küçültülmüş resim */
    gorselEkle(s: YapilacakSatiri, dataUrl: string): Promise<void> {
      const uzanti = /^data:image\/(webp|png)/.exec(dataUrl)?.[1] || 'jpg';
      let ad = `${s.code.replace(/[^\p{L}\p{N}]/gu, '') || 'satir'}-${simdi()}`;
      while (gorselVerisi.has(`${ad}.${uzanti}`)) ad += '-2';
      ad += `.${uzanti}`;
      gorselVerisi.set(ad, dataUrl.slice(dataUrl.indexOf(',') + 1));
      yerelResimler.set(ad, dataUrl);
      guncelle({ gorseller: [...durum.gorseller, { kimlik: satirKimligi(s), ad, onizleme: dataUrl }] });
      return gorselGonder(ad);
    },
    gorselYeniden: gorselGonder,
    gorselBirak: (ad: string) => { gorselVerisi.delete(ad); yerelResimler.delete(ad); gorselDurumu(ad, null); },
    yerelResim: (ad: string) => yerelResimler.get(ad),
    uyariyiKapat: () => guncelle({ uyari: null }),
    oku, yaz,
    /** Sıradaki okuma vakti (sayfa görünürken 30 sn'de bir); düşen yazma da yeniden denenir */
    async tik() {
      if (durum.kayit === 'hata' && !kalici && simdi() >= sinirSonu) await yaz();
      await oku();
    }
  };
}
export type Tablo = ReturnType<typeof tabloKur>;
