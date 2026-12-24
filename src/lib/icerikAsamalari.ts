/**
 * İçerik aşamaları (saf; dosyaya yazmaz). 2 Aralık (KKM gezisi not 21, 1. adım):
 * "Beklemede" basamağı eklendi. Bekletilen fikir kapanmaz, kaybolmaz; Kemal
 * "Sıraya al" deyince yeniden fikir olur. Aşamayı yalnız Kemal değiştirir,
 * ajan yalnız 'fikir' aşamasında yeni satır ekler.
 *
 * Akış (ileri / geri oklar) Fikir · Taslak · Hazır · Paylaşıldı'dır;
 * Beklemede akışın dışında durur, ona yalnız "Beklemeye al" ile inilir.
 */

export type Asama = 'fikir' | 'beklemede' | 'taslak' | 'hazir' | 'paylasildi';

/** Ekranda görünen sıra */
export const ASAMALAR: Array<{ id: Asama; ad: string }> = [
  { id: 'fikir', ad: 'Fikir' }, { id: 'beklemede', ad: 'Beklemede' }, { id: 'taslak', ad: 'Taslak' },
  { id: 'hazir', ad: 'Hazır' }, { id: 'paylasildi', ad: 'Paylaşıldı' },
];

/** İleri / geri okların izlediği akış (Beklemede yok) */
export const AKIS: Asama[] = ['fikir', 'taslak', 'hazir', 'paylasildi'];

export const asamaAdi = (a: Asama): string => ASAMALAR.find(x => x.id === a)?.ad || a;

/** Açılışta görünen aşama: hazır gönderi varsa Hazır, yoksa Fikir (24 Aralık) */
export const varsayilanAsama = (satirlar: Array<{ asama: Asama }>): Asama => (satirlar.some(s => s.asama === 'hazir') ? 'hazir' : 'fikir');

/** Akışta önceki ve sonraki aşama; Beklemede'nin ikisi de yok */
export function akisKomsulari(a: Asama): { onceki?: Asama; sonraki?: Asama } {
  const i = AKIS.indexOf(a);
  if (i < 0) return {};
  return { onceki: AKIS[i - 1], sonraki: AKIS[i + 1] };
}

/** Yalnız fikir beklemeye alınır; beklemedeki sıraya (fikir) döner */
export const beklemeyeAlinabilir = (a: Asama): boolean => a === 'fikir';

interface AsamaliSatir { id: string; tur: string; asama: Asama; tarih: string }

/**
 * Video sekmesinin iki listesi: video ve short fikirlerinden "Sırada"
 * (fikir aşamasında) ve "Beklemede". Eskiden yeniye sıralı.
 */
export function videoListeleri<T extends AsamaliSatir>(satirlar: T[]): { sirada: T[]; beklemede: T[] } {
  const video = satirlar.filter(s => s.tur === 'video' || s.tur === 'short')
    .slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
  return { sirada: video.filter(s => s.asama === 'fikir'), beklemede: video.filter(s => s.asama === 'beklemede') };
}

/** Tek satırın aşamasını değiştirir; satır yoksa ya da aşama aynıysa liste aynen döner */
export function asamaYaz<T extends { id: string; asama: Asama; guncellendi?: string }>(satirlar: T[], id: string, asama: Asama, zaman: string): T[] {
  if (!satirlar.some(s => s.id === id && s.asama !== asama)) return satirlar;
  return satirlar.map(s => (s.id === id ? { ...s, asama, guncellendi: zaman } : s));
}
