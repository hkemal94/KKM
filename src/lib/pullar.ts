import { base64Coz, GithubHatasi } from './oyunAyarlari';
import { ajansDosyasiOku } from './ajansOkuma';
import { ajansaDosyaYaz } from './tepsiAjansa';

/**
 * Ürünler → Pullar (15 Kasım, Kemal: "posta pulları bütün oyunlarımızın ödül
 * sistemi olsun"). Bütün oyunların pul kaydı ajansın gizli deposunda,
 * `kkm/pullar.json`; ortak standart ajansın `docs/pul-koleksiyonu.md`'si.
 *
 * - Her ay bir pul (`YYYY-AA`), her çeyrekte üç aylık pulun yanında büyük
 *   4. pul (`YYYY-Q1…Q4`): "3+1 pul serisi".
 * - Pulun durumu: tasarlanmadi · taslak · onayli. Kayıtta olmayan pul
 *   "tasarlanmadı" sayılır.
 * - Ajans yeni taslağı kayda yazar ve Onay bekleyenler'e düşürür; Kemal bu
 *   sayfada durumu ve Canva bağlantısını değiştirip "Kaydet"e basınca KKM
 *   yalnız o pulu yazar (dosyanın güncel hâlinin üstüne).
 * - Dosya yoksa hiçbir şey yazılmaz. KKM kayıtlarına hiçbir şey yazılmaz.
 *
 * Tur serisi (5 Aralık, Kemal: minigolfte "Her tur kendi pullarını versin"):
 * oyun satırında `"duzen": "tur"` ve `turlar: [{ id, ad }]` varsa o oyunun
 * pulları takvime bağlı değildir; her turun üç pulu (`<tur>-1…3`) ve büyük 4.
 * pulu (`<tur>-buyuk`) vardır. Öbür oyunlar ay düzeninde kalır. Dosyanın
 * `adaylar` alanında (oyun → anahtar → pul) seriye henüz bağlanmamış taslaklar
 * durur; sayfa yalnız gösterir, KKM bu alana yazmaz.
 */

export const PULLAR_YOLU = 'kkm/pullar.json';

export type PulTasarimDurumu = 'tasarlanmadi' | 'taslak' | 'onayli';
export const PUL_DURUMLARI: Array<{ id: PulTasarimDurumu; ad: string }> = [
  { id: 'tasarlanmadi', ad: 'Tasarlanmadı' },
  { id: 'taslak', ad: 'Taslak' },
  { id: 'onayli', ad: 'Onaylı' },
];

export interface PulKaydi {
  durum: PulTasarimDurumu;
  /** Küçük resim: tam adres ya da ajansın deposunda dosya yolu */
  gorsel?: string;
  canva?: string;
  /** Ayın görevi (yoksa oyunun kazanma koşulu geçer) */
  gorev?: string;
  /** Ajansın ya da Kemal'in notu (yalnız gösterilir; KKM bu alanı yazmaz) */
  not?: string;
  /** 480 px küçük kopya (7 Aralık; ajans üretir, gece-turu-gorseller dalında): küçük resimde önce bu */
  onizleme?: string;
  /** Kemal'in onayladığı an, ISO (KKM yazar; Onay panosu ve paneldeki "Onaylı") */
  onayTarihi?: string;
  /** Onay panosunda "Yeniden yap" (7 Aralık): durum taslak kalır, pul panodan düşer; ajans yeni taslağı koyunca kaldırır */
  /** Seri dışı kalıcı pul (8 Aralık, Kemal): silinmez, oyuna girmez; Pul Pazarı gibi yerlerde kullanılır */
  jenerik?: boolean;
  yeniden?: boolean;
  /** "Yeniden yap"a basıldığı an, ISO */
  yenidenTarihi?: string;
}

/** Küçük resimde önce 480 px önizleme, yoksa asıl görsel (1 MB üstü dosyalar küçükte boş görünüyordu, 7 Aralık) */
export const kucukResim = (p?: Pick<PulKaydi, 'onizleme' | 'gorsel'>) => p?.onizleme || p?.gorsel;

/** Pul düzeni: `ay` (her ay bir pul, çeyreğe büyük pul) ya da `tur` (her turun kendi 3+1 serisi) */
export type PulDuzeni = 'ay' | 'tur';
export interface PulTuru { id: string; ad: string }

