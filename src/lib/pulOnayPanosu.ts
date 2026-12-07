import {
  AY_ADLARI, PULLAR_YOLU, buyukPulMu, gecerliAnahtar, pulAdi,
  type PulKaydi, type PullarDosyasi, type PulOyunu,
} from './pullar';
import { ajansaDosyaYaz } from './tepsiAjansa';

/**
 * Pullar → Onay panosu (7 Aralık, Kemal; Ajan Kolu: "taslak pulları hızlı
 * onaylasın"). Durumu `taslak` olan pullar ızgarada; her kartta "Onayla" ve
 * "Yeniden yap". Kayıt yalnız düğmeyle değişir; yazılan yer ajansın
 * `kkm/pullar.json`'u (KKM kayıtlarına hiçbir şey yazılmaz).
 *
 * - Onayla: `durum: 'onayli'`, `onayTarihi` (ISO); `yeniden` alanları çıkar.
 * - Yeniden yap: `durum` taslak kalır, `yeniden: true` ve `yenidenTarihi`
 *   yazılır; pul panodan düşer, İllüstratör'e istek gider (bileşen yazar).
 * - Art arda basışlar birkaç saniye biriktirilip tek yazmada gider (yazma
 *   kotası kuralı); yazarken dosya yeniden okunur, yalnız hâlâ taslak olan
 *   pul değişir (arada başka yerden değişen pul atlanır).
 *
 * Bu dosyadaki işler saftır (bileşen ve test kullanır); tek yazma
 * `pulKararlariniYaz`.
 */

export type PulKarariTuru = 'onay' | 'yeniden';
export interface PulKarari { oyunId: string; anahtar: string; karar: PulKarariTuru }

/** Panodaki bir kart: hangi oyunun hangi pulu ve ekranda nasıl anılır */
export interface PanoPulu {
  oyun: PulOyunu;
  anahtar: string;
  kayit: PulKaydi;
  /** "Ekim 2028", "Ekim–Aralık 2028" ya da turun adı */
  baslik: string;
  /** Büyük (çeyrek ya da turun 4.) pul mu */
  buyuk: boolean;
  /** Tur düzeninde: turun adı, turun oyundaki sırası (1'den) ve pulun turdaki sırası (1–3; büyük pulda yok) */
  tur?: { ad: string; sira: number; pulSirasi?: number };
}

const TUR_PULU = /^(.+)-(1|2|3|buyuk)$/;
const CEYREK = /^\d{4}-Q[1-4]$/;

/** Kartın başlığı: ay düzeninde "Ekim 2028" ya da "Ekim–Aralık 2028"; tur düzeninde turun adı */
export function kisaPulAdi(anahtar: string, oyun: Pick<PulOyunu, 'duzen' | 'turlar'>): string {
  if (oyun.duzen === 'tur') {
    const m = TUR_PULU.exec(anahtar);
    return (m && oyun.turlar.find(t => t.id === m[1])?.ad) || anahtar;
  }
  if (!gecerliAnahtar(anahtar)) return anahtar;
  const yil = anahtar.slice(0, 4);
  if (CEYREK.test(anahtar)) {
    const c = Number(anahtar.slice(6));
    return `${AY_ADLARI[c * 3 - 3]}–${AY_ADLARI[c * 3 - 1]} ${yil}`;
  }
  return `${AY_ADLARI[Number(anahtar.slice(5, 7)) - 1]} ${yil}`;
}

function panoPulu(oyun: PulOyunu, anahtar: string, kayit: PulKaydi): PanoPulu {
  const p: PanoPulu = { oyun, anahtar, kayit, baslik: kisaPulAdi(anahtar, oyun), buyuk: buyukPulMu(anahtar) };
  if (oyun.duzen === 'tur') {
    const m = TUR_PULU.exec(anahtar);
    const sira = m ? oyun.turlar.findIndex(t => t.id === m[1]) : -1;
    if (m && sira >= 0) p.tur = { ad: oyun.turlar[sira].ad, sira: sira + 1, ...(m[2] === 'buyuk' ? {} : { pulSirasi: Number(m[2]) }) };
  }
  return p;
}

/** Tur düzeninde sıralama anahtarı: turun sırası, sonra 1–3 ve büyük pul */
function siraAnahtari(oyun: PulOyunu, anahtar: string): string {
  if (oyun.duzen !== 'tur') return anahtar;
  const m = TUR_PULU.exec(anahtar);
  const i = m ? oyun.turlar.findIndex(t => t.id === m[1]) : -1;
  return `${String(i < 0 ? 999 : i).padStart(3, '0')}-${m ? (m[2] === 'buyuk' ? '4' : m[2]) : anahtar}`;
}

