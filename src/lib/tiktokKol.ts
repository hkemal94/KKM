import type { Item } from '../types';
import { asamasi, gonderiBilgisi, type TiktokBilgisi } from './sosyal';
import { VARSAYILAN } from './icerikProfilleri';
import { EN_AZ_PAY_DK, aciklamaYap, yayinZamaniYap, zamanSorunu, zamanYazisi } from './yayin';

/**
 * TikTok gönderisini Kol'a verme (24 Aralık, Kemal; A33). TikTok'a bağlantı yok: Kemal "Kol'a ver"e basar, Kol
 * (Kemal'in tarayıcı yardımcısı) gönderiyi TikTok Studio'nun kendi zamanlayıcısına girer ve "Zamanlandı"ya basar.
 * Aşama değişmez; "Paylaşıldı"yı yine yalnız Kemal işaretler.
 *
 * Bu dosya saf: neyin eksik olduğu, verildikten sonra neyin değiştiği ve kayda yazılacak yeni değer. Yazı, etiketler,
 * gün ve saat kartın kendi alanlarıdır; burada kopyası tutulmaz, yalnız verildiği andaki kısa izi (`iz`) durur.
 */

/** TikTok Studio'nun ileriye zamanlama sınırı, gün. Resmî belgeden doğrulanmadı ("yaklaşık 10 gün"); değişirse yalnız burası. */
export const TIKTOK_ILERI_GUN = 10;

/** Hesaplar içerik profillerinden (Kems Company, Eylül Altunkaya); ikinci liste tutulmaz */
export const TIKTOK_HESAPLARI = VARSAYILAN.profiller.flatMap(p => p.kanallar.filter(k => k.platform === 'tiktok').map(k => ({ id: p.id, ad: p.ad, hesap: k.hesap })));

/** TikTok'un "içeriği açıkla" sorusu; Kemal seçer, önden seçili gelmez */
export const TICARI: Array<{ id: 'yok' | 'kendi' | 'isbirligi'; ad: string }> = [
  { id: 'yok', ad: 'Hayır' },
  { id: 'kendi', ad: 'Evet, kendi markam' },
  { id: 'isbirligi', ad: 'Evet, ücretli iş birliği' }
];

export type KolDurumu = 'verilmedi' | 'kolda' | 'zamanlandi';

const tiktok = (i: Item): TiktokBilgisi => gonderiBilgisi(i).tiktok || {};
export const kolDurumu = (i: Item): KolDurumu => { const t = tiktok(i); return t.zamanlandi ? 'zamanlandi' : t.verildi ? 'kolda' : 'verilmedi'; };

/** TikTok'ta paylaşıldı diye işaretlenen gönderide iş bitmiştir */
const bitti = (i: Item) => asamasi(i) === 'Paylaşıldı' || gonderiBilgisi(i).paylasilan.includes('tiktok');

/** Kartta bölüm görünsün mü: onaylı TikTok gönderisi ya da Kol'a verilmiş (onayı sonradan kalksa da) */
export const kolBolumuVar = (i: Item) => !bitti(i)
  && (kolDurumu(i) !== 'verilmedi' || (asamasi(i) === 'Onaylandı' && gonderiBilgisi(i).kanallar.includes('tiktok')));

/** Kol'un sırasında bekleyenler (liste süzgeci) */
export const koldaMi = (i: Item) => !bitti(i) && kolDurumu(i) === 'kolda';

/** Drive'daki tek dosyanın bağlantısı; klasör ve başka adres kabul edilmez */
export function driveDosyasiMi(adres: string): boolean {
  let u: URL;
  try { u = new URL(adres.trim()); } catch { return false; }
  if (u.protocol !== 'https:' || u.hostname !== 'drive.google.com') return false;
  return /^\/file\/(u\/\d+\/)?d\/[\w-]+/.test(u.pathname) || (/^\/(open|uc)$/.test(u.pathname) && !!u.searchParams.get('id'));
}

export const tiktokYazisi = (i: Item) => aciklamaYap(i.notes || '', gonderiBilgisi(i).hashtag);
export const tiktokZamani = (i: Item) => { const b = gonderiBilgisi(i); return yayinZamaniYap(b.tarih, b.saat); };

