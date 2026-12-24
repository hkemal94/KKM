import type { Item } from '../types';
import { VIKI_YAPILARI } from '../data/vikiYapilari';
import { DUZ_YAZI_NOKTALARI, EK_YAPI_ESLEMESI, EV_ORTAKLARI } from '../data/yerHaritaEslemeleri';
import { MAHALLE_ADI } from './haritaMaddesi';
import { haritaEvi } from './evdeOturanlar';
import { takmaAdlar } from './alanSablonu';

/**
 * Yer adları ↔ tek harita (2 Aralık 2026, KKM gezisi not 11).
 *
 * 1. Kişinin künyesindeki yer alanları (Evi, Çalıştığı yer, sahibi olduğu yerler) haritadaki yapıya bağlıysa
 *    "Haritada göster" (`kisiYerleri`).
 * 2. Haritada karşılığı olmayan yerler: maddesi olan kişilerin henüz haritada olmayan evleri (ev başına tek
 *    satır) ve künyede düz yazı kalan ama nokta alacak yerler (`noktaBekleyenler`). Yerini Kemal
 *    Harita → Düzenle'de seçer; nokta Düzenle taslağına girer.
 *
 * Saf iş: hiçbir şey yazmaz, yalnız okur.
 */

const canli = (i: Item) => !i.archived && !i.isProposal;
const kisiMi = (i: Item) => i.type === 'kisi' || i.type === 'karakter';
const profil = (i: Item, anahtar: string): string => {
  const v = (i.metadata?.profile as Record<string, unknown> | undefined)?.[anahtar];
  return typeof v === 'string' ? v.trim() : '';
};
type Bag = { targetId?: string; type?: string; isProposal?: boolean };
const baglar = (i: Item): Bag[] => (Array.isArray(i.metadata?.relations) ? (i.metadata!.relations as Bag[]) : [])
  .filter(r => r && typeof r.targetId === 'string' && !r.isProposal);
const kucuk = (s: string) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

/** "İskele Mahallesi", "iskele", "İskele" → yer_iskele (bilinmiyorsa null) */
export function mahalleKimligi(deger: unknown): string | null {
  if (typeof deger !== 'string' || !deger.trim()) return null;
  const s = kucuk(deger).replace(/\s*mahallesi$/, '');
  for (const [id, ad] of Object.entries(MAHALLE_ADI)) if (kucuk(ad) === s || id === s || id === `yer_${s}`) return id;
  return null;
}

/**
 * Maddenin tek haritadaki yapısı: üreteçteki viki bağı, maddedeki `haritaBinaId`, sonra ek eşleme
 * (`EK_YAPI_ESLEMESI`, ör. Küçükçetmi Çiftliği → kulüp evi). Yoksa null.
 */
export function maddeninYapisi(madde: Pick<Item, 'id' | 'metadata'>): string | null {
  const v = VIKI_YAPILARI.find(y => y.vikiId === madde.id);
  if (v) return v.id;
  const b = madde.metadata?.haritaBinaId;
  if (typeof b === 'string' && b) return b;
  return EK_YAPI_ESLEMESI[madde.id] ?? null;
}

/** Künyedeki yazıdan madde: parantez atılır, başlık ya da takma adla birebir (büyük küçük harf ayırmaz) */
export function yazidanMadde(yazi: string, items: Item[], disla?: string): Item | null {
  const s = kucuk(yazi.replace(/\s*\(.*\)\s*$/, ''));
  if (!s) return null;
  return items.find(i => canli(i) && i.id !== disla && !kisiMi(i)
    && (kucuk(i.title) === s || takmaAdlar(i).some(t => kucuk(t) === s))) ?? null;
}

// ---------------------------------------------------------------- evler

/** Ev bağı kuran yazılar: "ebeveyniyle", "ailesinin evinde", "aile evinde", "annesinin evi"… */
const EBEVEYN_EVI = /ebeveyn|ailesinin evi|aile evi|annesinin evi|babasının evi/;
const AYRI_EV = /ayrı/;

export interface EvGrubu {
  /** Kalıcı anahtar: tablodaki ev ya da en küçük kişi kimliği ("ev:…") */
  anahtar: string;
  kisiler: Item[];
  /** Haritadaki ev (kişilerden birinin `haritaEvi`'si; tek olmalı) */
  ev: string | null;
  mahalle: string | null;
}

/** Evi yazılı ya da haritada evi olan kişi */
const evBilgisiVar = (i: Item) => !!profil(i, 'evi') || !!haritaEvi(i);

