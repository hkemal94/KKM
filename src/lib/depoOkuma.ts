import { anahtariOku, githubHataIletisi } from './oyunAyarlari';

/**
 * Depodan dosya okumanın tek yolu (23 Aralık, `gizli-depo-resim`; Kemal: oyun depoları ileride gizli olacak).
 *
 * Sıra: bu tarayıcıda GitHub anahtarı varsa anahtarla (depo gizli de olsa okunur); olmazsa ya da anahtar yoksa
 * herkese açık adresten (depo açık olduğu sürece çalışır); ikisi de olmazsa nedeni yazan `DepoOkumaHatasi`.
 *
 * - Anahtar yalnız api.github.com'a giden isteğin başlığındadır; adrese, iletiye, günlüğe yazılmaz.
 * - Saatlik sınır: tarayıcı değişmeyen dosyayı GitHub'a "değişti mi" diye sorar (ETag), "değişmedi" yanıtı sınırdan
 *   düşmez. Sınır dolunca açılış saatine kadar anahtarlı istek hiç yapılmaz.
 * - 404 geldiyse dosya mı yok, depo mu görünmüyor diye bir kez bakılır; sonuç oturum boyunca hatırlanır.
 */

export type OkumaSorunu = 'dosya-yok' | 'anahtar-yok' | 'depo-gorunmuyor' | 'anahtar-gecersiz' | 'sinir' | 'ag' | 'diger';
export class DepoOkumaHatasi extends Error {
  constructor(public sorun: OkumaSorunu, mesaj: string) { super(mesaj); this.name = 'DepoOkumaHatasi'; }
}

/** Ajansın deposu hep gizli; açık adresi denenmez */
const HEP_GIZLI = 'hkemal94/kems-ajans';
/** KKM'nin deposu hep açık; dosyaları doğrudan gösterilir */
const HEP_ACIK = 'hkemal94/kkm';

/** Dosyanın herkese açık adresi. Aynı zamanda KKM içinde dosyanın kimliği: gösteren ekran bunu anahtarlı okumaya çevirir */
export const hamAdres = (depo: string, yol: string) => `https://raw.githubusercontent.com/${depo}/HEAD/${yol}`;