/** Ay düzeninde çeyreğin büyük pulu, çeyreğin üç ayından sonra gelir */
function aySirasi(anahtar: string): string {
  if (!CEYREK.test(anahtar)) return `${anahtar}-0`;
  const c = Number(anahtar.slice(6));
  return `${anahtar.slice(0, 4)}-${String(c * 3).padStart(2, '0')}-1`;
}

/** Panodaki kartlar: yalnız `taslak` ve yeniden istenmemiş pullar; oyunlar dosyadaki sırasıyla, pullar takvim ya da tur sırasıyla (saf iş) */
export function onayPanosu(veri: Pick<PullarDosyasi, 'oyunlar' | 'pullar'>): PanoPulu[] {
  const l: PanoPulu[] = [];
  for (const o of veri.oyunlar) {
    const kayitlar = veri.pullar[o.id] || {};
    const anahtarlar = Object.keys(kayitlar)
      .filter(a => kayitlar[a].durum === 'taslak' && !kayitlar[a].yeniden)
      .sort((a, b) => {
        const x = o.duzen === 'tur' ? siraAnahtari(o, a) : aySirasi(a);
        const y = o.duzen === 'tur' ? siraAnahtari(o, b) : aySirasi(b);
        return x < y ? -1 : x > y ? 1 : 0;
      });
    for (const a of anahtarlar) l.push(panoPulu(o, a, kayitlar[a]));
  }
  return l;
}

/** Yeniden istenmiş, ajansın yeni taslağını bekleyen pullar (saf iş) */
export function yenidenBekleyenler(veri: Pick<PullarDosyasi, 'oyunlar' | 'pullar'>): PanoPulu[] {
  const l: PanoPulu[] = [];
  for (const o of veri.oyunlar) {
    for (const [a, k] of Object.entries(veri.pullar[o.id] || {})) if (k.durum === 'taslak' && k.yeniden) l.push(panoPulu(o, a, k));
  }
  return l;
}

/** Onaylanan pullar, onay anı olanlar, en yeni üstte (saf iş) */
export function onaylananlar(veri: Pick<PullarDosyasi, 'oyunlar' | 'pullar'>): PanoPulu[] {
  const l: PanoPulu[] = [];
  for (const o of veri.oyunlar) {
    for (const [a, k] of Object.entries(veri.pullar[o.id] || {})) if (k.durum === 'onayli' && k.onayTarihi) l.push(panoPulu(o, a, k));
  }
  return l.sort((x, y) => (x.kayit.onayTarihi! < y.kayit.onayTarihi! ? 1 : x.kayit.onayTarihi! > y.kayit.onayTarihi! ? -1 : 0));
}

const yerelGun = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
/** ISO an, bugünün (cihazın saatine göre) gününde mi */
export function bugunMu(iso: string | undefined, bugun = new Date()): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && yerelGun(d) === yerelGun(bugun);
}

/** Üstteki sayaç: kalan taslak, bugün onaylanan, yeniden istenen (saf iş; "bu oturumda" bileşenin sayacı) */
export function panoSayaci(veri: Pick<PullarDosyasi, 'oyunlar' | 'pullar'>, bugun = new Date()) {
  let kalan = 0, bugunOnaylanan = 0, yeniden = 0;
  for (const o of veri.oyunlar) {
    for (const k of Object.values(veri.pullar[o.id] || {})) {
      if (k.durum === 'taslak') { if (k.yeniden) yeniden++; else kalan++; }
      else if (k.durum === 'onayli' && bugunMu(k.onayTarihi, bugun)) bugunOnaylanan++;
    }
  }
  return { kalan, bugunOnaylanan, yeniden };
}

