import type { Item } from '../types';
import { yasamOku } from './soyAgaci';
import { esleri } from './aileUyeligi';
import { adiCoz } from './alanSablonu';
import { cinsiyetOku } from './kisiKunyeKurallari';

/**
 * Kişi maddesinin sayfası (2 Aralık, Kemal: KKM gezisi 10. not, "Ahmet pilot sayfa olsun,
 * ikisini deneyelim ve seçelim"). Hepsi yalnız ekranda hesaplanır; kayda bir şey yazılmaz.
 *
 *  - `okumaKunyesi`: okurken künye kısalır. Ad tek satır ("Adı"); Adı, Soyadı, Doğumdaki
 *    soyadı yalnız düzenlerken görünür. "Doğum yılı" ve "Yaşam" yerine "Doğum" ve "Ölüm"
 *    (Ölüm boşsa satır yok).
 *  - `girisParagrafi`: künyeden ve bağlardan kurulan kısa, nesnel giriş. Yeni bilgi eklemez;
 *    yalnız dolu alanları cümleye çevirir. "Hâlâ", "şu anda" yazmaz.
 *  - Düzen seçimi ("Yazı" / "Profil") yalnız tarayıcıda durur (`localStorage`).
 */

export type KisiDuzeni = 'yazi' | 'profil';
const DUZEN_ANAHTARI = 'kkm.kisiSayfasiDuzeni';

export function kisiDuzeniOku(): KisiDuzeni {
  try {
    return localStorage.getItem(DUZEN_ANAHTARI) === 'profil' ? 'profil' : 'yazi';
  } catch {
    return 'yazi';
  }
}

export function kisiDuzeniYaz(d: KisiDuzeni): void {
  try { localStorage.setItem(DUZEN_ANAHTARI, d); } catch { /* tarayıcı izin vermezse yalnız bu açılışta geçerli */ }
}

export interface KunyeSatiri { id: string; label: string; value: string }

/** "Bilinmiyor" yazılmış alan boş sayılır */
const bilinen = (s: string | undefined) => {
  const t = (s || '').trim();
  return /^bilinmiyor\W*$/i.test(t) ? '' : t;
};

/** Yaşam yazısını doğum ve ölüm parçasına ayırır: "1920–1987" → 1920 / 1987; "1951–" → 1951 / — */
export function dogumOlum(dogumYili: string, yasam: string): { dogum: string; olum: string } {
  const dy = (dogumYili || '').trim();
  const y = (yasam || '').trim();
  const m = y.match(/^(.*?)\s*[–—-]\s*(.*)$/);
  const yasamDogum = m ? m[1].trim() : y;
  const olum = m ? m[2].trim() : '';
  return { dogum: dy || yasamDogum, olum: /\d/.test(olum) || bilinen(olum) ? olum : '' };
}

const AD_ALANLARI = new Set(['adi', 'soyadi', 'dogumSoyadi', 'tam_ad']);

/**
 * Okurken kişi künyesi. `tamAdi` boşsa başlık yazılır. Doğum ve Ölüm, "Doğum yılı"
 * ya da "Yaşam"tan hangisi önce geliyorsa onun yerine oturur.
 */
export function okumaKunyesi(satirlar: KunyeSatiri[], baslik: string, tamAdi: string): KunyeSatiri[] {
  const deger = (id: string) => satirlar.find(s => s.id === id)?.value || '';
  const adVar = satirlar.some(s => AD_ALANLARI.has(s.id));
  const ad = adVar ? (tamAdi || [deger('adi'), deger('soyadi')].filter(Boolean).join(' ') || baslik) : '';
  const { dogum, olum } = dogumOlum(deger('dogumYili'), deger('yasam'));
  const cikti: KunyeSatiri[] = [];
  if (ad) cikti.push({ id: 'ad_okuma', label: 'Adı', value: ad });
  let yillarKondu = false;
  for (const s of satirlar) {
    if (AD_ALANLARI.has(s.id)) continue;
    if (s.id === 'dogumYili' || s.id === 'yasam') {
      if (yillarKondu) continue;
      yillarKondu = true;
      if (dogum) cikti.push({ id: 'dogum_okuma', label: 'Doğum', value: dogum });
      if (olum) cikti.push({ id: 'olum_okuma', label: 'Ölüm', value: olum });
      continue;
    }
    cikti.push(s);
  }
  return cikti;
}

// ---------------------------------------------------------------------------
// Türkçe ekler (ünlü uyumu). Özel adda kesme işareti konur.
// ---------------------------------------------------------------------------

const UNLULER = 'aıoueiöüâîû';
const kucukHarf = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

