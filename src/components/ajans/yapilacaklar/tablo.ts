import { useSyncExternalStore } from 'react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import { gorseliYaz, tabloyaYaz, tabloyuOku } from '../../../lib/yapilacaklarDeposu';
import { tabloKur, type TabloDurumu } from '../../../lib/yapilacaklarDurumu';

/** Tarayıcıdaki tek tablo: sayfadan çıkılsa da bekleyen yazma sürer (`lib/yapilacaklarDurumu.ts`) */
export const tablo = tabloKur({
  anahtar: anahtariOku, oku: tabloyuOku, yaz: tabloyaYaz, gorselYaz: gorseliYaz,
  sakla: {
    al: yer => { try { return localStorage.getItem(yer); } catch { return null; } },
    koy: (yer, deger) => { try { if (deger === null) localStorage.removeItem(yer); else localStorage.setItem(yer, deger); } catch { /* yer yoksa yalnız bellekte */ } }
  }
});
export const useTablo = (): TabloDurumu => useSyncExternalStore(tablo.abone, tablo.durum, tablo.durum);