export interface PulOyunu {
  id: string;
  ad: string;
  /** İlk aktif ay, "YYYY-AA"; yoksa içinde bulunulan yıl (yalnız ay düzeninde) */
  baslangic: string | null;
  kosul?: string;
  duzen: PulDuzeni;
  /** Tur düzeninde turlar, ekrandaki sırasıyla; ay düzeninde boş */
  turlar: PulTuru[];
}

export interface PullarDosyasi {
  guncellendi?: string;
  oyunlar: PulOyunu[];
  pullar: Record<string, Record<string, PulKaydi>>;
  /** Seriye henüz bağlanmamış taslaklar, oyun oyun (yalnız gösterilir) */
  adaylar: Record<string, Record<string, PulKaydi>>;
}

const AY_BICIMI = /^\d{4}-(0[1-9]|1[0-2])$/;
const CEYREK_BICIMI = /^\d{4}-Q[1-4]$/;
export const gecerliAnahtar = (a: string) => AY_BICIMI.test(a) || CEYREK_BICIMI.test(a);
const TUR_KIMLIGI = /^[a-z0-9][a-z0-9-]*$/;
const TUR_PULU = /^(.+)-(1|2|3|buyuk)$/;
/** Bir turun serisi: üç pul ve büyük 4. pul */
export const TUR_SERI_BOYU = 3;
export const turPullari = (turId: string) => [1, 2, 3].map(n => `${turId}-${n}`);
export const turBuyukPulu = (turId: string) => `${turId}-buyuk`;

/** Anahtar bu oyunun düzenine uyuyor mu (tur düzeninde yalnız listedeki turların pulları) */
export function oyunAnahtariGecerli(oyun: Pick<PulOyunu, 'duzen' | 'turlar'>, a: string): boolean {
  if (oyun.duzen !== 'tur') return gecerliAnahtar(a);
  const m = TUR_PULU.exec(a);
  return !!m && oyun.turlar.some(t => t.id === m[1]);
}

/** Büyük 4. pul mu: çeyreğin büyük pulu ya da turun büyük pulu */
export const buyukPulMu = (a: string) => CEYREK_BICIMI.test(a) || a.endsWith('-buyuk');
const durumMu = (d: unknown): d is PulTasarimDurumu => d === 'tasarlanmadi' || d === 'taslak' || d === 'onayli';
const metin = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

function pulCoz(v: unknown): PulKaydi | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const gorsel = metin(o.gorsel), canva = metin(o.canva), gorev = metin(o.gorev), not = metin(o.not);
  const onizleme = metin(o.onizleme), onayTarihi = metin(o.onayTarihi), yenidenTarihi = metin(o.yenidenTarihi);
  return {
    durum: durumMu(o.durum) ? o.durum : 'tasarlanmadi',
    ...(gorsel ? { gorsel } : {}), ...(canva ? { canva } : {}), ...(gorev ? { gorev } : {}), ...(not ? { not } : {}),
    ...(onizleme ? { onizleme } : {}), ...(onayTarihi ? { onayTarihi } : {}),
    ...(o.yeniden === true ? { yeniden: true } : {}), ...(o.jenerik === true ? { jenerik: true } : {}), ...(yenidenTarihi ? { yenidenTarihi } : {}),
  };
}