function sonUnlu(s: string): string {
  const k = kucukHarf(s);
  for (let n = k.length - 1; n >= 0; n--) if (UNLULER.includes(k[n])) return k[n];
  return 'e';
}
const kalin = (u: string) => 'aıouâû'.includes(u);
/** İki yollu ek ünlüsü: a / e */
const iki = (s: string) => (kalin(sonUnlu(s)) ? 'a' : 'e');
/** Dört yollu ek ünlüsü: ı / i / u / ü */
const dort = (s: string) => {
  const u = sonUnlu(s);
  if ('aıâ'.includes(u)) return 'ı';
  if ('ouû'.includes(u)) return 'u';
  if ('öü'.includes(u)) return 'ü';
  return 'i';
};
const sonHarf = (s: string) => kucukHarf(s.trim()).slice(-1);
const unluyleBiter = (s: string) => UNLULER.includes(sonHarf(s));
const sertleBiter = (s: string) => 'fstkçşhp'.includes(sonHarf(s));
/** "Merkez Mahallesi", "Liman Meydanı": iyelik ekli ad, ekten önce "n" alır */
const iyelikli = (s: string) => /\s/.test(s.trim()) && 'ıiuü'.includes(sonHarf(s));

/** Bulunma eki: Kemsköy'de, Merkez Mahallesi'nde, Liman'da */
export function bulunma(ad: string): string {
  const n = iyelikli(ad) ? 'n' : '';
  const d = !n && sertleBiter(ad) ? 't' : 'd';
  return `${ad}'${n}${d}${iki(ad)}`;
}

/** Ayrılma eki + ek fiil: Özdemir Ailesi'ndendir */
function ayrilmaEkFiil(ad: string, gecmis: boolean): string {
  const n = iyelikli(ad) ? 'n' : '';
  const d = !n && sertleBiter(ad) ? 't' : 'd';
  const govde = `${ad}'${n}${d}${iki(ad)}n`;
  return govde + ekFiilEki(govde, gecmis);
}

/** Tamlayan eki: Hatice Özdemir'in, Feriha'nın */
export function tamlayan(ad: string): string {
  return `${ad}'${unluyleBiter(ad) ? 'n' : ''}${dort(ad)}n`;
}

/** Ek fiil: -dır / -dı (özel ad değil, kesme işareti yok) */
function ekFiilEki(s: string, gecmis: boolean): string {
  const sert = sertleBiter(s);
  if (gecmis) return `${unluyleBiter(s) ? 'y' : ''}${sert ? 't' : 'd'}${dort(s)}`;
  return `${sert ? 't' : 'd'}${dort(s)}r`;
}
export const ekFiil = (s: string, gecmis = false) => s + ekFiilEki(s, gecmis);

/** "[ad: Kemal] Ercan" gibi yer tutucular cümleye girmez */
const temizAd = (s: string) => s.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

