/**
 * Onay bekleyenler'in konu sekmeleri (8 Aralık, Kemal'in soru turu: "Onay bekleyenler
 * kalabalık"). Satırın konusu var olan alanlardan çıkar; kayda hiçbir şey yazılmaz.
 *
 * - Ajanların işleri: ajan dosyasının adından (oyun-* → Oyun, merch-* → Merch,
 *   sosyal-* ve video-* → Sosyal, viki / lore / kanon → Viki). Başlığında "kitap"
 *   geçen iş, ajanı kim olursa olsun Kitap.
 * - Ajansın kararları: dosyadaki her kararın türünden. Bir dosyada birden çok konu
 *   olabilir; satır o konuların hepsinin sekmesinde görünür ("Hepsi"de bir kez).
 * - Öneri tepsisi (boş künye alanına cevap) Viki; KKM'nin tek seferlik işleri Diğer.
 */

export type OnayKonusu = 'oyun' | 'merch' | 'sosyal' | 'viki' | 'kitap' | 'diger';

/** Sekme sırası ("Hepsi"den sonra) */
export const KONU_SIRASI: OnayKonusu[] = ['oyun', 'merch', 'sosyal', 'viki', 'kitap', 'diger'];

export const KONU_ADI: Record<OnayKonusu, string> = {
  oyun: 'Oyun', merch: 'Merch', sosyal: 'Sosyal', viki: 'Viki', kitap: 'Kitap', diger: 'Diğer'
};

const kucuk = (s: string) => (s || '').trim().replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

/** Başlık kitapla mı ilgili ("kitap", "kitabın", "Kitap 2. bölüm"…) */
export const kitapBasligiMi = (baslik: string) => /kitap|kitab/.test(kucuk(baslik));

/** Ajan dosyasının adından konu; tanınmayan ajan Diğer */
export function ajanKonusu(ajan: string): OnayKonusu {
  const a = kucuk(ajan);
  if (a.startsWith('oyun-')) return 'oyun';
  if (a.startsWith('merch-')) return 'merch';
  if (a.startsWith('sosyal-') || a.startsWith('video-')) return 'sosyal';
  if (a === 'viki-editoru' || a.startsWith('lore') || a.startsWith('kanon')) return 'viki';
  return 'diger';
}

/** Ajanın işinin (`kkm/oneriler.json` satırı) konusu */
export function ajanOnerisiKonusu(o: { ajan: string; baslik: string }): OnayKonusu {
  return kitapBasligiMi(o.baslik) ? 'kitap' : ajanKonusu(o.ajan);
}

const KARAR_KONUSU: Record<string, OnayKonusu> = {
  kitapBolumu: 'kitap', kitapBolumuSil: 'kitap', kitapBirlestir: 'kitap', bolumTasi: 'kitap',
  oyunKarti: 'oyun', gddBolumu: 'oyun', yeniOyun: 'oyun',
  ilhamEkle: 'merch', markaKarti: 'merch',
  // vikinin türleri (öneri tepsisini temizleyen `sil` dahil: tepsi künye cevaplarıdır)
  sil: 'viki', alanaYaz: 'viki', bagKur: 'viki', bagSil: 'viki', takmaAdEkle: 'viki', takmaAdSil: 'viki',
  metneEkle: 'viki', metniDegistir: 'viki', metindenSil: 'viki', gorselEkle: 'viki', alaniDegistir: 'viki',
  eskiAlan: 'viki', yeniMadde: 'viki', donem: 'viki', bolumYaz: 'viki', bolumSil: 'viki', gercekYer: 'viki',
  alaniBosalt: 'viki', baslikDegistir: 'viki'
};

/** Tek karar türünün konusu; bilinmeyen tür Diğer */
export const kararTuruKonusu = (tur: string): OnayKonusu => KARAR_KONUSU[tur] ?? 'diger';

/** Karar dosyasındaki türlerin konuları; sekme sırasıyla, tekrarsız. Boş dosya Diğer. */
export function kararKonulari(turler: string[]): OnayKonusu[] {
  const var_ = new Set(turler.map(kararTuruKonusu));
  const l = KONU_SIRASI.filter(k => var_.has(k));
  return l.length ? l : ['diger'];
}

/** Sayılar: her konuda kaç satır (bir satır birden çok konuda sayılabilir) */
export function konuSayilari(satirlar: Array<{ konular: OnayKonusu[] }>): Record<OnayKonusu, number> {
  const s = Object.fromEntries(KONU_SIRASI.map(k => [k, 0])) as Record<OnayKonusu, number>;
  for (const r of satirlar) for (const k of new Set(r.konular)) s[k]++;
  return s;
}

// ---------------------------------------------------------------- seçili sekme (tarayıcıda)

const SEKME_ANAHTARI = 'kkm.onayBekleyenler.sekme';

/** Tarayıcıda hatırlanan sekme; yoksa, okunamazsa ya da `gecerli` değilse null */
export function sekmeOku<T extends string>(gecerli: readonly T[]): T | null {
  try {
    const v = globalThis.localStorage?.getItem(SEKME_ANAHTARI);
    return v && (gecerli as readonly string[]).includes(v) ? (v as T) : null;
  } catch { return null; }
}

/** Seçilen sekmeyi tarayıcıya yazar (yalnız bu tarayıcı; kayda değil). Yazılamazsa sessizce geçer. */
export function sekmeYaz(sekme: string): void {
  try { globalThis.localStorage?.setItem(SEKME_ANAHTARI, sekme); } catch { /* gizli pencere ya da kapalı depo */ }
}
