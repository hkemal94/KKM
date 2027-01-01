/**
 * İçerik aşamaları (saf; dosyaya yazmaz). 2 Aralık (KKM gezisi not 21, 1. adım):
 * "Beklemede" basamağı eklendi. Bekletilen fikir kapanmaz, kaybolmaz; Kemal
 * "Fikirlere al" deyince yeniden fikir olur. Aşamayı yalnız Kemal değiştirir,
 * ajan yalnız 'fikir' aşamasında yeni satır ekler.
 *
 * Akış Fikir · Taslak · Hazır · Paylaşıldı'dır; Beklemede akışın dışında
 * durur, ona yalnız "Beklet" ile inilir.
 */

export type Asama = 'fikir' | 'beklemede' | 'taslak' | 'hazir' | 'paylasildi';

const ASAMALAR: Array<{ id: Asama; ad: string }> = [
  { id: 'fikir', ad: 'Fikir' }, { id: 'beklemede', ad: 'Beklemede' }, { id: 'taslak', ad: 'Taslak' },
  { id: 'hazir', ad: 'Hazır' }, { id: 'paylasildi', ad: 'Paylaşıldı' },
];

/** Üretim masasının sütunları (Beklemede yok) */
export const AKIS: Asama[] = ['fikir', 'taslak', 'hazir', 'paylasildi'];

export const asamaAdi = (a: Asama): string => ASAMALAR.find(x => x.id === a)?.ad || a;

/** Tek satırın aşamasını değiştirir; satır yoksa ya da aşama aynıysa liste aynen döner */
export function asamaYaz<T extends { id: string; asama: Asama; guncellendi?: string }>(satirlar: T[], id: string, asama: Asama, zaman: string): T[] {
  if (!satirlar.some(s => s.id === id && s.asama !== asama)) return satirlar;
  return satirlar.map(s => (s.id === id ? { ...s, asama, guncellendi: zaman } : s));
}