/** "A, B ve C" */
const liste = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ve ${l[l.length - 1]}`);

/** Meslek cümleye küçük harfle girer; içinde başka büyük harf (özel ad) varsa olduğu gibi */
function meslekYazisi(rol: string): string {
  const r = rol.trim();
  if (!r || /[,;()/]/.test(r) || !/[\p{L}]$/u.test(r)) return '';
  if (/\p{Lu}/u.test(r.slice(1))) return r;
  return kucukHarf(r.charAt(0)) + r.slice(1);
}

const KISI = new Set(['kisi', 'karakter']);
const canli = (i: Item) => !i.archived && !i.isProposal;
type Bag = { targetId?: string; type?: string; isProposal?: boolean };
const baglari = (i: Item): Bag[] => (Array.isArray(i.metadata?.relations) ? (i.metadata!.relations as Bag[]) : []);

/**
 * Künyeden kurulan giriş paragrafı. `deger(id)` künye alanını okur (Adı, Mahalle, Rol…).
 * Hiç cümle kurulamıyorsa boş döner.
 *
 * Örnek: "Ahmet Özdemir (1940–) Merkez Mahallesi'nde yaşar; emekli bakkaldır.
 * Hatice Özdemir'in eşi, Kadir Özdemir'in babasıdır; Özdemir Ailesi'ndendir."
 */
export function girisParagrafi(item: Item, allItems: Item[], deger: (id: string) => string, tamAdi = ''): string {
  const ad = temizAd(tamAdi || item.title);
  if (!ad) return '';
  const { yasam, yasamMetni } = yasamOku(bilinen(deger('dogumYili')), bilinen(deger('yasam')));
  const olmus = !!yasam && typeof yasam.bit === 'number' && !!yasamMetni && /[–—-]\s*\d/.test(yasamMetni);
  const cinsiyet = cinsiyetOku(deger('cinsiyet'));

  // 1. cümle: yer, iş
  const birinci: string[] = [];
  const mahalle = temizAd(bilinen(deger('region')));
  if (mahalle && !/[,;()/]/.test(mahalle)) birinci.push(`${bulunma(mahalle)} ${olmus ? 'yaşadı' : 'yaşar'}`);
  const meslek = meslekYazisi(bilinen(deger('profession')));
  if (meslek) birinci.push(ekFiil(meslek, olmus));
  const isYeri = temizAd(bilinen(deger('workplace')));
  if (isYeri && !/[,;()/]/.test(isYeri) && !/^(evi|kendi işi)$/i.test(isYeri)) birinci.push(`${bulunma(isYeri)} ${olmus ? 'çalıştı' : 'çalışır'}`);

  // 2. cümle: aile bağları (eşi, çocukları, anne-babası) ve ailesi
  const adi = (i: Item) => temizAd(i.title);
  const esAdlari = new Set(esleri(item, allItems).map(adi).filter(Boolean));
  const kunyeEsi = bilinen(deger('eşi'));
  if (kunyeEsi) {
    const kisiler = allItems.filter(i => canli(i) && KISI.has(i.type) && i.id !== item.id);
    for (const p of kunyeEsi.split(/\s*,\s*/).filter(Boolean)) {
      const h = adiCoz(p, kisiler);
      esAdlari.add(temizAd(h ? h.title : p));
    }
  }
  const cocuklar = allItems
    .filter(o => o.id !== item.id && canli(o) && KISI.has(o.type)
      && baglari(o).some(r => r?.type === 'ebeveyni' && r.targetId === item.id && !r.isProposal))
    .map(adi).filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr'));
  const ebeveynler = baglari(item)
    .filter(r => r?.type === 'ebeveyni' && r.targetId && !r.isProposal)
    .map(r => allItems.find(i => i.id === r.targetId))
    .filter((i): i is Item => !!i && canli(i) && KISI.has(i.type))
    .map(adi).filter(Boolean);

  const akrabalik: Array<[string, string]> = []; // [tamlayan, iyelikli ad]
  const esler = [...esAdlari].filter(Boolean);
  if (esler.length) akrabalik.push([tamlayan(liste(esler)), 'eşi']);
  if (cocuklar.length) akrabalik.push([tamlayan(liste(cocuklar)), cinsiyet === 'Erkek' ? 'babası' : cinsiyet === 'Kadın' ? 'annesi' : 'ebeveyni']);
  if (ebeveynler.length) akrabalik.push([tamlayan(liste([...new Set(ebeveynler)])), cinsiyet === 'Erkek' ? 'oğlu' : cinsiyet === 'Kadın' ? 'kızı' : 'çocuğu']);

  const ikinci: string[] = [];
  if (akrabalik.length) {
    const parcalar = akrabalik.map(([t, a], n) => `${t} ${n === akrabalik.length - 1 ? ekFiil(a, olmus) : a}`);
    ikinci.push(parcalar.join(', '));
  }
  const aileHam = temizAd(bilinen(deger('aile')));
  if (aileHam && !/[,;()/]/.test(aileHam)) {
    const aile = adiCoz(aileHam, allItems.filter(i => canli(i) && i.type === 'aile'));
    const aileAdi = temizAd(aile ? aile.title : aileHam);
    ikinci.push(/\saile(si)?$/i.test(aileAdi) || /ailesi$/i.test(aileAdi)
      ? ayrilmaEkFiil(aileAdi, olmus)
      : `${aileAdi} ailesinden${ekFiilEki('ailesinden', olmus)}`);
  }

  if (!birinci.length && !ikinci.length) return '';
  const ozne = `${ad}${yasamMetni ? ` (${yasamMetni})` : ''}`;
  const cumleler: string[] = [];
  if (birinci.length) cumleler.push(`${ozne} ${birinci.join('; ')}.`);
  if (ikinci.length) {
    const c = ikinci.join('; ');
    cumleler.push(birinci.length ? `${c.charAt(0).toLocaleUpperCase('tr')}${c.slice(1)}.` : `${ozne} ${c}.`);
  }
  return cumleler.join(' ');
}

/**
 * Profil düzeninin kısa bilgi satırları: doğum, mahalle, meslek, aile (yalnız dolu olanlar).
 */
export function profilSatirlari(deger: (id: string) => string): KunyeSatiri[] {
  const { dogum, olum } = dogumOlum(deger('dogumYili'), deger('yasam'));
  const l: KunyeSatiri[] = [
    { id: 'dogum', label: 'Doğum', value: dogum },
    { id: 'olum', label: 'Ölüm', value: olum },
    { id: 'region', label: 'Mahalle', value: deger('region') },
    { id: 'profession', label: 'Meslek', value: deger('profession') },
    { id: 'aile', label: 'Aile', value: deger('aile') }
  ];
  return l.filter(s => s.value.trim());
}
