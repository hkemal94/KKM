import type { Item } from '../types';
import { parseKunye } from '../components/wiki/kunyeParser';
import { bilinenOyunAdresi, depoAdi, oyunAdresi } from './depoBelgesi';
import { mahalleHaritaKimligi } from './mahalleHaritasi';
import { takmaAdlar } from './alanSablonu';

/**
 * Yaşayan harita (16 Kasım, Kemal öne aldı; 18 Kasım kararları): haritada bir
 * yapıya dokununca küçük kart açılır: ad, görsel, vikideki maddenin kısa girişi,
 * "Vikide aç". Yalnız okuma: kayda, Firestore'a hiçbir şey yazılmaz.
 *
 * ESLEME: yapı kimliği → viki maddesi (ajansın eşleme listesi ve Kemal'in
 * kararları). Tek harita (`TekHarita.tsx`) ve Düzenle modu okur; kartın kısa
 * girişi `kisaGiris`. Kimlik uyuşmazlıkları okurken eşlenir; kayıtlara
 * yazılmaz (Kemal, 18 Kasım). Rakım kartta gösterilmez.
 */

export type KartEslemesi = {
  /** Kartın açtığı viki maddesi; yoksa kart yalnız ad ve boş görsel yeriyle açılır */
  madde?: string;
  /** Kartta ikinci bağlantı olarak görünen maddeler */
  ikinci?: string[];
  /** Maddesi olmayan yapının adı (haritadaki / künyedeki adı; uydurulmaz) */
  ad?: string;
  /** Dokunma yarıçapı (metre; eski 3B haritadan kaldı, eşleme listesiyle uyum için) */
  yaricap?: number;
  /** Haritada mahallesi olmayan kıyı yapısının (iskele, mendirek) mahallesi: kartın alt satırı */
  mahalle?: string;
  /**
   * Maddesi olmayan yapının kart görseli (6 Aralık, Kemal: "yaşayan harita için çizilen görseller
   * haritaya girsin"): sitedeki viki klasöründe (`/viki/…`) bir dosya. Maddesi olan yapıda görsel
   * maddeden gelir (`maddeGorseli`); bu alan yalnız madde görseli yoksa kullanılır. Kayda yazılmaz.
   */
  gorsel?: string;
};

