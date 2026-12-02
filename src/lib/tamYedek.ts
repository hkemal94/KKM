import type { Item, UserSettings } from '../types';
import { gorselYedegi } from './gorselDeposu';

/**
 * Tam yedeğin içeriği (26 Kasım Yedekleme penceresi; 2 Aralık, Kemal: Eksikler'deki
 * "Yedeği al" da bütün kayıtları yedeklesin). Bütün maddeler, ayarlar ve galeri
 * görselleri. Yedekleme penceresi ve Durum → Eksikler → Yedek kartı aynı içeriği
 * Drive'a (`driveYedek.ts`, tür `tam-yedek`) yükler.
 *
 * Yalnız okur: kayda hiçbir şey yazmaz.
 */

export const TAM_YEDEK_SURUMU = 1;

export interface TamYedekDosyasi {
  uygulama: string;
  surum: number;
  tarih: string;
  sayilar: { madde: number };
  settings: UserSettings;
  items: Item[];
  /** Galeri görselleri (21 Ekim): { görsel kimliği: data adresi }; kayıtlarda yalnız başvuru durur */
  gorseller?: Record<string, string>;
}

export const tamYedekVerisi = async (items: Item[], settings: UserSettings): Promise<TamYedekDosyasi> => ({
  uygulama: 'Kems Komuta Merkezi',
  surum: TAM_YEDEK_SURUMU,
  tarih: new Date().toISOString(),
  sayilar: { madde: items.length },
  settings,
  items,
  gorseller: await gorselYedegi(items)
});
