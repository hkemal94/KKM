import { depoAdi } from './depoBelgesi';
import { tarihleriBul, type DurumOzeti } from './oyunKimligi';
import { bugunGunu } from './profilSayilari';
import type { YapilacakSatiri } from './yapilacaklar';

/**
 * Ana sayfa → Projeler ve Oyunlar ekranındaki durum yazısı (23 Aralık, Kemal: kartlar eski ve yarıda kesilen yazı gösteriyordu).
 *
 * Tek kaynak: ajansın gizli deposunda, Yapılacaklar tablosunun yanındaki `proje-durumu.json`. Yalnız ajans yazar
 * (`araclar/yapilacaklar.py proje`), KKM okur. Dosyada kaydı olmayan oyunda oyunun yol haritasının başındaki
 * "Kısaca" ve "Sırada" satırları gösterilir; "Neredeyiz"e dönülmez.
 *
 * Eski bilgi güncel gibi durmaz: kayıt 7 günden eskiyse ya da dayandığı Yapılacaklar satırı kayıttan sonra
 * ilerlediyse (durum, gönderme, kapanış ya da yeni konuşma) kart "güncellenecek" der. Kural ajansın `araclar/yapilacaklar.py eski-bilgi`
 * taramasıyla aynı. Saf iş; ağ yok.
 */
export interface ProjeKaydi {
  depo: string; simdi: string; siradaki: string;
  /** YYYY-AA-GG (İstanbul) */
  guncelleme: string;
  /** Kaydın yazıldığı an (ISO); aynı gün içindeki değişiklik bununla ayrılır. Eski kayıtta olmayabilir */
  guncellendi?: string;
  /** Dayandığı Yapılacaklar satırlarının kodları */
  satirlar: string[];
}
export interface ProjeKarti {
  simdi: string; siradaki: string;
  /** Kaydın günü, YYYY-AA-GG; bilinmiyorsa boş */
  gun: string;
  /** Okunacak tarih, ör. "23 Aralık"; bilinmiyorsa boş */
  tarih: string;
  /** Doluysa kartta "güncellenecek" görünür; neden eski sayıldığı */
  eski: string;
  /** Yazı oyunun yol haritasından geldi (dosyada kaydı yok) */
  yedek: boolean;
}

/** Bu kadar günden eski kayıt güncel sayılmaz */
export const EN_ESKI_GUN = 7;

const yazi = (x: unknown) => (typeof x === 'string' ? x.trim() : '');

/** Dosyanın metni → kayıtlar; tanınmayan dosya hata verir, bozuk kayıt atlanır */
export function projeDurumunuCoz(ham: string): ProjeKaydi[] {
  let d: { projeler?: unknown } | null = null;
  try { d = JSON.parse(ham); } catch { /* aşağıda */ }
  if (!d || !Array.isArray(d.projeler)) throw new Error('proje durumu dosyası tanınmadı');
  return (d.projeler as Array<Record<string, unknown> | null>).flatMap(p => {
    if (!p || !yazi(p.depo) || !yazi(p.simdi)) return [];
    return [{
      depo: yazi(p.depo), simdi: yazi(p.simdi), siradaki: yazi(p.siradaki), guncelleme: yazi(p.guncelleme),
      ...(yazi(p.guncellendi) ? { guncellendi: yazi(p.guncellendi) } : {}),
      satirlar: Array.isArray(p.satirlar) ? p.satirlar.filter((k): k is string => typeof k === 'string') : [],
    }];
  });
}

/** Deponun karşılaştırma adı; Dondurmacı Kızlar deposunun eski yazımı da tutar (`depoBelgesi`) */
const kisa = (depo: string) => (depoAdi(depo) || depo).toLowerCase().replace('dondumacikizlar', 'dondurmacikizlar');
export const kaydiBul = (kayitlar: ProjeKaydi[], depo: string) => kayitlar.find(k => kisa(k.depo) === kisa(depo));

/**
 * Satırın son ilerlediği an (ms): durum düğmesi, Gönder, kapanış ya da konuşma; hiçbiri yazmıyorsa 0. Konuşma 24 Aralık'ta girdi:
 * ajansın yaptığı iş ("sürüm yayımlandı") satıra yalnız not olarak düşer, başka zaman yazılmaz; sayılmayınca eskiyen kart güncel görünüyordu.
 */