/** "7 Aralık 2026 14:05" (cihazın saatine göre) */
export function onayAni(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${AY_ADLARI[d.getMonth()]} ${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Onaylananların kopyalanabilir düz metni: her satırda oyun · pul · anahtar · onay anı · Canva bağlantısı (varsa) */
export function onaylananlarMetni(l: PanoPulu[]): string {
  return l.map(p => [p.oyun.ad, pulAdi(p.anahtar, p.oyun), p.anahtar, `onay ${onayAni(p.kayit.onayTarihi || '')}`, p.kayit.canva].filter(Boolean).join(' · ')).join('\n');
}

/** İllüstratör'e giden istek: "Pul yeniden yapılsın: <oyun> <anahtar>" ve pulun okunur adı */
export function yenidenIstekMetni(oyun: Pick<PulOyunu, 'ad' | 'duzen' | 'turlar'>, anahtar: string): string {
  return `Pul yeniden yapılsın: ${oyun.ad} ${anahtar} (${pulAdi(anahtar, oyun)}; Pullar → Onay panosu)`;
}
export const YENIDEN_AJANI = 'illustrator';

/** Ekranda hemen görünen hâl: kararı kayda uygular (dosyaya yazmaz; geri alınabilsin diye eski kaydı da döner) */
export function kararUygulaKayit(k: PulKaydi, karar: PulKarariTuru, zaman = new Date()): PulKaydi {
  const yeni: PulKaydi = { ...k };
  if (karar === 'onay') {
    yeni.durum = 'onayli'; yeni.onayTarihi = zaman.toISOString();
    delete yeni.yeniden; delete yeni.yenidenTarihi;
  } else {
    yeni.durum = 'taslak'; yeni.yeniden = true; yeni.yenidenTarihi = zaman.toISOString();
  }
  return yeni;
}

/**
 * Biriken kararları dosyanın güncel ham hâline uygular (saf iş). Yalnız hâlâ
 * `taslak` olan pul değişir; kayıtta olmayan ya da arada değişmiş pul atlanır.
 * Dosyanın geri kalanı olduğu gibi kalır.
 */
export function pulKararlariniUygula(ham: string, kararlar: PulKarari[], zaman = new Date()): { metin: string; uygulanan: PulKarari[]; atlanan: PulKarari[] } {
  const j = JSON.parse(ham) as Record<string, unknown>;
  const pullar = (j.pullar && typeof j.pullar === 'object' ? { ...(j.pullar as Record<string, unknown>) } : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const uygulanan: PulKarari[] = [], atlanan: PulKarari[] = [];
  const iso = zaman.toISOString();
  for (const k of kararlar) {
    const oyun = pullar[k.oyunId] && typeof pullar[k.oyunId] === 'object' ? { ...pullar[k.oyunId] } : null;
    const eski = oyun?.[k.anahtar];
    if (!oyun || !eski || typeof eski !== 'object' || eski.durum !== 'taslak') { atlanan.push(k); continue; }
    const pul: Record<string, unknown> = { ...eski };
    if (k.karar === 'onay') {
      pul.durum = 'onayli'; pul.onayTarihi = iso;
      delete pul.yeniden; delete pul.yenidenTarihi;
    } else {
      pul.yeniden = true; pul.yenidenTarihi = iso;
    }
    oyun[k.anahtar] = pul;
    pullar[k.oyunId] = oyun;
    uygulanan.push(k);
  }
  if (uygulanan.length === 0) return { metin: ham, uygulanan, atlanan };
  return { metin: `${JSON.stringify({ ...j, guncellendi: iso, pullar }, null, 2)}\n`, uygulanan, atlanan };
}

/** Biriken kararları tek yazmada gönderir; dosya yoksa hiçbir şey yazılmaz. Uygulanan ve atlananları döner. */
export async function pulKararlariniYaz(anahtar: string, kararlar: PulKarari[]): Promise<{ uygulanan: PulKarari[]; atlanan: PulKarari[] }> {
  let sonuc: { uygulanan: PulKarari[]; atlanan: PulKarari[] } = { uygulanan: [], atlanan: [] };
  const onay = kararlar.filter(k => k.karar === 'onay').length;
  const yeniden = kararlar.length - onay;
  const mesaj = `KKM pullar: Onay panosu (${[onay ? `${onay} onay` : '', yeniden ? `${yeniden} yeniden` : ''].filter(Boolean).join(', ')})`;
  await ajansaDosyaYaz(anahtar, PULLAR_YOLU, ham => {
    if (ham === null) throw new Error('Pul kaydı henüz yok; bir şey yazılmadı');
    const r = pulKararlariniUygula(ham, kararlar);
    sonuc = { uygulanan: r.uygulanan, atlanan: r.atlanan };
    if (r.uygulanan.length === 0) throw new Error('Pullar bu arada değişmiş; bir şey yazılmadı');
    return r.metin;
  }, mesaj, 'pul kaydı');
  return sonuc;
}
