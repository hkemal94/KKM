import { depoAdi } from './depoBelgesi';
import { tarihleriBul, type DurumOzeti } from './oyunKimligi';
import { bugunGunu } from './profilSayilari';
import { okunurZaman } from './yapilacaklar';

/**
 * Ana sayfa → Projeler ve Oyunlar ekranındaki durum yazısı (23 Aralık, Kemal: kartlar eski ve yarıda kesilen yazı gösteriyordu).
 *
 * Tek kaynak: ajansın gizli deposunda, Yapılacaklar tablosunun yanındaki `proje-durumu.json`. Yalnız ajans yazar
 * (`araclar/yapilacaklar.py proje`), KKM okur. Dosyada kaydı olmayan oyunda oyunun yol haritasının başındaki
 * "Kısaca" ve "Sırada" satırları gösterilir; "Neredeyiz"e dönülmez.
 *
 * Her oyunda aynı üç satır (24 Aralık, Kemal): Şu an, Sırada, Son güncelleme (gün ve saat). Bağlı Yapılacaklar satırına not
 * düşmesi kartı eskitmez; kartı yenilemek ajansın işi (`araclar/yapilacaklar.py eski-bilgi` taraması ajansa söyler). Yalnız
 * 7 günden eski ya da tarihi olmayan kayıtta "Son güncelleme"nin yanında nedeni yazar. Saf iş; ağ yok.
 */
export interface ProjeKaydi {
  depo: string; simdi: string; siradaki: string;
  /** YYYY-AA-GG (İstanbul) */
  guncelleme: string;
  /** Kaydın yazıldığı an (ISO); ekrandaki saat buradan. Eski kayıtta olmayabilir */
  guncellendi?: string;
  /** Yayın yolundaki yeri: 1 yapım, 2 deneme, 3 kapalı test, 4 yayın; 0 parkta. Yazılmamışsa yok, tahmin edilmez */
  basamak?: number;
}
/** Yayın yolunun basamakları (1 Ocak 2027); ana sayfadaki dört parçalı çizgi */
export const BASAMAKLAR = ['Yapım', 'Deneme', 'Kapalı test', 'Yayın'];
export const basamakAdi = (b: number) => (b === 0 ? 'Parkta' : BASAMAKLAR[b - 1]);
export interface ProjeKarti {
  simdi: string; siradaki: string;
  /** Kaydın günü, YYYY-AA-GG; bilinmiyorsa boş */
  gun: string;
  /** Okunacak tarih, İstanbul saatiyle: "23 Aralık 14:05"; saati yazılmamışsa "23 Aralık", bilinmiyorsa boş */
  tarih: string;
  /** Doluysa "Son güncelleme"nin yanında yazar: "8 gün önce yazıldı" ya da "tarihi yok" */
  eski: string;
  /** Yazı oyunun yol haritasından geldi (dosyada kaydı yok) */
  yedek: boolean;
  basamak?: number;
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
      ...(Number.isInteger(p.basamak) && (p.basamak as number) >= 0 && (p.basamak as number) <= 4 ? { basamak: p.basamak as number } : {}),
    }];
  });
}

/** Deponun karşılaştırma adı; Dondurmacı Kızlar deposunun eski yazımı da tutar (`depoBelgesi`) */
const kisa = (depo: string) => (depoAdi(depo) || depo).toLowerCase().replace('dondumacikizlar', 'dondurmacikizlar');
export const kaydiBul = (kayitlar: ProjeKaydi[], depo: string) => kayitlar.find(k => kisa(k.depo) === kisa(depo));

const gunSayisi = (gun: string) => (/^\d{4}-\d{2}-\d{2}$/.test(gun) ? Date.parse(`${gun}T00:00:00Z`) / 86_400_000 : NaN);
const yasGun = (gun: string, simdi: Date) => gunSayisi(bugunGunu(simdi)) - gunSayisi(gun);
const tarihEskisi = (gun: string, simdi: Date) => {
  const yas = yasGun(gun, simdi);
  return Number.isNaN(yas) ? 'tarihi yok' : yas > EN_ESKI_GUN ? `${yas} gün önce yazıldı` : '';
};

/** Yazıldığı an biliniyorsa gün ve saat, bilinmiyorsa yalnız gün; saat uydurulmaz */
const okunurAn = (k: ProjeKaydi, simdi: Date) => {
  const an = new Date(k.guncellendi || '');
  if (Number.isNaN(an.getTime()) || bugunGunu(an) !== k.guncelleme) return okunurGun(k.guncelleme, simdi);
  return `${okunurGun(k.guncelleme, simdi)} ${okunurZaman(an).slice(-5)}`;
};
const okunurGun = (gun: string, simdi: Date) => {
  const n = gunSayisi(gun);
  if (Number.isNaN(n)) return '';
  const buYil = gun.slice(0, 4) === bugunGunu(simdi).slice(0, 4);
  return new Date(n * 86_400_000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC', ...(buYil ? {} : { year: 'numeric' }) });
};


/** Oyunun kartı: önce ajansın kaydı, yoksa yol haritasının başı; ikisi de yoksa null */
export function projeKarti(kayit: ProjeKaydi | undefined, ozet: DurumOzeti | null | undefined, simdi: Date): ProjeKarti | null {
  if (kayit) {
    return { simdi: kayit.simdi, siradaki: kayit.siradaki, gun: kayit.guncelleme, tarih: okunurAn(kayit, simdi), eski: tarihEskisi(kayit.guncelleme, simdi), yedek: false, ...(kayit.basamak === undefined ? {} : { basamak: kayit.basamak }) };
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
