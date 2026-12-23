import { DepoOkumaHatasi, dosyayiGetir } from './depoOkuma';

/**
 * Oyunun ayar dosyası (15 Ekim; oyunun deposunda belge 0.12, 7. adım).
 * Dondurmacı Kızlar'daki bütün fiyat, süre ve oranlar oyunun deposunda
 * `src/oyun/ayarlar.json`'da. Ayarlar sekmesi dosyayı canlı okur; Kemal
 * sayıları değiştirip "Oyuna gönder" deyince oyunun deposunda yeni bir dalda
 * dosya güncellenir ve PR açılır. Birleştiren Ajan Kolu.
 *
 * Yazma yolu (Kemal, 15 Ekim: "GitHub anahtarı"): GitHub'ın ince ayarlı
 * anahtarı yalnız bu tarayıcıda (localStorage) durur; KKM kayıtlarına
 * (Firestore) hiç yazılmaz, başka yere gönderilmez, yalnız api.github.com'a gider.
 */

export const AYAR_YOLU = 'src/oyun/ayarlar.json';

export interface Ayar { ad: string; deger: number; birim?: string; not?: string }
export interface AyarBolumu { ad: string; aciklama?: string; ayarlar: Record<string, Ayar> }
export interface AyarDosyasi { _aciklama?: string; bolumler: Record<string, AyarBolumu> }

/** Depodaki ayar dosyasını okur (ham metin de döner: gönderirken kıyaslanır) */
export async function ayarlariOku(depo: string): Promise<{ dosya: AyarDosyasi; ham: string }> {
  const r = await dosyayiGetir(depo, AYAR_YOLU).catch(e => {
    throw e instanceof DepoOkumaHatasi && e.sorun === 'dosya-yok' ? new Error('Oyunun deposunda ayar dosyası yok') : e;
  });
  const ham = await r.text();
  const dosya = JSON.parse(ham) as AyarDosyasi;
  if (!dosya || typeof dosya.bolumler !== 'object') throw new Error('Ayar dosyası tanınmadı');
  return { dosya, ham };
}

const ayarVar = new Map<string, Promise<boolean>>();
/**
 * Oyunun deposunda ayar dosyası var mı (22 Aralık, Kemal: boş Ayarlar sekmesi kalksın). Yalnız "dosya yok"
 * sayılır; ağ hatasında ya da depo okunamıyorsa sekme durur, içinde neden yazar. Dosya eklenince sekme kendiliğinden gelir.
 */
export function ayarDosyasiVarMi(depo: string, getir: typeof fetch = fetch): Promise<boolean> {
  let p = ayarVar.get(depo);
  if (!p) {
    p = dosyayiGetir(depo, AYAR_YOLU, { method: 'HEAD', getir }).then(() => true).catch(e => {
      if (e instanceof DepoOkumaHatasi && e.sorun === 'dosya-yok') return false;
      ayarVar.delete(depo);
      return true;
    });
    ayarVar.set(depo, p);
  }
  return p;
}

/** Değişiklikler: "bolum.anahtar" → yeni değer */
export type Degisiklikler = Record<string, number>;

export interface DegisiklikSatiri { bolum: string; anahtar: string; ad: string; eski: number; yeni: number; birim?: string }

export function degisiklikListesi(dosya: AyarDosyasi, d: Degisiklikler): DegisiklikSatiri[] {
  const liste: DegisiklikSatiri[] = [];
  if (!dosya?.bolumler) return liste;
  for (const [bolum, b] of Object.entries(dosya.bolumler)) {
    if (!b?.ayarlar) continue;
    for (const [anahtar, a] of Object.entries(b.ayarlar)) {
      const yeni = d[`${bolum}.${anahtar}`];
      if (yeni !== undefined && yeni !== a.deger) liste.push({ bolum: b.ad, anahtar, ad: a.ad, eski: a.deger, yeni, birim: a.birim });
    }
  }
  return liste;
}