/** "Kol'a ver" için eksikler; boşsa düğme açılır */
export function kolEksikleri(i: Item, simdi: number): string[] {
  const b = gonderiBilgisi(i), t = tiktok(i), e: string[] = [];
  const zaman = tiktokZamani(i);
  if (asamasi(i) !== 'Onaylandı') e.push('"Onaylandı" aşaması');
  if (!b.kanallar.includes('tiktok')) e.push('kanallarda TikTok işareti');
  if (!t.video?.trim()) e.push("videonun Drive bağlantısı");
  else if (!driveDosyasiMi(t.video)) e.push('geçerli bir Drive dosyası bağlantısı (klasör değil)');
  if (!tiktokYazisi(i)) e.push('kartın metni');
  if (!zaman) e.push('gün ve saat');
  else if (zamanSorunu(zaman, simdi)) e.push(`en az ${EN_AZ_PAY_DK} dakika sonrasına bir saat`);
  if (!TIKTOK_HESAPLARI.some(h => h.id === t.hesap)) e.push('hesap');
  if (!t.ticari) e.push('ticari içerik seçimi');
  if (typeof t.yapay !== 'boolean') e.push('yapay zekâ etiketi seçimi');
  return e;
}

/** Kısa iz (FNV-1a); kayda yazının ikinci kopyası girmesin diye */
const kisaIz = (s: string) => {
  let h = 0x811c9dc5;
  for (let n = 0; n < s.length; n++) h = Math.imul(h ^ s.charCodeAt(n), 0x01000193);
  return (h >>> 0).toString(36);
};
const PARCALAR = ['yazı', 'gün ya da saat', 'video', 'hesap', 'ticari içerik', 'yapay zekâ etiketi'];
const izler = (i: Item): string[] => {
  const b = gonderiBilgisi(i), t = tiktok(i);
  return [tiktokYazisi(i), `${b.tarih} ${b.saat}`, (t.video || '').trim(), t.hesap || '', t.ticari || '', String(t.yapay)].map(kisaIz);
};

/** Kol'a verildikten sonra değişenler; boşsa Kol'un gördüğü, Kemal'in verdiğidir */
export function kolDegisenler(i: Item): string[] {
  const t = tiktok(i);
  if (!t.verildi) return [];
  const yeni = izler(i);
  const d = PARCALAR.filter((_, n) => yeni[n] !== t.iz?.[n]);
  if (asamasi(i) !== 'Onaylandı') d.push('onay');
  if (!gonderiBilgisi(i).kanallar.includes('tiktok')) d.push('TikTok işareti');
  return d;
}

/** Tarih TikTok'un sınırından ilerideyse Kol'un en erken girebileceği gün; değilse null. Engel değil, not. */
export function enErkenZamanlama(iso: string | null, simdi: number): string | null {
  if (!iso) return null;
  const ilk = new Date(iso).getTime() - TIKTOK_ILERI_GUN * 86_400_000;
  return ilk > simdi ? zamanYazisi(new Date(ilk).toISOString()) : null;
}

// ---------------------------------------------------------------- düğmeler (kayda yazılacak yeni değer)
// Kayıt birleştirilerek yazıldığı için alan çıkarılmaz, boş değer yazılır; yoksa geri alınan durum buluttan geri gelir.

/** Kemal'in basışı; yeniden vermek de bu. Daha önce verilmişse eskisi TikTok'ta kalmış olabilir (`yeniden`). */
export function kolaVer(i: Item, simdi: number): TiktokBilgisi {
  const t = tiktok(i);
  return { ...t, yeniden: !!(t.yeniden || t.verildi), zamanlandi: '', verildi: new Date(simdi).toISOString(), iz: izler(i) };
}

/** Kol TikTok Studio'da zamanladıktan sonra */
export const zamanlandiYap = (i: Item, simdi: number): TiktokBilgisi => ({ ...tiktok(i), yeniden: false, zamanlandi: new Date(simdi).toISOString() });

/** Bir adım geri: Zamanlandı → Kol'da → verilmedi */
export function kolGeriAl(i: Item): TiktokBilgisi {
  const t = tiktok(i);
  return { ...t, yeniden: true, zamanlandi: '', ...(t.zamanlandi ? {} : { verildi: '', iz: [] }) };
}
