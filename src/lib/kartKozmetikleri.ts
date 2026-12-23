import { DepoOkumaHatasi, dosyayiGetir } from './depoOkuma';
import { base64, base64Coz, github } from './oyunAyarlari';

/**
 * Düzada Cards Club'ın kozmetikleri ve ödülleri (8 Aralık, Kemal: "Elimizdeki bütün kart kozmetikleri
 * KKM'de dursun; hangilerinin ve kaçının oyuna konacağı KKM'den ayarlansın").
 *
 * Oyunun deposunda `src/oyun/kozmetikler.json` (oyunun belgesi 4.4). Oyunlar → Düzada Cards Club →
 * "Kozmetik ve ödüller" dosyayı canlı okur; Kemal öğeleri açıp kapatır, açılış yolunu seçer, masaya yeni
 * renk ekler; "Oyuna gönder" oyunun deposunda yeni dalda dosyayı günceller ve PR açar (Ayarlar sekmesindeki
 * kalıp, `lib/oyunAyarlari.ts`). Birleştiren Ajan Kolu. KKM kayıtlarına (Firestore) hiçbir şey yazılmaz.
 *
 * Kurallar oyunun denetimiyle aynı (`kart-oyunu/src/oyun/kozmetikKatalogu.ts` → `katalogHatalari`):
 * her grupta tek varsayılan (oyunda ve baştan açık), her grupta en az bir öğe oyunda, etkinlik sırası
 * 1–19, büyük pul sırası 1 ya da büyük tam sayı, etkinlik-N arkası yalnız N. etkinlikle. Masa rengi dışında
 * kimlikler kodla çizilen öğelere bağlı: yeni öğe eklenmez, kimlik değişmez.
 */

export const KOZMETIK_YOLU = 'src/oyun/kozmetikler.json';
/** Oyundaki kulüp etkinliklerinin sayısı (oyunun `src/oyun/etkinlik.ts`'i; 8 Aralık'ta 19) */
export const ETKINLIK_SAYISI = 19;

export type KozmetikGrubu = 'masaRengi' | 'masaDokusu' | 'kartOnu' | 'kartArkasi' | 'kazanma';
export const KOZMETIK_GRUPLARI: KozmetikGrubu[] = ['masaRengi', 'masaDokusu', 'kartOnu', 'kartArkasi', 'kazanma'];

export type Acilis = { tur: 'hep' } | { tur: 'etkinlik'; sira: number } | { tur: 'buyukPul'; sira: number };
export interface KozmetikOge { ad: string; oyunda: boolean; acilis: Acilis; varsayilan?: boolean; renk?: string }
export interface KozmetikGrup { ad: string; ogeler: Record<string, KozmetikOge> }
export interface KozmetikDosyasi { _aciklama?: string; gruplar: Record<KozmetikGrubu, KozmetikGrup> }

/** Cards Club'ın deposu: künyedeki depo kart-oyunu ise o; depo yoksa ad "Cards Club" ise bilinen depo */
export function kartDeposuBul(depo: string, ad: string): string {
  if (/kart-?oyunu/i.test(depo)) return depo;
  return !depo && /cards\s*club/i.test(ad) ? 'hkemal94/kart-oyunu' : '';
}

/** Depodaki dosyayı okur; dosya yoksa (oyunun PR'ı birleşmeden) `yok` döner, çökmez */
export async function kozmetikOku(depo: string): Promise<{ dosya: KozmetikDosyasi; ham: string } | 'yok'> {
  let ham: string;
  try { ham = await (await dosyayiGetir(depo, KOZMETIK_YOLU)).text(); }
  catch (e) {
    if (e instanceof DepoOkumaHatasi && e.sorun === 'dosya-yok') return 'yok';
    throw e;
  }
  const dosya = JSON.parse(ham) as KozmetikDosyasi;
  if (!dosya || typeof dosya.gruplar !== 'object' || dosya.gruplar === null) throw new Error('Kozmetik dosyası tanınmadı');
  return { dosya, ham };
}

export const kopyala = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** Açılışın okunuşu: "Baştan açık", "3. etkinlik", "2. büyük pul" */
export function acilisYazisi(a: Acilis | undefined): string {
  if (!a) return 'açılış yok';
  if (a.tur === 'hep') return 'Baştan açık';
  if (a.tur === 'etkinlik') return `${a.sira}. etkinlik`;
  if (a.tur === 'buyukPul') return `${a.sira}. büyük pul`;
  return 'bilinmeyen açılış';
}