/**
 * Kişileri evlere toplar. Aynı ev: tablodaki ortaklar (`EV_ORTAKLARI`); eşler (biri "ayrı" yazmadıkça);
 * Evi "ebeveyniyle" / "ailesinin evinde" yazan kişi ile ebeveyni. Yalnız evi yazılı ya da haritada evi olan
 * kişiler sayılır; haritada iki ayrı eve bağlı kişiler birleşmez.
 */
export function evGruplari(items: Item[]): EvGrubu[] {
  const kisiler = items.filter(i => canli(i) && kisiMi(i) && evBilgisiVar(i));
  const kim = new Map(kisiler.map(k => [k.id, k] as const));
  const ata = new Map<string, string>(kisiler.map(k => [k.id, k.id]));
  const kok = (id: string): string => { let x = id; while (ata.get(x) !== x) x = ata.get(x)!; return x; };
  const evi = new Map<string, string | null>(kisiler.map(k => [k.id, haritaEvi(k)]));
  const birlestir = (a: string, b: string) => {
    if (!kim.has(a) || !kim.has(b)) return;
    const ka = kok(a), kb = kok(b);
    if (ka === kb) return;
    const ea = evi.get(ka), eb = evi.get(kb);
    if (ea && eb && ea !== eb) return; // haritada iki ayrı ev
    const [ust, alt] = ka < kb ? [ka, kb] : [kb, ka];
    ata.set(alt, ust);
    evi.set(ust, ea || eb || null);
  };
  const tablo = new Map<string, string>();
  for (const [anahtar, liste] of Object.entries(EV_ORTAKLARI)) {
    for (const id of liste) tablo.set(id, anahtar);
    for (let n = 1; n < liste.length; n++) birlestir(liste[0], liste[n]);
  }
  for (const k of kisiler) {
    const ayri = AYRI_EV.test(kucuk(profil(k, 'evi')));
    for (const r of baglar(k)) {
      const o = kim.get(r.targetId!);
      if (!o) continue;
      if (r.type === 'eşi' && !ayri && !AYRI_EV.test(kucuk(profil(o, 'evi')))) birlestir(k.id, o.id);
      if (r.type === 'ebeveyni' && EBEVEYN_EVI.test(kucuk(profil(k, 'evi')))) birlestir(k.id, o.id);
    }
  }
  const gruplar = new Map<string, Item[]>();
  for (const k of kisiler) { const r = kok(k.id); gruplar.set(r, [...(gruplar.get(r) ?? []), k]); }
  return [...gruplar.entries()].map(([r, l]) => {
    l.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    const tabloAnahtari = l.map(k => tablo.get(k.id)).find(Boolean);
    const mahalle = l.map(k => mahalleKimligi(k.metadata?.region)).find(Boolean) ?? null;
    return { anahtar: `ev:${tabloAnahtari ?? [...l.map(k => k.id)].sort()[0]}`, kisiler: l, ev: evi.get(r) ?? null, mahalle };
  }).sort((a, b) => a.anahtar.localeCompare(b.anahtar));
}

// ---------------------------------------------------------------- kişi sayfası

export interface KisiYeri {
  /** Künyedeki alan: Evi, Çalıştığı yer, Sahibi olduğu yer */
  alan: 'evi' | 'workplace' | 'sahibi';
  /** Haritadaki yapı (odak) */
  yapi: string;
  /** Yerin maddesi (ev için yok) */
  maddeId?: string;
  baslik: string;
  /** Ev başka bir kişinin kaydındaki bağdan geldiyse (ör. ebeveyninin evi) */
  dolayli?: boolean;
}

/**
 * Kişinin haritadaki yerleri. Evi: kendi `haritaEvi`, yoksa aynı evdeki kişilerinki (`evGruplari`).
 * Çalıştığı yer: "çalışanı" bağı ya da künyedeki yazının maddesi. Sahibi olduğu yer: "sahibi" bağı.
 * Yalnız haritada yapısı olanlar döner.
 */