const coz = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
export interface DepoDosyasi { depo: string; dal: string; yol: string }
/** Açık adresten depo, dal ve yol; başka bir adresse null */
export function adrestenDosya(adres: string): DepoDosyasi | null {
  const m = adres.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\/([^?#]+)/);
  return m ? { depo: m[1], dal: coz(m[2]), yol: m[3].split('/').map(coz).join('/') } : null;
}

/** Bu adresteki dosya anahtarla mı okunacak: Kemal'in deposu, KKM değil, tarayıcıda anahtar var */
export function anahtarlaOkunur(adres: string): DepoDosyasi | null {
  const d = adrestenDosya(adres);
  if (!d || !/^hkemal94\//i.test(d.depo) || d.depo.toLowerCase() === HEP_ACIK || !anahtariOku()) return null;
  return d;
}

const yolYaz = (yol: string) => yol.split('/').map(encodeURIComponent).join('/');
const acikAdres = (d: DepoDosyasi) => `https://raw.githubusercontent.com/${d.depo}/${encodeURIComponent(d.dal)}/${yolYaz(d.yol)}`;
const apiAdresi = (d: DepoDosyasi) =>
  `https://api.github.com/repos/${d.depo}/contents/${yolYaz(d.yol)}${d.dal === 'HEAD' ? '' : `?ref=${encodeURIComponent(d.dal)}`}`;

/** GitHub'ın reddettiği anahtar (401); yeni anahtar yazılınca yeniden denenir */
let gecersizAnahtar = '';
/** Saatlik sınır dolduysa açılışı (ms) ve iletisi */
let sinir: { bitis: number; mesaj: string } | null = null;
const kullanilirAnahtar = () => { const a = anahtariOku(); return a && a !== gecersizAnahtar ? a : ''; };

// ---- Depo görünüyor mu ----
const gorunenler = new Map<string, Promise<boolean>>();
function depoGorunuyorMu(depo: string, getir: typeof fetch): Promise<boolean> {
  const anahtar = kullanilirAnahtar();
  const k = `${depo.toLowerCase()} ${anahtar ? 'anahtarla' : 'anahtarsiz'}`;
  let p = gorunenler.get(k);
  if (!p) {
    p = getir(`https://api.github.com/repos/${depo}`, { headers: { Accept: 'application/vnd.github+json', ...(anahtar ? { Authorization: `Bearer ${anahtar}` } : {}) } })
      // Yalnız 404 "görünmüyor"dur; sınır ya da başka yanıtta bilinmiyor, bir dahakine yeniden bakılır
      .then(r => { if (!r.ok && r.status !== 404) gorunenler.delete(k); return r.status !== 404; })
      .catch(() => { gorunenler.delete(k); return true; });
    gorunenler.set(k, p);
  }
  return p;
}

// ---- Okunamayan depolar: oyun sayfası nedenini tek yerde yazar ----
const okunamayan = new Map<string, string>();
const dinleyenler = new Set<() => void>();
const bildir = () => dinleyenler.forEach(d => d());
export const depoErisimiDinle = (d: () => void) => { dinleyenler.add(d); return () => { dinleyenler.delete(d); }; };
/** Depo okunamıyorsa Kemal'in okuyacağı neden, okunuyorsa ya da henüz bilinmiyorsa null */
export const depoErisimi = (depo: string): string | null => okunamayan.get(depo.toLowerCase()) ?? null;
function erisimiYaz(depo: string, neden: string | null) {
  const k = depo.toLowerCase();
  if ((okunamayan.get(k) ?? null) === neden) return;
  if (neden) okunamayan.set(k, neden); else okunamayan.delete(k);
  bildir();
}

const NEDEN = {
  'anahtar-yok': (ad: string) => `${ad} deposu gizli ve bu tarayıcıda GitHub anahtarı yok; Ajanlar ve otomasyonlar → Ajans bağlantısı'ndan ekle`,
  'anahtar-gecersiz': (ad: string) => `${ad} deposu gizli ve bu tarayıcıdaki GitHub anahtarı geçersiz ya da süresi dolmuş`,
  'depo-gorunmuyor': (ad: string) => `Bu tarayıcıdaki GitHub anahtarı ${ad} deposunu göremiyor; GitHub'da anahtarın ayarlarına bu depoyu da ekle`
};

interface Secenek { method?: 'GET' | 'HEAD'; cache?: RequestCache; getir?: typeof fetch }

/** Depodaki dosyayı okur; başarısızsa her zaman `DepoOkumaHatasi` atar */
export async function depodanGetir(d: DepoDosyasi, { method = 'GET', cache = 'no-cache', getir = fetch }: Secenek = {}): Promise<Response> {
  const anahtar = kullanilirAnahtar();
  let api = 0;
  let apiMesaji = '';
  if (sinir && Date.now() >= sinir.bitis) sinir = null;
  if (anahtar && !sinir) {
    try {
      const r = await getir(apiAdresi(d), { method, cache, headers: { Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${anahtar}`, 'X-GitHub-Api-Version': '2022-11-28' } });
      if (r.ok) { erisimiYaz(d.depo, null); return r; }
      api = r.status;
      if (api === 401) gecersizAnahtar = anahtar;
      else if (api !== 404) {
        const b = { kalan: r.headers.get('x-ratelimit-remaining'), sifirlanma: r.headers.get('x-ratelimit-reset'), tekrarDene: r.headers.get('retry-after') };
        const h = githubHataIletisi(api, b, method === 'HEAD' ? '' : await r.text().catch(() => ''));
        apiMesaji = h.mesaj;
        if (h.sinir) {
          const bitis = b.kalan === '0' && Number(b.sifirlanma) ? Number(b.sifirlanma) * 1000 : Date.now() + (Number(b.tekrarDene) || 60) * 1000;
          sinir = { bitis, mesaj: h.mesaj };
        }
      }
    } catch { /* bağlantı: açık adres denenir */ }
  }
  const gizli = d.depo.toLowerCase() === HEP_GIZLI;
  let acik = 0;
  if (!gizli) {
    try {
      const r = await getir(acikAdres(d), { method, cache });
      if (r.ok) { erisimiYaz(d.depo, null); return r; }
      acik = r.status;
    } catch { /* aşağıda "ağ" */ }
  }
  const ad = d.depo.split('/').pop() || d.depo;
  const yok = (s: keyof typeof NEDEN) => { const m = NEDEN[s](ad); erisimiYaz(d.depo, m); return new DepoOkumaHatasi(s, m); };
  if (!api && !acik && !sinir && (anahtar || !gizli)) throw new DepoOkumaHatasi('ag', 'GitHub\'a ulaşılamadı; bağlantıyı kontrol et');
  if (sinir) throw new DepoOkumaHatasi('sinir', sinir.mesaj);
  // Anahtar depoyu görüyor ama içeriğini okuyamıyor (Contents izni yok)
  if (api === 403) throw yok('depo-gorunmuyor');
  if (api === 404 || acik === 404 || api === 401 || gizli) {
    const gorunur = gizli && !kullanilirAnahtar() ? false : await depoGorunuyorMu(d.depo, getir);
    if (gorunur) throw new DepoOkumaHatasi('dosya-yok', 'Dosya depoda yok (404)');
    throw yok(!anahtariOku() ? 'anahtar-yok' : !kullanilirAnahtar() ? 'anahtar-gecersiz' : 'depo-gorunmuyor');
  }
  throw new DepoOkumaHatasi('diger', apiMesaji || `GitHub ${acik || api}`);
}

export const dosyayiGetir = (depo: string, yol: string, s?: Secenek) => depodanGetir({ depo, dal: 'HEAD', yol }, s);

// ---- Görseller ----
const TURLER: Record<string, string> = {
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', glb: 'model/gltf-binary', gltf: 'model/gltf+json'
};
const turu = (yol: string) => TURLER[yol.split('.').pop()?.toLowerCase() || ''];

/** Aynı anda en çok 4 görsel iner */
const EN_COK_INEN = 4;
/** Bellekte bu kadar görsel kalır; ekranda olan hiç bırakılmaz */
const EN_COK_SAKLANAN = 120;
let inen = 0;
const sira: Array<() => void> = [];
const yurut = () => { while (inen < EN_COK_INEN && sira.length) { inen++; sira.shift()!(); } };
const siraya = <T,>(is: () => Promise<T>) => new Promise<T>((tamam, hata) => {
  sira.push(() => { void is().then(tamam, hata).finally(() => { inen--; yurut(); }); });
  yurut();
});

interface Kayit { istek: Promise<string>; adres?: string; kullanan: number }
const saklanan = new Map<string, Kayit>();
function fazlayiBirak() {
  if (saklanan.size <= EN_COK_SAKLANAN) return;
  for (const [k, v] of saklanan) {
    if (saklanan.size <= EN_COK_SAKLANAN) break;
    if (v.kullanan > 0 || !v.adres) continue;
    URL.revokeObjectURL(v.adres);
    saklanan.delete(k);
  }
}

/**
 * Görselin gösterilecek adresi. Anahtarla okunacaksa bir kez iner, tarayıcı içi adresi paylaşılır; değilse adres
 * olduğu gibi döner. `birak`: ekrandan kalkınca çağrılır, bellekten çıkarılabilir hâle gelir.
 */
export function depoGorseliAl(adres: string): { istek: Promise<string>; birak: () => void } {
  const d = anahtarlaOkunur(adres);
  if (!d) return { istek: Promise.resolve(adres), birak: () => undefined };
  let k = saklanan.get(adres);
  if (k) saklanan.delete(adres);
  else {
    const yeni: Kayit = {
      kullanan: 0,
      istek: siraya(async () => {
        const b = await (await depodanGetir(d, { cache: 'default' })).blob();
        const tip = turu(d.yol);
        // GitHub dosyanın türünü söylemez; SVG türü yazılmadan resim olarak açılmaz
        yeni.adres = URL.createObjectURL(tip ? new Blob([b], { type: tip }) : b);
        return yeni.adres;
      })
    };
    yeni.istek.catch(() => { if (saklanan.get(adres) === yeni) saklanan.delete(adres); });
    k = yeni;
  }
  saklanan.set(adres, k);
  const kayit = k;
  kayit.kullanan++;
  let birakildi = false;
  return { istek: kayit.istek, birak: () => { if (birakildi) return; birakildi = true; kayit.kullanan--; fazlayiBirak(); } };
}
/** Bırakılmayan kullanım: adres oturum boyunca geçerli kalır */
export const depoGorselAdresi = (adres: string) => depoGorseliAl(adres).istek;

/** Açık adresten görsel açılmadıysa nedenine bir kez bakar (oyun sayfasındaki tek satır) */
export function gorselAcilmadi(adres: string) {
  const d = adrestenDosya(adres);
  if (d && !depoErisimi(d.depo)) void depodanGetir(d, { method: 'HEAD' }).catch(() => undefined);
}

// ---- 3B modeller ----
/** GLB'nin yanında duran dosyaları (ör. `Textures/colormap.png`) `cevir`in verdiği adreslerle değiştirir */
export async function glbBaglariniCevir(glb: ArrayBuffer, cevir: (goreli: string) => Promise<string>): Promise<ArrayBuffer> {
  const g = new DataView(glb);
  if (glb.byteLength < 20 || g.getUint32(0, true) !== 0x46546c67 || g.getUint32(16, true) !== 0x4e4f534a) return glb;
  const boy = g.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, boy))) as Record<'images' | 'buffers', Array<{ uri?: string }> | undefined>;
  const bagli = [...(json.images || []), ...(json.buffers || [])].filter(x => x.uri && !/^(data|blob|https?):/i.test(x.uri));
  if (!bagli.length) return glb;
  await Promise.all(bagli.map(async x => { x.uri = await cevir(coz(x.uri!)); }));
  const ham = new TextEncoder().encode(JSON.stringify(json));
  const yeniBoy = Math.ceil(ham.length / 4) * 4;
  const kalan = new Uint8Array(glb, 20 + boy);
  const sonuc = new Uint8Array(20 + yeniBoy + kalan.length).fill(0x20, 20, 20 + yeniBoy);
  sonuc.set(new Uint8Array(glb, 0, 20));
  sonuc.set(ham, 20);
  sonuc.set(kalan, 20 + yeniBoy);
  const y = new DataView(sonuc.buffer);
  y.setUint32(8, sonuc.length, true);
  y.setUint32(12, yeniBoy, true);
  return sonuc.buffer;
}

/** 3B modelin adresi; yanındaki doku dosyaları da aynı yoldan okunur. Dönen `blob:` adresini çağıran bırakır */
export async function depoModelAdresi(adres: string): Promise<string> {
  const d = anahtarlaOkunur(adres);
  if (!d) return adres;
  const ham = await (await depodanGetir(d, { cache: 'default' })).arrayBuffer();
  const klasor = d.yol.split('/').slice(0, -1);
  const glb = await glbBaglariniCevir(ham, goreli => {
    const yol = [...klasor];
    for (const p of goreli.split('/')) { if (p === '..') yol.pop(); else if (p && p !== '.') yol.push(p); }
    return depoGorselAdresi(`https://raw.githubusercontent.com/${d.depo}/${d.dal}/${yolYaz(yol.join('/'))}`);
  });
  return URL.createObjectURL(new Blob([glb], { type: turu(d.yol) }));
}
