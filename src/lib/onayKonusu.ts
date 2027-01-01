/**
 * Onay bekleyenler'de satırın konusu (8 Aralık; 1 Ocak 2027'den beri sekme değil, satırın altında yazar). Satırın konusu var olan alanlardan çıkar; kayda hiçbir şey yazılmaz.
 *
 * - Ajanların işleri: ajan dosyasının adından (oyun-* → Oyun, merch-* → Merch,
 *   sosyal-* ve video-* → Sosyal, viki / lore / kanon → Viki). Başlığında "kitap"
 *   geçen iş, ajanı kim olursa olsun Kitap.
 * - Ajansın kararları: dosyadaki her kararın türünden. Bir dosyada birden çok konu
 *   olabilir; satırda ilki yazar.
 * - Öneri tepsisi (boş künye alanına cevap) Viki; KKM'nin tek seferlik işleri Diğer.
 */

export type OnayKonusu = 'oyun' | 'merch' | 'sosyal' | 'viki' | 'kitap' | 'diger';

/** Birden çok konu varsa öncelik sırası */
const KONU_SIRASI: OnayKonusu[] = ['oyun', 'merch', 'sosyal', 'viki', 'kitap', 'diger'];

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
