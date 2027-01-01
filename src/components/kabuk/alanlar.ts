import type React from 'react';

/**
 * Menünün alanları (28 Aralık, Kemal'in kararı; 1 Ocak 2027'de yapıldı). Bir alan bir ya da birkaç sayfadır; birden
 * çoksa sayfalar alanın üstünde sekme olarak durur (`AlanSekmeleri`), menüde yalnız alanın adı yazar.
 */
export interface AlanSayfasi<S extends string = string> { id: S; ad: string; nokta?: boolean }
export interface Alan<S extends string = string> {
  id: string; ad: string;
  /** Telefonun alt çubuğundaki kısa ad */
  kisa?: string;
  simge: React.ElementType; sayfalar: Array<AlanSayfasi<S>>;
  /** Kırmızı rozet; 0 ise yok */
  sayi?: number;
  /** Alt çubukta durur; öbürleri "Menü"de */
  altta?: boolean;
  /** Sol menüde en altta */
  sonda?: boolean;
}
export const alanNoktasi = (a: Alan) => a.sayfalar.some(s => s.nokta);
export const sayiYazisi = (n: number) => (n > 99 ? '99+' : String(n));