/** Yeni dosya metni: yalnız değerler değişir; biçim oyunun deposundakiyle aynı (2 boşluk girinti) */
export function yeniDosya(dosya: AyarDosyasi, d: Degisiklikler): string {
  const kopya = JSON.parse(JSON.stringify(dosya)) as AyarDosyasi;
  if (!kopya?.bolumler) return JSON.stringify(kopya, null, 2) + '\n';
  for (const [bolum, b] of Object.entries(kopya.bolumler)) {
    if (!b?.ayarlar) continue;
    for (const [anahtar, a] of Object.entries(b.ayarlar)) {
      const yeni = d[`${bolum}.${anahtar}`];
      if (yeni !== undefined) a.deger = yeni;
    }
  }
  return JSON.stringify(kopya, null, 2) + '\n';
}

/** Kutudaki yazı → sayı; virgül de olur (4,5). Geçersizse null */
export function sayiyaCevir(yazi: string): number | null {
  const s = yazi.trim().replace(',', '.');
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---- GitHub anahtarı (yalnız bu tarayıcıda) ----
const ANAHTAR_YERI = 'kkm-github-anahtari';
export function anahtariOku(): string {
  try { return localStorage.getItem(ANAHTAR_YERI) || ''; } catch { return ''; }
}
export function anahtariYaz(anahtar: string) {
  try {
    if (anahtar) localStorage.setItem(ANAHTAR_YERI, anahtar.trim());
    else localStorage.removeItem(ANAHTAR_YERI);
  } catch { /* tarayıcı izin vermezse yalnız bu açılışta */ }
}

/**
 * GitHub'ın reddettiği istek; `durum` HTTP kodudur (404 = bulunamadı, 409 = dosya ya da dal bu arada değişti).
 * `sinir`: GitHub'ın okuma sınırı doldu (403/429); izin sorunu değil, saati gelince kendiliğinden açılır.
 */
export class GithubHatasi extends Error {
  constructor(public durum: number, mesaj: string, public sinir = false) { super(mesaj); this.name = 'GithubHatasi'; }
}

/** Gerçekten "bulunamadı" mı (dosya yok ya da anahtar depoyu göremiyor); 403 ve okuma sınırı buraya girmez */
export const bulunamadiMi = (e: unknown): boolean => e instanceof GithubHatasi && e.durum === 404;

export const IZIN_ILETISI = 'Anahtarın bu depoya yazma izni yok (Contents ve Pull requests: Read and write)';
export const BULUNAMADI_ILETISI = 'GitHub\'da bulunamadı (dosya yok ya da anahtar bu depoyu göremiyor)';

/** Saniye cinsinden zaman → İstanbul saatiyle "SS:DD" */
export const istanbulSaati = (saniye: number): string =>
  new Date(saniye * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Istanbul' });

/** Saatin bulunma eki, okunuşuna göre: "14:05'te", "14:30'da", "15:00'te" (dakika 00 ise saat okunur) */
export function saatEki(saat: string): string {
  const [ss, dd] = saat.split(':').map(Number);
  const sayi = dd ? dd : ss;
  const birler = ['da', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'];
  const onlar = ['da', 'da', 'de', 'da', 'ta', 'de'];
  return sayi % 10 ? birler[sayi % 10] : onlar[Math.floor(sayi / 10) % 6];
}

/**
 * Başarısız GitHub yanıtından Kemal'in okuyacağı ileti ve okuma sınırı mı (3 Aralık: 403 ve 404 aynı
 * "yazma izni yok" iletisiyle geliyordu; okuma sınırı dolunca Onay bekleyenler dosya yok sanıp boş
 * görünüyordu). Saf iş: başlıklar ve gövde dışarıdan verilir; `simdi` saniye.
 */
export function githubHataIletisi(
  durum: number,
  basliklar: { kalan?: string | null; sifirlanma?: string | null; tekrarDene?: string | null },
  govde: string,
  simdi = Math.floor(Date.now() / 1000)
): { mesaj: string; sinir: boolean } {
  if (durum === 401) return { mesaj: 'GitHub anahtarı geçersiz ya da süresi dolmuş', sinir: false };
  if (durum === 404) return { mesaj: BULUNAMADI_ILETISI, sinir: false };
  const sinir = durum === 429 || (durum === 403 && (basliklar.kalan === '0' || /rate limit/i.test(govde)));
  if (sinir) {
    const sifir = Number(basliklar.sifirlanma) || 0;
    const tekrar = Number(basliklar.tekrarDene) || 0;
    // Birincil sınırda (kalan 0) sıfırlanma saati; ikincil sınırda "retry-after" saniyesi
    const acilis = basliklar.kalan === '0' && sifir ? sifir : tekrar ? simdi + tekrar : sifir;
    return {
      mesaj: acilis ? `GitHub okuma sınırı doldu; ${istanbulSaati(acilis)}'${saatEki(istanbulSaati(acilis))} açılır` : 'GitHub okuma sınırı doldu; biraz sonra yeniden dene',
      sinir: true
    };
  }
  if (durum === 403) return { mesaj: IZIN_ILETISI, sinir: false };
  let ayrinti = '';
  try { ayrinti = (JSON.parse(govde) as { message?: string }).message || ''; } catch { /* boş */ }
  return { mesaj: `GitHub ${durum}${ayrinti ? `: ${ayrinti}` : ''}`, sinir: false };
}

/**
 * Okumada 404 geldiyse: depo görünüyorsa dosya gerçekten yok → `yoksa` döner; depo da görünmüyorsa
 * anahtar depoyu göremiyor (hata). 404 dışındaki her hata (izin, okuma sınırı) olduğu gibi atılır.
 */
export async function dosyaYoksa<T>(anahtar: string, depo: string, e: unknown, yoksa: T): Promise<T> {
  if (!bulunamadiMi(e)) throw e;
  try { await github(anahtar, `/repos/${depo}`); }
  catch (e2) {
    if (bulunamadiMi(e2)) throw new Error(`anahtar ${depo.split('/').pop()} deposunu göremiyor; GitHub'da anahtarın ayarlarına bu depoyu ekle`);
    throw e2;
  }
  return yoksa;
}

async function githubIstegi(anahtar: string, yol: string, secenek: { method?: string; govde?: unknown; etag?: string; ham?: boolean; signal?: AbortSignal }): Promise<Response> {
  const r = await fetch(`https://api.github.com${yol}`, {
    method: secenek.method || 'GET',
    headers: {
      Accept: secenek.ham ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      Authorization: `Bearer ${anahtar}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(secenek.govde ? { 'Content-Type': 'application/json' } : {}),
      ...(secenek.etag ? { 'If-None-Match': secenek.etag } : {}),
    },
    body: secenek.govde ? JSON.stringify(secenek.govde) : undefined,
    cache: 'no-store',
    signal: secenek.signal,
  });
  if (r.ok || (secenek.etag && r.status === 304)) return r;
  let govde = '';
  try { govde = await r.text(); } catch { /* boş */ }
  const { mesaj, sinir } = githubHataIletisi(r.status, {
    kalan: r.headers.get('x-ratelimit-remaining'), sifirlanma: r.headers.get('x-ratelimit-reset'), tekrarDene: r.headers.get('retry-after')
  }, govde);
  throw new GithubHatasi(r.status, mesaj, sinir);
}

/** GitHub'a anahtarla istek (Ajansa gönder de kullanır, `lib/ajansaGonder.ts`) */
export async function github<T>(anahtar: string, yol: string, secenek: { method?: string; govde?: unknown } = {}): Promise<T> {
  return (await githubIstegi(anahtar, yol, secenek)).json() as Promise<T>;
}

/** Dosyanın ham hâli: 1 MB'tan büyük dosyada da içerik gelir */
export const githubHam = (anahtar: string, yol: string, signal?: AbortSignal): Promise<Response> => githubIstegi(anahtar, yol, { ham: true, signal });

/** Koşullu okuma: içerik `etag`'den beri değişmediyse null (304; saatlik sınırdan düşmez) */
export async function githubKosullu<T>(anahtar: string, yol: string, etag?: string): Promise<{ veri: T; etag?: string } | null> {
  const r = await githubIstegi(anahtar, yol, { etag });
  if (r.status === 304) return null;
  return { veri: await r.json() as T, etag: r.headers.get('etag') || undefined };
}

/** UTF-8 metni base64'e (Türkçe harfler bozulmasın) */
export function base64(metin: string): string {
  const baytlar = new TextEncoder().encode(metin);
  let ikili = '';
  for (const b of baytlar) ikili += String.fromCharCode(b);
  return btoa(ikili);
}
export function base64Coz(b64: string): string {
  const ikili = atob(b64.replace(/\s+/g, ''));
  return new TextDecoder().decode(Uint8Array.from(ikili, c => c.charCodeAt(0)));
}

/**
 * Yeni dalda ayar dosyasını günceller ve PR açar; PR adresini döner.
 * Okunduktan sonra depoda dosya değiştiyse durur (üstüne yazılmasın).
 */
export async function oyunaGonder(anahtar: string, depo: string, okunanHam: string, yeniMetin: string, satirlar: DegisiklikSatiri[]): Promise<string> {
  const bilgi = await github<{ default_branch: string }>(anahtar, `/repos/${depo}`);
  const ana = bilgi.default_branch;
  const dosya = await github<{ sha: string; content: string }>(anahtar, `/repos/${depo}/contents/${AYAR_YOLU}?ref=${encodeURIComponent(ana)}`);
  const depodaki = base64Coz(dosya.content).replace(/\r\n/g, '\n').trim();
  const okunan = okunanHam.replace(/\r\n/g, '\n').trim();
  if (depodaki !== okunan) throw new Error('Ayar dosyası sen okuduktan sonra depoda değişmiş. Yenile, sonra yeniden dene.');
  const ref = await github<{ object: { sha: string } }>(anahtar, `/repos/${depo}/git/ref/heads/${encodeURIComponent(ana)}`);
  const zaman = new Date();
  const iki = (n: number) => String(n).padStart(2, '0');
  const dal = `kkm-ayarlar-${zaman.getFullYear()}${iki(zaman.getMonth() + 1)}${iki(zaman.getDate())}-${iki(zaman.getHours())}${iki(zaman.getMinutes())}${iki(zaman.getSeconds())}`;
  await github(anahtar, `/repos/${depo}/git/refs`, { method: 'POST', govde: { ref: `refs/heads/${dal}`, sha: ref.object.sha } });
  const ozet = satirlar.length === 1 ? `${satirlar[0].ad}: ${satirlar[0].eski} → ${satirlar[0].yeni}` : `${satirlar.length} ayar değişti`;
  await github(anahtar, `/repos/${depo}/contents/${AYAR_YOLU}`, {
    method: 'PUT',
    govde: { message: `Ayarlar (KKM): ${ozet}`, content: base64(yeniMetin), sha: dosya.sha, branch: dal },
  });
  const govde = [
    'KKM → Oyun → **Ayarlar** sekmesinden gönderildi. Yalnız `src/oyun/ayarlar.json`\'daki değerler değişti.',
    '',
    '| Bölüm | Ayar | Eski | Yeni |',
    '|---|---|---|---|',
    ...satirlar.map(s => `| ${s.bolum} | ${s.ad} | ${s.eski} | **${s.yeni}**${s.birim ? ` ${s.birim}` : ''} |`),
    '',
    'Birleştirince oyun bu değerlerle yeniden kurulur.',
  ].join('\n');
  const pr = await github<{ html_url: string }>(anahtar, `/repos/${depo}/pulls`, {
    method: 'POST',
    govde: { title: `Ayarlar: ${ozet}`, head: dal, base: ana, body: govde },
  });
  return pr.html_url;
}