/** Yapı kimliği → kart. Kaynak: oneriler/gece-18-11/yasayan-harita-esleme.md (ajans) */
export const ESLEME: Record<string, KartEslemesi> = {
  bina_imperial: { madde: 'kemskoy_hotel', yaricap: 70 },
  bina_fener: { madde: 'viki_mekan_fener' },
  bina_stad_tribun: { madde: 'viki_mekan_dirlik_stadi', yaricap: 90 },
  // 18 Kasım, Kemal: bina kulübe bağlanır, çiftlik ikinci bağlantı (künye: çiftlik evi kulüp evi)
  bina_surek: { madde: 'marka_1782600611254_j7gg5', ikinci: ['madde_1791396429330'] },
  bina_meyhane: { madde: 'viki_mekan_meyhane' },
  bina_liman_ofis: { madde: 'viki_mekan_liman_idare' },
  // Haritada türü "kafe"; Liman'daki adsız öbür kafeyle karıştırılmasın
  bina_liman_kafe: { madde: 'viki_mekan_liman_kafe' },
  bina_belediye: { madde: 'viki_mekan_belediye' },
  bina_pazar: { madde: 'mekan_pazar' },
  bina_okul: { madde: 'mekan_okul', yaricap: 45 },
  // 19 Kasım: haritadaki adı da karakol (eskiden "Dükkânlı Ev"); kartın adı vikiden gelir
  bina_apt1: { madde: 'mekan_1791406291488_7jtvw' },
  // 19 Kasım, Kemal: kahvehane haritada meydanın kuzeydoğu üçgeninde (aday B)
  bina_kahvehane: { madde: 'mekan_1791406291022_hotli' },
  kurucu_bina_mw1zb16h: { madde: 'mekan_1791406293719_6ki1i' },
  kurucu_bina_muzkrwr7: { madde: 'marka_dirlik' },
  // Eşleme listesinde çıkarım: künyedeki kooperatif fabrikası Çiftlik'te
  bina_zeytinyagi: { madde: 'madde_1794596168449_degzx', yaricap: 45 },
  // Ajansın 3B haritaya eklediği yapılar (ek_*): adları maddeyle birebir
  ek_balik_hali: { madde: 'mekan_1791406293152_5flp7' },
  ek_balik_lokantasi: { madde: 'mekan_1791406293432_jmrl9' },
  ek_eski_kilise: { madde: 'mekan_1791406292605_gha8n' },
  // 18 Kasım, Kemal: vikide maddesi yok; yalnız ad ve boş görsel yeri, "Vikide aç" yok.
  // Haritadaki kimliği yapi_fener_bekci_evi (5 Aralık; eski "bina_fener_evi" veride yoktu)
  yapi_fener_bekci_evi: { ad: 'Fener Evi' },
  // 5 Aralık, Kemal (yaşayan harita ilk adımı: Liman ve İskele). Eşleme listesi:
  // mesai/harita-ajani/yasayan-harita-eslesme-05-12.md (ajans)
  yapi_efendi_kuruyemis: { madde: 'madde_1791557701651' },
  yapi_iskele_mescidi: { madde: 'madde_1794596168679_jaq4c' },
  yapi_rum_mezarligi: { madde: 'mekan_1791406292869_vkdn7' },
  // İskele ve mendirekler: vikide maddesi yok; künyedeki cins adla açılır (özel ad Kemal'in).
  // Dondurmacı Kızlar'ın önündeki iskelenin adı da yalnız "İskele" (Kemal, 5 Aralık).
  iskele_dondurmaci: { ad: 'İskele', mahalle: 'yer_liman', gorsel: '/viki/harita-liman-dondurmaci-kizlar-iskelesi.jpg' },
  iskele_imperial: { ad: 'İskele', mahalle: 'yer_iskele', gorsel: '/viki/harita-iskele-otel-iskelesi.jpg' },
  iskele_eski_feribot: { ad: 'İskele', mahalle: 'yer_iskele', gorsel: '/viki/harita-iskele-eski-feribot-iskelesi.jpg' },
  iskele_su_sporlari: { ad: 'İskele', mahalle: 'yer_iskele', gorsel: '/viki/harita-iskele-su-sporlari-iskelesi.jpg' },
  mendirek_liman: { ad: 'Mendirek', mahalle: 'yer_liman' },
  mendirek_iskele: { ad: 'Mendirek', mahalle: 'yer_iskele' },
  // Liman'daki öbür kafe (adı Kemal, 23 Aralık) ve Kems Company'nin Kemsköy Caddesi'ndeki dükkânı (cins adla,
  // özel ad Kemal'in): vikide maddeleri yok. Dondurmacı Kızlar (bina_liman_kafe) ayrı yer.
  yapi_liman_kordonu_kafe: { ad: 'Kordon Kahvesi' },
  yapi_kems_dukkani: { ad: 'Kems Company dükkânı' },
  // 5 Aralık, Kemal (yaşayan harita ikinci adım: Merkez, Stadyum, Çiftlik). Eşleme listesi:
  // mesai/harita-ajani/yasayan-harita-eslesme-2-05-12.md (ajans). Bu dördünün haritada kendi
  // viki bağı da var; eşleme yedek (veri yeniden üretilip bağ düşerse kart yine açılır).
  yapi_merkez_camii: { madde: 'mekan_1791406290403_o0m2j' },
  yapi_merkez_postanesi: { madde: 'mekan_1791406291758_f8hzx' },
  yapi_saglik_ocagi: { madde: 'mekan_1791406292051_49pt1' },
  yapi_merkez_eczanesi: { madde: 'mekan_1791406292321_vti5e' },
  // Vikide maddesi yok: künyedeki cins adla açılır, "Vikide aç" görünmez (ad sonra Kemal'in).
  // Rum Mezarlığı (İskele) ayrı yer. Antik duvarlar Ada Tepesi'ni saran halka: yalnız duvar
  // hattına dokununca açılır (tepenin ortası boş kalır, kule ayrıca seçilir).
  // Görseller (6 Aralık): İllüstratör'ün gece turu çizimleri, yapay zekâ taslağı (public/viki/README.md)
  yapi_merkez_mezarligi: { ad: 'Mezarlık', gorsel: '/viki/harita-merkez-mezarlik.jpg' },
  yapi_gozetleme_kulesi: { ad: 'Yangın gözetleme kulesi', gorsel: '/viki/harita-ada-tepesi-yangin-gozetleme-kulesi.jpg' },
  yapi_antik_surlar: { ad: 'Antik yerleşim duvarları', gorsel: '/viki/harita-ada-tepesi-antik-yerlesim-duvarlari.jpg' },
  // 5 Aralık gece, Kemal ("öneri geçsin"): Merkez çarşısının künyedeki adsız esnafı. Ajansın önerisi:
  // mesai/harita-ajani/dirlik-kulup-ve-carsi-05-12.md (B). Vikide maddeleri yok.
  // Adlar (22 Aralık, Kemal): Derya Bakkal, Terzi Nebahat, Berber Sinan. 23 Aralık: Çınar Fırını, Çarşı Kasabı.
  // 6 Aralık, Kemal: çarşı çizimi yalnız Bakkal kartına
  ev_ara_merkez_81ccdf_sol_25: { ad: 'Derya Bakkal', gorsel: '/viki/harita-merkez-carsi-dukkanlari.jpg' },
  // 7 Aralık (Kemal: dört dükkânın yerini ajans önersin): ajansın önerisi 5 Aralık'taki yerleri korur.
  // Künye: terzi, kasap, berber "eczanenin yanında"; üçü eczanenin güneybatısındaki öbekte, terzi
  // eczaneye en yakını (yaklaşık 130 m), kasap 140 m, berber 165 m. Fırın künyede meydan çevresinde
  // (kahvehane, bakkal): 23 Aralık'ta (Kemal) meydanın kuzeybatı kenarına, elle düzendeki dükkâna taşındı; 270 m
  // kuzeydoğudaki eski yeri (ev_sokak_merkez_177458_sol_17) adsız kaldı.
  yapi_merkez_firini: { ad: 'Çınar Fırını', gorsel: '/viki/harita-merkez-firin.jpg' },
  ev_ara_merkez_bcc326_sag_121: { ad: 'Terzi Nebahat', gorsel: '/viki/harita-merkez-terzi.jpg' },
  ev_sokak_merkez_c7ab40_sol_122: { ad: 'Çarşı Kasabı', gorsel: '/viki/harita-merkez-kasap.jpg' },
  ev_sokak_merkez_631b4f_sag_19: { ad: 'Berber Sinan', gorsel: '/viki/harita-merkez-berber.jpg' }
};