/** Gruptaki öğeler dosyadaki sırayla */
export const grupOgeleri = (d: KozmetikDosyasi, g: KozmetikGrubu): Array<[string, KozmetikOge]> =>
  Object.entries(d.gruplar?.[g]?.ogeler || {});

/** Grupta kaç öğe oyunda / kaç öğe var */
export function oyundaSayaci(d: KozmetikDosyasi, g: KozmetikGrubu): { oyunda: number; toplam: number } {
  const l = grupOgeleri(d, g);
  return { oyunda: l.filter(([, o]) => o.oyunda).length, toplam: l.length };
}

const tamSayi = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/**
 * Kural denetimi; boş liste = gönderilebilir. `okunan` depodan okunan dosya: masa rengi dışındaki
 * gruplarda kimlikler onunla aynı kalmalı (yeni öğe yok, kimlik değişmez).
 */
export function kozmetikDenetle(d: KozmetikDosyasi, okunan: KozmetikDosyasi): string[] {
  const h: string[] = [];
  for (const g of KOZMETIK_GRUPLARI) {
    const grup = d.gruplar?.[g];
    const grupAdi = grup?.ad || okunan.gruplar?.[g]?.ad || g;
    if (!grup || typeof grup.ogeler !== 'object') { h.push(`${grupAdi}: grup dosyada yok`); continue; }
    const ogeler = Object.entries(grup.ogeler);
    let varsayilan = 0;
    for (const [id, o] of ogeler) {
      const yer = `${grupAdi} · ${o.ad || id}`;
      if (!o.ad?.trim()) h.push(`${grupAdi} · ${id}: adı boş`);
      const a = o.acilis;
      if (a?.tur === 'etkinlik') {
        if (!tamSayi(a.sira) || a.sira < 1 || a.sira > ETKINLIK_SAYISI) h.push(`${yer}: etkinlik sırası 1 ile ${ETKINLIK_SAYISI} arasında olmalı`);
      } else if (a?.tur === 'buyukPul') {
        if (!tamSayi(a.sira) || a.sira < 1) h.push(`${yer}: büyük pul sırası 1 ya da büyük tam sayı olmalı`);
      } else if (a?.tur !== 'hep') h.push(`${yer}: açılış seçilmemiş`);
      if (o.varsayilan) {
        varsayilan++;
        if (!o.oyunda) h.push(`${yer}: varsayılan öğe oyunda olmalı`);
        if (a?.tur !== 'hep') h.push(`${yer}: varsayılan öğe baştan açık olmalı`);
      }
      if (g === 'masaRengi') {
        if (!/^#[0-9a-fA-F]{6}$/.test(o.renk || '')) h.push(`${yer}: renk #rrggbb olmalı`);
      } else if (g === 'kartArkasi') {
        const e = /^etkinlik-(\d+)$/.exec(id);
        if (e && (a?.tur !== 'etkinlik' || a.sira !== Number(e[1]))) h.push(`${yer}: yalnız ${e[1]}. etkinlikle açılır`);
      }
    }
    if (varsayilan !== 1) h.push(`${grupAdi}: tam bir varsayılan öğe olmalı (${varsayilan} var)`);
    if (!ogeler.some(([, o]) => o.oyunda)) h.push(`${grupAdi}: en az bir öğe oyunda olmalı`);
    if (g !== 'masaRengi') {
      const eskiler = Object.keys(okunan.gruplar?.[g]?.ogeler || {});
      const yeniler = Object.keys(grup.ogeler);
      if (yeniler.some(id => !eskiler.includes(id)) || eskiler.some(id => !yeniler.includes(id)))
        h.push(`${grupAdi}: öğe eklenemez, çıkarılamaz (yeni çizim ajansa iş)`);
    }
  }
  return h;
}

export interface DegisiklikSatiri { grup: string; oge: string; alan: string; eski: string; yeni: string }

/** Okunan dosya ile taslak arasındaki farklar (eski → yeni); sıra: grup, öğe */
export function kozmetikDegisiklikleri(eski: KozmetikDosyasi, yeni: KozmetikDosyasi): DegisiklikSatiri[] {
  const l: DegisiklikSatiri[] = [];
  for (const g of KOZMETIK_GRUPLARI) {
    const grupAdi = yeni.gruplar?.[g]?.ad || eski.gruplar?.[g]?.ad || g;
    const eo = eski.gruplar?.[g]?.ogeler || {};
    const yo = yeni.gruplar?.[g]?.ogeler || {};
    for (const [id, y] of Object.entries(yo)) {
      const e = eo[id];
      if (!e) {
        l.push({ grup: grupAdi, oge: y.ad, alan: 'Yeni öğe', eski: 'yok', yeni: [y.renk, y.oyunda ? 'oyunda' : 'oyunda değil', acilisYazisi(y.acilis)].filter(Boolean).join(' · ') });
        continue;
      }
      if (e.oyunda !== y.oyunda) l.push({ grup: grupAdi, oge: y.ad, alan: 'Oyunda', eski: e.oyunda ? 'evet' : 'hayır', yeni: y.oyunda ? 'evet' : 'hayır' });
      if (acilisYazisi(e.acilis) !== acilisYazisi(y.acilis)) l.push({ grup: grupAdi, oge: y.ad, alan: 'Açılış', eski: acilisYazisi(e.acilis), yeni: acilisYazisi(y.acilis) });
      if (!!e.varsayilan !== !!y.varsayilan) l.push({ grup: grupAdi, oge: y.ad, alan: 'Varsayılan', eski: e.varsayilan ? 'evet' : 'hayır', yeni: y.varsayilan ? 'evet' : 'hayır' });
      if ((e.renk || '').toLowerCase() !== (y.renk || '').toLowerCase()) l.push({ grup: grupAdi, oge: y.ad, alan: 'Renk', eski: e.renk || 'yok', yeni: y.renk || 'yok' });
      if (e.ad !== y.ad) l.push({ grup: grupAdi, oge: y.ad, alan: 'Ad', eski: e.ad, yeni: y.ad });
    }
    for (const [id, e] of Object.entries(eo)) if (!yo[id]) l.push({ grup: grupAdi, oge: e.ad, alan: 'Çıkarıldı', eski: 'var', yeni: 'yok' });
  }
  return l;
}

/** Ödül tablosu: etkinlik 1–19 ve büyük pul 1..en büyük sıra; her sırada açılan öğeler (açılış alanından türetilir) */
export interface OdulOgesi { grup: KozmetikGrubu; grupAdi: string; id: string; ad: string; oyunda: boolean; renk?: string }
export function odulTablosu(d: KozmetikDosyasi): { etkinlik: OdulOgesi[][]; buyukPul: OdulOgesi[][] } {
  const etkinlik: OdulOgesi[][] = Array.from({ length: ETKINLIK_SAYISI }, () => []);
  const buyukPul: OdulOgesi[][] = [];
  for (const g of KOZMETIK_GRUPLARI) {
    const grupAdi = d.gruplar?.[g]?.ad || g;
    for (const [id, o] of grupOgeleri(d, g)) {
      const oge: OdulOgesi = { grup: g, grupAdi, id, ad: o.ad, oyunda: o.oyunda, ...(o.renk ? { renk: o.renk } : {}) };
      const a = o.acilis;
      if (a?.tur === 'etkinlik' && tamSayi(a.sira) && a.sira >= 1 && a.sira <= ETKINLIK_SAYISI) etkinlik[a.sira - 1].push(oge);
      if (a?.tur === 'buyukPul' && tamSayi(a.sira) && a.sira >= 1 && a.sira <= 999) {
        while (buyukPul.length < a.sira) buyukPul.push([]);
        buyukPul[a.sira - 1].push(oge);
      }
    }
  }
  return { etkinlik, buyukPul };
}

const HARF: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Yeni masa renginin kimliği addan: küçük harf, Türkçe harfler sadeleşir, boşluk "-"; varsa sonuna -2, -3 */
export function renkKimligi(ad: string, mevcut: string[]): string {
  const kok = ad.toLocaleLowerCase('tr').split('').map(c => HARF[c] ?? c).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'renk';
  let id = kok;
  for (let n = 2; mevcut.includes(id); n++) id = `${kok}-${n}`;
  return id;
}

/** Masa rengine yeni renk (oyunda, baştan açık); dosyanın kopyasını döner */
export function renkEkle(d: KozmetikDosyasi, ad: string, renk: string): KozmetikDosyasi {
  const k = kopyala(d);
  const grup = k.gruplar.masaRengi;
  const id = renkKimligi(ad, Object.keys(grup.ogeler));
  grup.ogeler[id] = { ad: ad.trim(), oyunda: true, acilis: { tur: 'hep' }, renk: renk.toLowerCase() };
  return k;
}

/** Grubun varsayılanını bu öğe yapar (öbürlerinden işaret kalkar) */
export function varsayilanYap(d: KozmetikDosyasi, g: KozmetikGrubu, id: string): KozmetikDosyasi {
  const k = kopyala(d);
  for (const [oid, o] of Object.entries(k.gruplar[g].ogeler)) {
    if (oid === id) o.varsayilan = true;
    else delete o.varsayilan;
  }
  return k;
}

/** Dosyanın yeni metni: oyunun deposundaki biçim (2 boşluk girinti) */
export const kozmetikMetin = (d: KozmetikDosyasi) => JSON.stringify(d, null, 2) + '\n';

/** Yeni dalda dosyayı günceller, PR açar; PR adresini döner. Okunduktan sonra depoda değiştiyse durur. */
export async function kozmetikGonder(anahtar: string, depo: string, okunanHam: string, yeni: KozmetikDosyasi, satirlar: DegisiklikSatiri[]): Promise<string> {
  const bilgi = await github<{ default_branch: string }>(anahtar, `/repos/${depo}`);
  const ana = bilgi.default_branch;
  const dosya = await github<{ sha: string; content: string }>(anahtar, `/repos/${depo}/contents/${KOZMETIK_YOLU}?ref=${encodeURIComponent(ana)}`);
  if (base64Coz(dosya.content).replace(/\r\n/g, '\n').trim() !== okunanHam.replace(/\r\n/g, '\n').trim())
    throw new Error('Kozmetik dosyası sen okuduktan sonra depoda değişmiş. Yenile, sonra yeniden dene.');
  const ref = await github<{ object: { sha: string } }>(anahtar, `/repos/${depo}/git/ref/heads/${encodeURIComponent(ana)}`);
  const z = new Date();
  const iki = (n: number) => String(n).padStart(2, '0');
  // Oyunun kuralı: her değişiklik ajans/<konu> dalında
  const dal = `ajans/kkm-kozmetik-${z.getFullYear()}${iki(z.getMonth() + 1)}${iki(z.getDate())}-${iki(z.getHours())}${iki(z.getMinutes())}${iki(z.getSeconds())}`;
  await github(anahtar, `/repos/${depo}/git/refs`, { method: 'POST', govde: { ref: `refs/heads/${dal}`, sha: ref.object.sha } });
  const ozet = satirlar.length === 1 ? `${satirlar[0].oge}: ${satirlar[0].alan.toLocaleLowerCase('tr')} ${satirlar[0].eski} → ${satirlar[0].yeni}` : `${satirlar.length} değişiklik`;
  await github(anahtar, `/repos/${depo}/contents/${KOZMETIK_YOLU}`, {
    method: 'PUT',
    govde: { message: `Kozmetikler (KKM): ${ozet}`.slice(0, 200), content: base64(kozmetikMetin(yeni)), sha: dosya.sha, branch: dal },
  });
  const hucre = (s: string) => s.replace(/\|/g, '/');
  const govde = [
    '## Ne istendi',
    '',
    'KKM → Oyunlar → Düzada Cards Club → **Kozmetik ve ödüller** üzerinden Kemal değiştirdi. Yalnız `src/oyun/kozmetikler.json` değişti.',
    '',
    '## Ne değişti',
    '',
    '| Grup | Öğe | Alan | Eski | Yeni |',
    '|---|---|---|---|---|',
    ...satirlar.map(s => `| ${hucre(s.grup)} | ${hucre(s.oge)} | ${s.alan} | ${hucre(s.eski)} | **${hucre(s.yeni)}** |`),
    '',
    '## Denendi / denenmedi',
    '',
    '- KKM göndermeden önce dosyayı oyunun kurallarıyla denetledi (tek varsayılan, en az bir öğe oyunda, etkinlik ve büyük pul sıraları, etkinlik arkaları).',
    '- Oyunun kendi denetimi bu PR\'ın derlemesinde çalışır; sorun varsa derleme durur, oyun yayına çıkmaz.',
    '- Oyunda denenmedi. Yol haritası notu gerekiyorsa oyun ekibi ekler.',
    '',
    'Birleştirince oyun bu kozmetiklerle yeniden kurulur.',
  ].join('\n');
  const pr = await github<{ html_url: string }>(anahtar, `/repos/${depo}/pulls`, {
    method: 'POST',
    govde: { title: `Kozmetikler: ${ozet}`.slice(0, 120), head: dal, base: ana, body: govde },
  });
  return pr.html_url;
}