/** Dosyanın ham hâlinden ekranın okuduğu hâl (saf iş) */
export function pullariCoz(ham: string): PullarDosyasi {
  const j = JSON.parse(ham) as Record<string, unknown>;
  const oyunlar = (Array.isArray(j.oyunlar) ? j.oyunlar : [])
    .filter((o): o is Record<string, unknown> => !!o && typeof o === 'object' && typeof (o as { id?: unknown }).id === 'string')
    .map((o): PulOyunu => {
      const duzen: PulDuzeni = o.duzen === 'tur' ? 'tur' : 'ay';
      const turlar = duzen === 'tur' && Array.isArray(o.turlar)
        ? o.turlar
          .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object' && typeof (t as { id?: unknown }).id === 'string' && TUR_KIMLIGI.test((t as { id: string }).id))
          .map(t => ({ id: t.id as string, ad: metin(t.ad) || (t.id as string) }))
        : [];
      return {
        id: o.id as string,
        ad: metin(o.ad) || (o.id as string),
        baslangic: duzen === 'ay' && typeof o.baslangic === 'string' && AY_BICIMI.test(o.baslangic) ? o.baslangic : null,
        ...(metin(o.kosul) ? { kosul: metin(o.kosul) } : {}),
        duzen,
        turlar,
      };
    });
  const pullar: PullarDosyasi['pullar'] = {};
  const adaylar: PullarDosyasi['adaylar'] = {};
  const hamPullar = j.pullar && typeof j.pullar === 'object' ? j.pullar as Record<string, unknown> : {};
  const hamAdaylar = j.adaylar && typeof j.adaylar === 'object' ? j.adaylar as Record<string, unknown> : {};
  const nesne = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
  for (const o of oyunlar) {
    pullar[o.id] = {};
    for (const [a, v] of Object.entries(nesne(hamPullar[o.id]))) {
      const p = oyunAnahtariGecerli(o, a) ? pulCoz(v) : null;
      if (p) pullar[o.id][a] = p;
    }
    for (const [a, v] of Object.entries(nesne(hamAdaylar[o.id]))) {
      const p = a.trim() ? pulCoz(v) : null;
      if (p) (adaylar[o.id] ||= {})[a] = p;
    }
  }
  return { guncellendi: metin(j.guncellendi), oyunlar, pullar, adaylar };
}

/** Dosya yoksa null (sayfa "Pul kaydı henüz yok" der); başka hatada hata */
export async function pullariOku(anahtar: string): Promise<PullarDosyasi | null> {
  try {
    const d = await ajansDosyasiOku(anahtar, PULLAR_YOLU);
    return pullariCoz(base64Coz(d.content || ''));
  } catch (e) {
    if (e instanceof GithubHatasi && e.durum === 404) return null;
    throw e;
  }
}

/**
 * Tek pulu değiştirir; dosyanın geri kalanı (açıklama, öbür oyunlar, ajansın
 * eklediği alanlar) olduğu gibi kalır. Durum "tasarlanmadı" ve başka bilgi
 * yoksa pul kayıttan çıkar (kayıtta olmayan pul zaten tasarlanmadı sayılır).
 * Saf iş: girdi dosyanın güncel ham hâli.
 */