/**
 * Oyunu olan mekânlar (5 Aralık gece, Kemal): kartta "Oyunu aç" düğmesi, oyun yeni sekmede açılır.
 * Mekân viki kimliğiyle, bulunamazsa adıyla eşlenir; oyun deposunun kısa adıyla (küçük harf).
 * Adres Oyunlar ekranının verisinden: oyun kartında (`oyun_tanitim`) bu depo yazılıysa ondan, yoksa
 * "Oyna" düğmesinin bilinen adresler tablosundan (`depoBelgesi.ts`). İkisinde de yoksa düğme çıkmaz.
 */
export const MEKAN_OYUNLARI: { madde: string; adlar: string[]; depolar: string[] }[] = [
  { madde: 'viki_mekan_liman_kafe', adlar: ['Dondurmacı Kızlar'], depolar: ['dondurmacikizlar', 'dondumacikizlar'] },
  { madde: 'viki_mekan_meyhane', adlar: ['Sade Meyhane'], depolar: ['dk-lite'] },
  { madde: 'viki_mekan_dirlik_stadi', adlar: ['Dirlik Stadı'], depolar: ['minigolf'] },
  // Oyunun kodu 8 Aralık'ta sıfırlandı; adresinde "Yapım aşamasında" sayfası açılır
  { madde: 'kemskoy_hotel', adlar: ['The Imperial Kemsköy', 'The Imperial Kemskoy'], depolar: ['theimperialkemskoy'] }
];