export const satirDegisti = (s: YapilacakSatiri): number =>
  Math.max(0, ...[s.changedAt, s.sentAt, s.handledAt, ...(s.log || []).map(k => k.at)].map(t => Date.parse(t || '') || 0));

const gunSayisi = (gun: string) => (/^\d{4}-\d{2}-\d{2}$/.test(gun) ? Date.parse(`${gun}T00:00:00Z`) / 86_400_000 : NaN);
const yasGun = (gun: string, simdi: Date) => gunSayisi(bugunGunu(simdi)) - gunSayisi(gun);
const tarihEskisi = (gun: string, simdi: Date) => {
  const yas = yasGun(gun, simdi);
  return Number.isNaN(yas) ? 'tarihi yok' : yas > EN_ESKI_GUN ? `${yas} gün önce yazıldı` : '';
};

/** Kayıt neden güncel sayılmaz; güncelse boş. `satirlar` null: tablo okunamadı, yalnız tarihe bakılır */
export function eskiNedeni(k: ProjeKaydi, satirlar: YapilacakSatiri[] | null, simdi: Date): string {
  const yazildi = Date.parse(k.guncellendi || '');
  const degisen = (satirlar || []).filter(s => k.satirlar.includes(s.code)).find(s => {
    const t = satirDegisti(s);
    if (!t) return false;
    return Number.isNaN(yazildi) ? bugunGunu(new Date(t)) > k.guncelleme : t > yazildi;
  });
  return tarihEskisi(k.guncelleme, simdi) || (degisen ? `sonra iş ilerledi (${degisen.code})` : '');
}

const okunurGun = (gun: string, simdi: Date) => {
  const n = gunSayisi(gun);
  if (Number.isNaN(n)) return '';
  const buYil = gun.slice(0, 4) === bugunGunu(simdi).slice(0, 4);
  return new Date(n * 86_400_000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC', ...(buYil ? {} : { year: 'numeric' }) });
};

/** Kartın altındaki küçük satır */
export const kartTarihi = (k: ProjeKarti) =>
  [k.tarih && `Son güncelleme: ${k.tarih}`, k.eski, k.yedek && 'oyunun yol haritasından'].filter(Boolean).join(' · ');

/** Oyunun kartı: önce ajansın kaydı, yoksa yol haritasının başı; ikisi de yoksa null */
export function projeKarti(kayit: ProjeKaydi | undefined, satirlar: YapilacakSatiri[] | null, ozet: DurumOzeti | null | undefined, simdi: Date): ProjeKarti | null {
  if (kayit) {
    return { simdi: kayit.simdi, siradaki: kayit.siradaki, gun: kayit.guncelleme, tarih: okunurGun(kayit.guncelleme, simdi), eski: eskiNedeni(kayit, satirlar, simdi), yedek: false };
  }
  if (!ozet?.kisaca && !ozet?.sirada) return null;
  const n = tarihleriBul(ozet.guncelleme || '', Number(bugunGunu(simdi).slice(0, 4)))[0];
  const gun = n ? String(n).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : '';
  return { simdi: ozet.kisaca || '', siradaki: ozet.sirada || '', gun, tarih: okunurGun(gun, simdi), eski: tarihEskisi(gun, simdi), yedek: true };
}

/**
 * Oyunun yol haritasında karttan yeni gün yazıyorsa o gün ("24 Aralık"), yoksa boş (24 Aralık). Oyun depolarında her PR yol
 * haritasını günceller. Yalnız yol haritası zaten okunmuş ekranda (Bugün) kullanılır; ek istek yok. İleri tarihli sözler sayılmaz.
 */
export function depodaDahaYeni(k: ProjeKarti | null, ozet: DurumOzeti | null | undefined, simdi: Date): string {
  if (!k || k.yedek || !ozet || Number.isNaN(gunSayisi(k.gun))) return '';
  const bugun = Number(bugunGunu(simdi).replace(/-/g, ''));
  const yil = Math.floor(bugun / 10000);
  const gunler = [ozet.guncelleme || '', ...ozet.neredeyiz].flatMap(y => tarihleriBul(y, yil)).filter(n => n <= bugun);
  const enYeni = Math.max(0, ...gunler);
  return enYeni > Number(k.gun.replace(/-/g, '')) ? okunurGun(String(enYeni).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'), simdi) : '';
}
