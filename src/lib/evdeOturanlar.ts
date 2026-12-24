import type { Item } from '../types';
import { kisiMi } from './adaSakini';

/**
 * Haritada evde oturanlar. Kimin hangi evde oturduğu kişinin kendi maddesinde durur:
 * `metadata.haritaEvi` = haritadaki evin kimliği. Haritanın yapı kartı "Oturanlar"ı ve
 * maddenin "Haritada" kutusu buradan okur. Yalnız okur, yazmaz. (Eski harita kaydından
 * taşıyan tek seferlik göç 24 Kasım'da yapıldı, kodu 24 Aralık'ta silindi.)
 */

/** Kişi maddesindeki ev bağının alanı */
export const HARITA_EVI = 'haritaEvi';

/** Kişinin tek haritadaki evi (yoksa null) */
export function haritaEvi(i: Item): string | null {
  const v = i.metadata?.[HARITA_EVI];
  return typeof v === 'string' && v ? v : null;
}

/** Tek haritada bu evde oturan kişiler (ada göre) */
export function evdeOturanlar(items: Item[] | undefined, evId: string): Item[] {
  return (items ?? [])
    .filter(i => !i.archived && !i.isProposal && kisiMi(i) && haritaEvi(i) === evId)
    .sort((a, b) => a.title.localeCompare(b.title, 'tr'));
}