const adNormal = (s: string) => s.trim().toLocaleLowerCase('tr');

/** Kartın "Oyunu aç" düğmesi: oyunun adı ve adresi; mekânın oyunu yoksa ya da adresi bulunamazsa null */
export function mekaninOyunu(madde: Pick<Item, 'id' | 'title'>, items: Item[]): { ad: string; adres: string } | null {
  const satir = MEKAN_OYUNLARI.find(m => m.madde === madde.id)
    ?? MEKAN_OYUNLARI.find(m => m.adlar.some(a => adNormal(a) === adNormal(madde.title || '')));
  if (!satir) return null;
  const kisa = (depo: string) => (depoAdi(depo)?.split('/')[1] ?? '').toLowerCase();
  const kayit = items.find(i => i.type === 'oyun_tanitim' && !i.archived
    && satir.depolar.includes(kisa(String((i.metadata as { depo?: string } | undefined)?.depo || ''))));
  const m = (kayit?.metadata || {}) as { depo?: string; ad?: string };
  const adres = kayit ? oyunAdresi(String(m.depo)) : satir.depolar.map(bilinenOyunAdresi).find(Boolean) ?? null;
  if (!adres) return null;
  return { ad: kayit ? String(m.ad || '').trim() || kayit.title : '', adres };
}

/**
 * Yapı olmayan yerler (14 Aralık, Kemal: zirveler, Kuzey Plajı, Merkez Meydanı ve mahalleler de kart açar;
 * yollar açmaz). Yerlerin kendisi harita verisinden okunur (`components/harita/tek/yerler.ts`).
 * Verisinde adı olmayan yerin adı: künyedeki ad (uydurulmaz).
 */
export const YER_ADLARI: Record<string, string> = {
  // Künye: "Stadyum kıyısında kumlu-çakıllı plaj (Kuzey Plajı)"; haritada Stadyum Bağlantısı'nın kıyıya ulaştığı nokta
  kuzey_plaji_kiyi: 'Kuzey Plajı'
};

const yerKucuk = (s: string) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

/**
 * Yerin viki maddesi (yalnız okur). Sıra: verideki viki bağı (meydan); maddenin `haritaWikiId`'si
 * (Eksikler → "Kayda bağla"); mahallede vikinin mahalle eşlemesi (`mahalleHaritaKimligi`: kimlik, bölge
 * alanı ya da başlık); zirve, plaj ve meydanda başlığı ya da takma adı yerin adıyla birebir aynı madde.
 * Bulunamazsa undefined: kart yalnız adla açılır.
 */
export function yerMaddesi(
  yer: { id: string; ad: string; tur: string; vikiId: string | null },
  items: Item[]
): Item | undefined {
  const canli = items.filter(i => !i.archived && !i.isProposal);
  if (yer.vikiId) {
    const m = canli.find(i => i.id === yer.vikiId);
    if (m) return m;
  }
  const bagli = canli.find(i => i.id === yer.id || i.metadata?.haritaWikiId === yer.id);
  if (bagli) return bagli;
  if (yer.tur === 'mahalle') return canli.find(i => mahalleHaritaKimligi(i) === yer.id);
  const ad = yerKucuk(yer.ad);
  const kisiMi = (i: Item) => i.type === 'kisi' || i.type === 'karakter';
  return canli.find(i => !kisiMi(i) && yerKucuk(i.title || '') === ad)
    ?? canli.find(i => !kisiMi(i) && takmaAdlar(i).some(t => yerKucuk(t) === ad));
}

