import { isoHaftaKodu } from './icerikHaftalik';
import { paylasimGunu, planGunu } from './icerikSonGonderi';
import type { Icerik } from './icerikProfilleri';
import type { OzelGun } from './ozelGunler';

/**
 * Stüdyo → Akış ve takvim (1 Ocak 2027, Kemal'in onayladığı örnek): ay takvimi, hesabın akışı, özel günler ve günü geçen
 * içerikler. Saf; dosyaya da kayda da yazmaz. Günler "YYYY-AA-GG". Test: `icerikMasasi.test.ts`.
 */

const gunNo = (g: string) => Date.parse(`${g}T00:00:00Z`);
export const gunKaydir = (g: string, n: number): string => new Date(gunNo(g) + n * 86_400_000).toISOString().slice(0, 10);
/** Pazartesi 0 … Pazar 6 */
export const haftaninGunu = (g: string): number => (new Date(gunNo(g)).getUTCDay() + 6) % 7;

/** "2027-01" ve n ay → "2027-02" */
export function ayKaydir(ay: string, n: number): string {
  const [y, a] = ay.split('-').map(Number);
  return new Date(Date.UTC(y, a - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Ayın takvim sayfası: pazartesiden pazara tam haftalar, komşu ayların günleriyle */
export function ayGunleri(ay: string): string[] {
  const ilk = `${ay}-01`, son = gunKaydir(`${ayKaydir(ay, 1)}-01`, -1);
  const bas = gunKaydir(ilk, -haftaninGunu(ilk)), bit = gunKaydir(son, 6 - haftaninGunu(son));
  return Array.from({ length: (gunNo(bit) - gunNo(bas)) / 86_400_000 + 1 }, (_, i) => gunKaydir(bas, i));
}

/** Takvimde durduğu gün; beklemedeki takvimde görünmez, günü yazılmamış paylaşılan paylaşıldığı gündedir */
export function takvimGunu(i: Icerik): string {
  if (i.asama === 'beklemede') return '';
  return planGunu(i) || (i.asama === 'paylasildi' ? paylasimGunu(i).slice(0, 10) : '');
}

/** Planlanan günü geçmiş ama Paylaşıldı'ya alınmamış mı (gerçekte paylaşılmış olabilir; dosya bunu bilmez) */
export const gunuGecti = (i: Icerik, bugun: string): boolean =>
  i.asama !== 'paylasildi' && i.asama !== 'beklemede' && !!planGunu(i) && planGunu(i) < bugun;

/** Hesabın sayfası, sıradakiler çıkınca: paylaşılanlar ve günü gelecek hazırlar, en yeni başta */
export const akis = (l: Icerik[], bugun: string): Icerik[] => l
  .filter(i => i.asama === 'paylasildi' || (i.asama === 'hazir' && !!planGunu(i) && !gunuGecti(i, bugun)))
  .sort((a, b) => takvimGunu(b).localeCompare(takvimGunu(a)));

/** İçeriğin gününü yazar ya da (`gun` boşsa) kaldırır; haftası da aynı güne uyar. Satır yoksa liste aynen döner */
export function gunDegistir<T extends { id: string; gun?: string; hafta?: string; guncellendi?: string }>(l: T[], id: string, gun: string, zaman: string): T[] {
  return l.map(s => {
    if (s.id !== id) return s;
    const { gun: _g, hafta: _h, ...kalan } = s;
    if (!gun) return { ...kalan, guncellendi: zaman } as T;
    const [y, a, g] = gun.split('-').map(Number);
    return { ...kalan, gun, hafta: isoHaftaKodu(new Date(y, a - 1, g)), guncellendi: zaman } as T;
  });
}

/** Bugünden başlayarak o hesapta içeriği olmayan ilk gün */
export function ilkBosGun(l: Icerik[], profil: string, bugun: string): string {
  const dolu = new Set(l.filter(i => i.profil === profil).map(takvimGunu));
  let g = bugun;
  while (dolu.has(g)) g = gunKaydir(g, 1);
  return g;
}

/** Bekleyen içeriğin rafı: başlığın başındaki konu ("Cards Club · …", "Minigolf: …"), yoksa serisi, o da yoksa "Diğer" */
export const rafAdi = (i: Pick<Icerik, 'baslik' | 'seri'>): string => /^(.+?)(?:\s+·\s+|:\s+)\S/.exec(i.baslik.trim())?.[1] || i.seri?.trim() || 'Diğer';

// ------------------------------------------------------------------ özel günler

/** Bundan uzun süren (hasat, mevsim geleneği) güne değil ayın başına yazılır */
const EN_UZUN = 7;
const sure = (o: OzelGun) => (gunNo(o.bitis) - gunNo(o.baslangic)) / 86_400_000 + 1;
export const gununOzelleri = (l: OzelGun[], g: string): OzelGun[] => l.filter(o => sure(o) <= EN_UZUN && o.baslangic <= g && o.bitis >= g);
export const ayinUzunlari = (l: OzelGun[], ay: string): OzelGun[] => l.filter(o => sure(o) > EN_UZUN && o.baslangic.slice(0, 7) <= ay && o.bitis.slice(0, 7) >= ay);

const kucuk = (s: string) => s.toLocaleLowerCase('tr').replace(/['’]/g, ' ');
/** Her özel günün adında geçebilen, günü anlatmayan sözler */
const GENEL = new Set(['günü', 'gün', 'bayramı', 'bayram', 'dünya', 've', 'ulusal', 'milli', 'anma', 'haftası']);
const sozler = (s: string) => kucuk(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** İçerik bu özel gün için mi yazılmış: adındaki ayırt edici sözlerin hepsi başlıkta ya da yazısında geçer */
export function guneUygun(i: Pick<Icerik, 'baslik' | 'ozet'>, o: OzelGun): boolean {
  const aranan = sozler(o.ad).filter(s => !GENEL.has(s) && !/^\d+$/.test(s));
  if (!aranan.length) return false;
  const metin = new Set(sozler(`${i.baslik} ${i.ozet || ''}`));
  return aranan.every(a => metin.has(a));
}

export interface YaklasanGun { gun: OzelGun; /** O günlere konmuş içerik; yoksa gün boştur */ icerik?: Icerik }

/** Bugünden `ufuk` gün ilerisine kadar özel günler; her birinin yanında o güne konmuş, yayına en yakın içerik */
export function yaklasanlar(ozel: OzelGun[], l: Icerik[], bugun: string, ufuk = 75): YaklasanGun[] {
  const son = gunKaydir(bugun, ufuk), yakinlik = ['fikir', 'taslak', 'hazir', 'paylasildi'];
  return ozel.filter(o => sure(o) <= EN_UZUN && o.bitis >= bugun && o.baslangic <= son).map(gun => {
    const icerik = l.filter(i => { const g = takvimGunu(i); return g >= (gun.arife && gun.arife < gun.baslangic ? gun.arife : gun.baslangic) && g <= gun.bitis; })
      .sort((a, b) => yakinlik.indexOf(b.asama) - yakinlik.indexOf(a.asama))[0];
    return icerik ? { gun, icerik } : { gun };
  });
}

/** Boş güne konabilecekler: günü seçilmemiş ya da günü geçmiş hazır, taslak, fikir; o güne uygun olanlar ayrı */
export function guneKonabilir(l: Icerik[], ozel: OzelGun[], bugun: string): { uygun: Icerik[]; oteki: Icerik[] } {
  const sira = ['hazir', 'taslak', 'fikir'];
  const aday = l.filter(i => sira.includes(i.asama) && (!planGunu(i) || gunuGecti(i, bugun)))
    .sort((a, b) => sira.indexOf(a.asama) - sira.indexOf(b.asama));
  const uygun = aday.filter(i => ozel.some(o => guneUygun(i, o)));
  return { uygun, oteki: aday.filter(i => !uygun.includes(i)) };
}
