/**
 * Ana sayfa kartlarının ortak sınıfları (Paket 4). Renkler markanınki:
 * lacivert #0E1C4F, kiremit #F26B6F, krem #F3EFE8, kâğıt #FAF8F5.
 */
export const KART = 'rounded-2xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626]';
export const ETIKET = 'text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#6A5E4C] dark:text-[#B8B6B2]';
export const YAZI = 'text-[#0E1C4F] dark:text-[#ECECEA]';
export const IKINCIL = 'text-[#6A5E4C] dark:text-[#B8B6B2]';
export const DUGME_LAC = 'min-h-11 lg:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] hover:opacity-90 disabled:opacity-40 cursor-pointer';
export const DUGME_BOS = 'min-h-11 lg:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] hover:border-[#F26B6F] disabled:opacity-40 cursor-pointer';
/** Vurgulu dolu düğme (kiremit), ör. oyun sayfasındaki "Oyna" */
export const DUGME_VURGU = 'min-h-11 lg:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] hover:opacity-90 disabled:opacity-40 cursor-pointer';

/** "az önce", "3 saat önce", "dün", "5 gün önce" */
export function neZaman(ms: number): string {
  const dk = Math.floor((Date.now() - ms) / 60_000);
  if (dk < 2) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.floor(dk / 60);
  if (sa < 24) return `${sa} saat önce`;
  const gun = Math.floor(sa / 24);
  return gun === 1 ? 'dün' : `${gun} gün önce`;
}

/** Ferah koyu (1 Ocak 2027, Kemal): ana sayfanın yumuşak kutusu, başlığı ve düğmeleri. En küçük yazı 13 px. */
export const KUTU = 'rounded-[22px] bg-[#FAF8F5] dark:bg-[#262626] border border-[#CFC5B4]/60 dark:border-transparent p-[18px] lg:p-6 min-w-0';
export const KUTU_BASLIK = `flex-1 min-w-0 text-[17px] lg:text-[19px] font-semibold leading-snug ${YAZI}`;
export const IC_KUTU = 'bg-[#F3EFE8] dark:bg-[#303030]';
export const DUGME_ANA = 'min-h-11 inline-flex items-center justify-center px-4 rounded-[13px] text-[14px] font-semibold bg-[#D6484C] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer';
export const DUGME_SADE = `min-h-11 inline-flex items-center justify-center px-4 rounded-[13px] text-[14px] font-semibold ${IC_KUTU} ${YAZI} hover:bg-[#E4DCCD] dark:hover:bg-[#3A3A3A] disabled:opacity-40 cursor-pointer`;
export const BAGLANTI = `shrink-0 min-h-11 -my-2 text-[13px] ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white cursor-pointer`;