/** Haritada dokununca kart açan yapı: viki bağı, evinde oturan ya da eşleme tablosunda kaydı var */
export const kartAcar = (y: { id: string; vikiId: string | null; oturanli?: boolean }): boolean =>
  !!(y.vikiId || y.oturanli || ESLEME[y.id]);

/** Kartın açtığı madde: yapının kendi viki bağı, yoksa eşleme tablosundaki */
export const kartMaddesi = (yapiId: string, vikiId: string | null): string | undefined =>
  vikiId ?? ESLEME[yapiId]?.madde;

/**
 * Kartın görseli: önce maddenin görseli (çağıran verir), yoksa eşlemedeki görsel. Eşlemedeki yol yalnız
 * sitenin viki klasöründeyse kabul edilir.
 */
export const kartGorseliSec = (yapiId: string, maddeninGorseli: string | undefined): string | undefined => {
  if (maddeninGorseli) return maddeninGorseli;
  const g = ESLEME[yapiId]?.gorsel;
  return g && g.startsWith('/viki/') && !g.includes('..') ? g : undefined;
};

/** Rakım parçalarını çıkarır ("· 69 m rakım", "Rakım: 69 m") */
export const rakimsiz = (s: string): string => s
  .replace(/\s*[·,;-]?\s*\d[\d.,]*\s*m(?:etre)?\s+rakım(?:da|lı)?/giu, '')
  .replace(/\s*[·,;-]?\s*rakım(?:ı)?\s*:?\s*\d[\d.,]*\s*m(?:etre)?/giu, '')
  .replace(/\s{2,}/g, ' ')
  .trim();

/**
 * Maddenin kısa girişi: kendi metninin ilk paragrafı (rakımsız). Çok kısaysa
 * künyenin ilk satırı eklenir. Kart 3 satırla keser; burada da uzunluk sınırı var.
 */
export function kisaGiris(item: Item, enCok = 240): string {
  const k = parseKunye(item);
  const paragraf = (k.body.split(/\n\s*\n/).map(p => rakimsiz(p.replace(/\s*\n\s*/g, ' '))).find(Boolean)) ?? '';
  const alanlar = k.fields
    .filter(f => !/rakım/iu.test(f.label))
    .map(f => `${f.label}: ${rakimsiz(f.value)}`)
    .filter(s => !/:\s*$/.test(s));
  let metin = paragraf;
  if (metin.length < 80 && alanlar.length) metin = [metin, alanlar[0]].filter(Boolean).join(' · ');
  if (!metin && alanlar.length) metin = alanlar.slice(0, 2).join(' · ');
  return metin.length > enCok ? `${metin.slice(0, enCok - 1).trimEnd()}…` : metin;
}

/** "Bilinmiyor" ve rakım satırı kartta yer kaplamaz */
const bosDeger = (v: string) => !v.trim() || /^bilinmiyor\.?$/iu.test(v.trim());

/**
 * Kartın künye satırları (5 Aralık, Kemal: "künyeden 2–3 satır"): maddenin künye
 * alanlarından ilk `enCok` tanesi, "Etiket: değer" biçiminde. Rakım, Mahalle (alt satırda) ve boş /
 * "Bilinmiyor" alanlar atlanır. Hiçbir şey yazılmaz, yalnız mevcut metin okunur;
 * künyesi olmayan maddede liste boş döner (kart o zaman kısa girişi gösterir).
 */
export function kunyeSatirlari(item: Item, enCok = 3, uzunluk = 90): string[] {
  return parseKunye(item).fields
    // Mahalle kartın alt satırında zaten yazıyor
    .filter(f => !/rakım|^mahalle$/iu.test(f.label.trim()))
    .map(f => ({ label: f.label, value: rakimsiz(f.value) }))
    .filter(f => !bosDeger(f.value))
    .slice(0, enCok)
    .map(f => {
      const s = `${f.label}: ${f.value}`;
      return s.length > uzunluk ? `${s.slice(0, uzunluk - 1).trimEnd()}…` : s;
    });
}