export function pulDegistir(ham: string, oyunId: string, anahtar: string, yeni: { durum: PulTasarimDurumu; canva: string }, zaman = new Date()): string {
  const j = JSON.parse(ham) as Record<string, unknown>;
  const pullar = (j.pullar && typeof j.pullar === 'object' ? { ...(j.pullar as Record<string, unknown>) } : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const oyun = { ...(pullar[oyunId] && typeof pullar[oyunId] === 'object' ? pullar[oyunId] : {}) };
  const eski = { ...(oyun[anahtar] && typeof oyun[anahtar] === 'object' ? oyun[anahtar] : {}) };
  const canva = yeni.canva.trim();
  const pul: Record<string, unknown> = { ...eski, durum: yeni.durum };
  if (canva) pul.canva = canva; else delete pul.canva;
  // 7 Aralık: panelden onaylanınca da onay anı yazılır (Onay panosundaki "Onaylananlar" listesi bunu okur)
  if (yeni.durum === 'onayli') {
    if (eski.durum !== 'onayli') pul.onayTarihi = zaman.toISOString();
    delete pul.yeniden; delete pul.yenidenTarihi;
  } else delete pul.onayTarihi;
  const bosMu = yeni.durum === 'tasarlanmadi' && Object.keys(pul).every(k => k === 'durum');
  if (bosMu) delete oyun[anahtar]; else oyun[anahtar] = pul;
  pullar[oyunId] = oyun;
  return `${JSON.stringify({ ...j, guncellendi: zaman.toISOString(), pullar }, null, 2)}\n`;
}

/** Kemal "Kaydet"e basınca: yalnız bu pul yazılır; dosya yoksa hiçbir şey yazılmaz */
export function pulKaydet(anahtar: string, oyun: PulOyunu, pulAnahtari: string, yeni: { durum: PulTasarimDurumu; canva: string }): Promise<string> {
  return ajansaDosyaYaz(anahtar, PULLAR_YOLU, ham => {
    if (ham === null) throw new Error('Pul kaydı henüz yok; bir şey yazılmadı');
    return pulDegistir(ham, oyun.id, pulAnahtari, yeni);
  }, `KKM pullar: ${oyun.ad} ${pulAnahtari} → ${yeni.durum}`, 'pul kaydı');
}

/** Oyun başına özet: sayılar yalnız kayıttan (tasarlandı = taslak + onaylı) */
export function pulOzeti(pullar: Record<string, PulKaydi> | undefined) {
  const l = Object.values(pullar || {});
  const taslak = l.filter(p => p.durum === 'taslak').length;
  const onayli = l.filter(p => p.durum === 'onayli').length;
  return { tasarlandi: taslak + onayli, onayli, bekliyor: taslak };
}

// ---------------------------------------------------------------- seri düzeni

export const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const iki = (n: number) => String(n).padStart(2, '0');

export interface SeriAyi { anahtar: string; yil: number; ay: number; /** oyun başlamadan önceki ay */ once: boolean; /** henüz gelmedi */ gelecek: boolean }
export interface SeriCeyregi { anahtar: string; yil: number; ceyrek: 1 | 2 | 3 | 4; aylar: [SeriAyi, SeriAyi, SeriAyi]; once: boolean; gelecek: boolean }
export interface SeriYili { yil: number; ceyrekler: SeriCeyregi[] }

/**
 * Oyunun pul düzeni: başlangıç yılından bugünün yılına kadar her yıl, her
 * yılda dört çeyrek. İleri yıl yalnız kayıtta o yıla ait bir pul varsa
 * görünür (19 Kasım, Kemal 2027'nin ilk çeyreğini onayladı; seri 2026'da
 * bittiği için ekranda yoktu). Saf iş.
 */
export function pulSerisi(baslangic: string | null, bugun = new Date(), kayitlar?: Record<string, PulKaydi>): SeriYili[] {
  const buYil = bugun.getFullYear();
  const buAy = `${buYil}-${iki(bugun.getMonth() + 1)}`;
  const ilk = baslangic || `${buYil}-01`;
  const ilkYil = Number(ilk.slice(0, 4));
  const sonYil = Math.max(ilkYil, buYil, sonKayitYili(kayitlar));
  const yillar: SeriYili[] = [];
  for (let yil = ilkYil; yil <= sonYil; yil++) {
    const ceyrekler = ([1, 2, 3, 4] as const).map(ceyrek => {
      const aylar = [0, 1, 2].map(i => {
        const ay = ceyrek * 3 - 2 + i;
        const anahtar = `${yil}-${iki(ay)}`;
        return { anahtar, yil, ay, once: anahtar < ilk, gelecek: anahtar > buAy };
      }) as [SeriAyi, SeriAyi, SeriAyi];
      return { anahtar: `${yil}-Q${ceyrek}`, yil, ceyrek, aylar, once: aylar.every(a => a.once), gelecek: aylar.some(a => a.gelecek) };
    });
    yillar.push({ yil, ceyrekler });
  }
  return yillar;
}

/** Kayıttaki en ileri pulun yılı (tasarlanmamış kayıt sayılmaz); kayıt yoksa 0 */
export function sonKayitYili(kayitlar?: Record<string, PulKaydi>): number {
  return Object.entries(kayitlar || {})
    .filter(([a, p]) => gecerliAnahtar(a) && p.durum !== 'tasarlanmadi')
    .reduce((en, [a]) => Math.max(en, Number(a.slice(0, 4))), 0);
}

/**
 * "Ocak 2026 · aylık pul" ya da "Ocak–Mart 2026 · büyük pul"; tur düzeninde
 * "Stadyum Turu · 1. pul" ya da "Stadyum Turu · büyük pul"
 */
export function pulAdi(anahtar: string, oyun?: Pick<PulOyunu, 'duzen' | 'turlar'>): string {
  if (oyun?.duzen === 'tur') {
    const m = TUR_PULU.exec(anahtar);
    const tur = m ? oyun.turlar.find(t => t.id === m[1]) : undefined;
    if (m && tur) return `${tur.ad} · ${m[2] === 'buyuk' ? 'büyük pul' : `${m[2]}. pul`}`;
    return anahtar;
  }
  if (!gecerliAnahtar(anahtar)) return anahtar;
  const yil = anahtar.slice(0, 4);
  if (CEYREK_BICIMI.test(anahtar)) {
    const c = Number(anahtar.slice(6));
    return `${AY_ADLARI[c * 3 - 3]}–${AY_ADLARI[c * 3 - 1]} ${yil} · büyük pul`;
  }
  return `${AY_ADLARI[Number(anahtar.slice(5, 7)) - 1]} ${yil} · aylık pul`;
}

/** Seriye bağlanmamış taslağın adı: eski takvim anahtarıysa hangi ay ya da çeyrekten geldiği */
export function adayAdi(anahtar: string): string {
  return gecerliAnahtar(anahtar) ? `Aday · eski ${pulAdi(anahtar).replace(' · aylık pul', '').replace(' · büyük pul', ' büyük pulu')} taslağı` : `Aday · ${anahtar}`;
}

// ---------------------------------------------------------------- oyun sayfasındaki özet

/**
 * Oyunun deposundan pul kaydındaki oyun kimliği (8 Aralık, Kemal: oyun sayfasının
 * durum özetinde pullar da görünsün). Depo adı küçük harfle; bulunmazsa null.
 */
const PUL_OYUNU_DEPOLARI: Record<string, string> = {
  'kart-oyunu': 'kart-oyunu',
  'dk-lite': 'dk-lite',
  dondurmacikizlar: 'dondurmaci-kizlar',
  dondumacikizlar: 'dondurmaci-kizlar',
  minigolf: 'minigolf',
  theimperialkemskoy: 'imperial',
};
export const pulOyunuKimligi = (depo: string): string | null =>
  PUL_OYUNU_DEPOLARI[(depo.trim().replace(/\.git$/, '').split('/').filter(Boolean).pop() || '').toLowerCase()] || null;

/**
 * Oyun sayfasındaki "Pullar" satırları (saf iş; sayılar yalnız kayıttan):
 *   tur düzeni: her tur için "Stadyum Turu: 4/4 onaylı" (taslak varsa "· 1 taslak"),
 *   ay düzeni: "Onaylı 12 · taslak 2" ve başlangıç ayı,
 *   ikisinde de seri dışı jenerik pullar ve seriye bağlanmamış adaylar.
 * Oyun kayıtta yoksa boş liste.
 */
export function pulDurumu(dosya: PullarDosyasi, oyunId: string): string[] {
  const oyun = dosya.oyunlar.find(o => o.id === oyunId);
  if (!oyun) return [];
  const kayit = dosya.pullar[oyunId] || {};
  const satirlar: string[] = [];
  const say = (anahtarlar: string[], durum: PulTasarimDurumu) => anahtarlar.filter(a => kayit[a]?.durum === durum).length;
  if (oyun.duzen === 'tur') {
    for (const t of oyun.turlar) {
      const hepsi = [...turPullari(t.id), turBuyukPulu(t.id)];
      const taslak = say(hepsi, 'taslak');
      satirlar.push(`${t.ad}: ${say(hepsi, 'onayli')}/${hepsi.length} onaylı${taslak ? ` · ${taslak} taslak` : ''}`);
    }
  } else {
    const o = pulOzeti(kayit);
    satirlar.push(o.tasarlandi ? `Onaylı ${o.onayli}${o.bekliyor ? ` · taslak ${o.bekliyor}` : ''}` : 'Henüz pul tasarlanmadı');
    if (oyun.baslangic) satirlar.push(`Başlangıç: ${AY_ADLARI[Number(oyun.baslangic.slice(5, 7)) - 1]} ${oyun.baslangic.slice(0, 4)}`);
  }
  const adaylar = Object.values(dosya.adaylar[oyunId] || {});
  const jenerik = adaylar.filter(p => p.jenerik).length;
  const bagsiz = adaylar.length - jenerik;
  if (jenerik) satirlar.push(`Jenerik pul (seri dışı): ${jenerik}`);
  if (bagsiz) satirlar.push(`Seriye bağlanmamış taslak: ${bagsiz}`);
  return satirlar;
}
