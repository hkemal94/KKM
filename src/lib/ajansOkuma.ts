import { github } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { onbellekKur } from './onbellek';

/**
 * Ajansın dosyalarını tek yerden okuma (3 Aralık, Kemal: "KKM yavaşladı"; seçim C: "bir kez oku,
 * paylaş; Yenile her zaman taze okusun").
 *
 * Zil, Ana sayfa, Onay bekleyenler, Ajansta, İşler aynı dosyaları (öneriler, kararlar, iş listesi,
 * istekler, tepsi…) ayrı ayrı okuyordu; her biri GitHub'dan 12–23 sn sürüyordu. Artık ajansın
 * deposundan JSON okuyan her yer buradan geçer:
 *   - aynı dosyayı aynı anda isteyen ekranlar tek isteği paylaşır,
 *   - sonuç `AJANS_ONBELLEK_SURESI` boyunca bellekte durur, sonra yeniden okunur,
 *   - hata önbelleğe alınmaz (404 = dosya yok, izin ve okuma sınırı iletileri okuyanda aynen kalır),
 *   - ajansa yazınca (`lib/tepsiAjansa.ts`) o dosyanın kaydı silinir,
 *   - ekranlardaki "Yenile" `ajansOnbelleginiTemizle()` ile hepsini atar, taze okunur.
 *
 * Yazmalar bu katmanı kullanmaz: `ajansaDosyaYaz` yazmadan hemen önce dosyayı (ve güncel sha'yı)
 * her zaman sunucudan taze okur. Bellek yalnız bu sekmede; kayda hiçbir şey yazılmaz.
 * Görsel indirmeleri (`geceTuru.ts` → `gorselAdresi`) kendi önbelleğinde, buraya girmez.
 */

/** DENEME: 60 sn (Kemal onaylamadı; ölçüme göre değişebilir) */
export const AJANS_ONBELLEK_SURESI = 60_000;

/** `taze`: önbelleği atla (yazmadan önceki okumalar) */
export interface OkumaSecenegi { taze?: boolean }

/** GitHub'ın dosya yanıtı (contents ucu) */
export interface AjansDosyaYaniti { content?: string; encoding?: string; sha?: string }

const onbellek = onbellekKur<AjansDosyaYaniti>(AJANS_ONBELLEK_SURESI);
const ayrac = '\u0000';
const onbellekAnahtari = (anahtar: string, yol: string) => `${yol}${ayrac}${anahtar}`;

/**
 * Ajansın deposunun ana dalındaki bir dosyayı okur (paylaşılan, kısa önbellekli).
 * GitHub hatası (`GithubHatasi`) olduğu gibi atılır; 404 / izin ayrımını okuyan yapar.
 */
export function ajansDosyasiOku(anahtar: string, yol: string, secenek: OkumaSecenegi = {}): Promise<AjansDosyaYaniti> {
  return onbellek.al(onbellekAnahtari(anahtar, yol), () => github<AjansDosyaYaniti>(anahtar, `/repos/${AJANS_DEPOSU}/contents/${yol}`), secenek);
}

/** Bir dosyanın (yol verilmezse hepsinin) önbelleğini siler; sonraki okuma sunucudan gelir */
export function ajansOnbelleginiTemizle(yol?: string): void {
  if (yol === undefined) onbellek.temizle();
  else onbellek.temizle(a => a.startsWith(`${yol}${ayrac}`));
}