export function kisiYerleri(kisi: Item, items: Item[], gruplar?: EvGrubu[]): KisiYeri[] {
  if (!kisiMi(kisi)) return [];
  const out: KisiYeri[] = [];
  const kendi = haritaEvi(kisi);
  if (kendi) out.push({ alan: 'evi', yapi: kendi, baslik: 'Evi' });
  else {
    const g = (gruplar ?? evGruplari(items)).find(x => x.kisiler.some(k => k.id === kisi.id));
    if (g?.ev) out.push({ alan: 'evi', yapi: g.ev, baslik: 'Evi', dolayli: true });
  }
  const madde = new Map(items.filter(canli).map(i => [i.id, i] as const));
  const ekle = (alan: KisiYeri['alan'], m: Item | null | undefined) => {
    if (!m || out.some(o => o.alan === alan && o.maddeId === m.id)) return;
    const y = maddeninYapisi(m);
    if (y) out.push({ alan, yapi: y, maddeId: m.id, baslik: m.title });
  };
  for (const r of baglar(kisi)) if (r.type === 'çalışanı') ekle('workplace', madde.get(r.targetId!));
  const yazi = profil(kisi, 'workplace');
  if (yazi) ekle('workplace', yazidanMadde(yazi, items, kisi.id));
  for (const r of baglar(kisi)) if (r.type === 'sahibi') ekle('sahibi', madde.get(r.targetId!));
  return out;
}

// ---------------------------------------------------------------- nokta bekleyenler

export interface NoktaBekleyen {
  /** Taslaktaki noktanın anahtarı (kalıcı) */
  anahtar: string;
  tur: 'ev' | 'yer';
  /** Ekrandaki yazı: ev için "Ev", düz yazı yer için künyedeki yazı (ad konmaz) */
  baslik: string;
  /** Oturanlar ya da yerin geçtiği künye */
  kisiler: Array<{ id: string; ad: string }>;
  mahalle: string | null;
  /** Künyedeki ipucu (evin yazısı) */
  ipucu: string;
  /** Yakınındaki yapı (künyede adı geçen ve haritada olan yer; "Yerini seç" oraya uçar) */
  yakin: string | null;
}

/** Yazıda adı geçen, haritada yapısı olan madde (ör. "Küçükçetmi Çiftliği'nde, kulüp evinin yanında") */
function yakinYapi(yazi: string, items: Item[]): string | null {
  const s = kucuk(yazi);
  if (!s) return null;
  const adaylar = items.filter(i => canli(i) && !kisiMi(i) && i.title.length >= 5 && s.includes(kucuk(i.title)))
    .sort((a, b) => b.title.length - a.title.length);
  for (const m of adaylar) { const y = maddeninYapisi(m); if (y) return y; }
  return null;
}

/**
 * Haritada karşılığı olmayan yerler: evi yazılı ama haritada evi olmayan kişilerin evleri (ev başına tek satır,
 * oturanlar altında) ve `DUZ_YAZI_NOKTALARI`. "Adada oturmaz" yazan kişiler dışarıda.
 */
export function noktaBekleyenler(items: Item[], gruplar?: EvGrubu[]): NoktaBekleyen[] {
  const evler = (gruplar ?? evGruplari(items))
    .filter(g => !g.ev && !g.kisiler.some(k => /adada oturmaz/.test(kucuk(String(k.metadata?.region ?? '')))))
    .map((g): NoktaBekleyen => {
      const ipucu = g.kisiler.map(k => profil(k, 'evi')).find(Boolean) ?? '';
      return {
        anahtar: g.anahtar, tur: 'ev', baslik: 'Ev',
        kisiler: g.kisiler.map(k => ({ id: k.id, ad: k.title })),
        mahalle: g.mahalle, ipucu,
        yakin: g.kisiler.map(k => yakinYapi(profil(k, 'evi'), items)).find(Boolean) ?? null
      };
    });
  const yerler = DUZ_YAZI_NOKTALARI.flatMap((d): NoktaBekleyen[] => {
    const k = items.find(i => i.id === d.kisiId && canli(i));
    const yazi = k ? profil(k, d.alan) : '';
    if (!k || !yazi) return [];
    return [{ anahtar: d.anahtar, tur: 'yer', baslik: yazi, kisiler: [{ id: k.id, ad: k.title }], mahalle: d.mahalle, ipucu: '', yakin: null }];
  });
  const mahalleSirasi = (m: string | null) => (m ? Object.keys(MAHALLE_ADI).indexOf(m) : 99);
  return [...evler, ...yerler].sort((a, b) => mahalleSirasi(a.mahalle) - mahalleSirasi(b.mahalle)
    || a.tur.localeCompare(b.tur) || (a.kisiler[0]?.ad ?? '').localeCompare(b.kisiler[0]?.ad ?? '', 'tr'));
}
