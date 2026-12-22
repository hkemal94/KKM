import { belgeyiOku, depoAdi, hamAdres, YOL_HARITASI_YOLLARI } from './depoBelgesi';
import { EKRAN_KLASORU, LISTE_YOLU } from './ekranGoruntuleri';

/**
 * Oyunun kapağı, logosu ve durum özeti (11 Kasım, Kemal: "eski görselleri
 * silecek, yeni ekran görsellerinden profil resmi seçecek"; "ilham yerine
 * oyunun logosunun bulunduğu görselleri koy"). Hepsi oyunun deposundan her
 * açılışta okunur; KKM kayıtlarına ve depoya hiçbir şey yazılmaz.
 *
 * Kaynaklar:
 *   docs/ekran-goruntuleri/liste.json — `kapak: true` işaretli görüntü (yoksa
 *     ilk telefon görüntüsü), `logo` (deponun köküne göre yol), `kaynak`
 *     (oyunun yayındaki adresi)
 *   docs/yol-haritasi.md — "Neredeyiz", "Sıra / Sıradaki" ve "…bekleyenler"
 *     bölümlerinin ilk maddeleri; en başta "**Kısaca:**" ve "**Sırada:**" satırları
 */

export interface OyunKimligi { kapak?: string; logo?: string; oyunAdresi?: string }
export interface DurumOzeti {
  guncelleme?: string; neredeyiz: string[]; siradaki: string[]; bekleyen: string[];
  /** Dosyanın başındaki "**Kısaca:** …" ve "**Sırada:** …" (22 Aralık); satır yoksa alan da yok */
  kisaca?: string; sirada?: string;
}

const kimlikOnbellek = new Map<string, Promise<OyunKimligi>>();

/** liste.json'dan kapak, logo ve oyunun adresi; okunamazsa boş */
export function oyunKimligiCoz(depo: string, metin: string): OyunKimligi {
  const veri = JSON.parse(metin) as { goruntuler?: unknown; logo?: unknown; kaynak?: unknown };
  const satirlar = Array.isArray(veri.goruntuler) ? veri.goruntuler as Array<Record<string, unknown>> : [];
  const gecerli = satirlar.filter(s => s && typeof s.dosya === 'string');
  const secilen = gecerli.find(s => s.kapak === true)
    ?? gecerli.find(s => String(s.cihaz || s.dosya).toLocaleLowerCase('tr').includes('telefon'))
    ?? gecerli[0];
  const temiz = (y: string) => y.replace(/^\.?\//, '');
  return {
    kapak: secilen ? hamAdres(depo, `${EKRAN_KLASORU}${temiz(String(secilen.dosya))}`) : undefined,
    logo: typeof veri.logo === 'string' && veri.logo.trim() ? hamAdres(depo, temiz(veri.logo.trim())) : undefined,
    oyunAdresi: typeof veri.kaynak === 'string' && /^https:\/\//.test(veri.kaynak) ? veri.kaynak : undefined,
  };
}

export function oyunKimliginiOku(depo: string): Promise<OyunKimligi> {
  let p = kimlikOnbellek.get(depo);
  if (!p) {
    p = belgeyiOku(depo, [LISTE_YOLU]).then(({ metin }) => oyunKimligiCoz(depo, metin)).catch(() => ({}));
    kimlikOnbellek.set(depo, p);
  }
  return p;
}

/**
 * Deposunun liste.json'unda logo yazmayan oyunların, Kemal'in onayladığı
 * logosu (2 Aralık, Kemal: "oyun kartlarında oyunun logosu görünsün").
 * Yalnız var olan, onaylı logolar; aday logolar buraya girmez.
 *   minigolf: DMC monogramı v3 (Kemal'in dosyası, 1 Aralık onaylı;
 *             minigolf deposu docs/marka/logo/dmc-monogram.svg, aynen)
 *   kart-oyunu: yelpaze simgesinin küçük boy çizimi (22 Aralık onaylı; marka kitindeki `ikon-kucuk`,
 *             aynen). Yazı logosu en az 100 px ister, bu kutuya sığmaz. Adı `ikon.svg` olan kendi zeminli çizimdir, kutuyu doldurur
 */
const YEREL_LOGOLAR: Record<string, string> = {
  minigolf: '/oyunlar/minigolf/logo.svg',
  'kart-oyunu': '/oyunlar/kart-oyunu/ikon.svg',
};

/** Oyunun logosu: önce deposundaki liste.json, yoksa KKM'deki kopya; ikisi de yoksa null */
export async function oyunLogosunuOku(depo: string): Promise<string | null> {
  const kimlik = await oyunKimliginiOku(depo);
  if (kimlik.logo) return kimlik.logo;
  const kisa = depoAdi(depo)?.split('/')[1]?.toLowerCase();
  return (kisa && YEREL_LOGOLAR[kisa]) || null;
}

/** Markdown süsünü atar: üstü çizili parça, kalın, kod, bağlantı → düz yazı */
const duzYazi = (s: string) => s
  .replace(/~~[^~]*~~\s*(\([^)]*\))?\s*[,·]?/g, '')                  // üstü çizili (bitmiş) parçalar
  .replace(/\s*\((öneri|bu PR)[^)]*\)/g, '')                          // "(öneri; ajans/…)" iş notu
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/\*\*|__|`/g, '')
  .replace(/\s+/g, ' ')
  .trim();
const kisalt = (s: string, n = 170) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/**
 * Bir bölümün maddeleri: "- " ya da "1. " ile başlayan satırlar ya da tablo satırları.
 * Maddenin girintili alt satırları maddeye eklenir (8 Aralık: Cards Club'ın
 * çok satırlı maddeleri ilk satırda kesiliyordu). İki sütunlu tablo "Aşama: …"
 * olur; çok sütunlu tabloda başlık satırı ve son sütunu "Bitti" olan satır
 * atlanır, "İş: İçerik" gösterilir. `bitenleriAt`: "**bitti**" yazan madde atlanır.
 */
function maddeler(govde: string, enFazla: number, bitenleriAt = false): string[] {
  const ham: string[] = [];
  const satirlar = govde.split('\n');
  let acik = false;
  satirlar.forEach((satir, i) => {
    const m = satir.match(/^(?:[-*]|\d+[.)]) (.+)$/);
    if (m) { ham.push(m[1]); acik = true; return; }
    if (acik && /^\s{2,}\S/.test(satir)) { ham[ham.length - 1] += ` ${satir.trim()}`; return; }
    acik = false;
    if (!/^\|.*\|\s*$/.test(satir)) return;
    const hucre = satir.trim().slice(1, -1).split('|').map(h => duzYazi(h));
    if (hucre.every(h => /^-*$/.test(h))) return;                      // ayraç ya da boş başlık
    if (/^\|[\s|:-]+\|\s*$/.test(satirlar[i + 1] || '')) return;       // başlık satırı
    if (hucre.length === 2) { ham.push(`${hucre[0]}: ${hucre[1]}`); return; }
    if (/^bitti/i.test(hucre[hucre.length - 1])) return;
    ham.push(`${hucre[1]}: ${hucre[2] || ''}`.replace(/: $/, ''));
  });
  return ham
    .filter(h => !(bitenleriAt && /\*\*bitti\*\*/i.test(h)))
    .map(h => kisalt(duzYazi(h)))
    .filter(Boolean)
    .slice(0, enFazla);
}

const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const TARIH = new RegExp(`(\\d{1,2})\\s+(${AYLAR.join('|')})(?:\\s+(\\d{4}))?`, 'giu');
const TARIH_TEK = new RegExp(`\\d{1,2}\\s+(?:${AYLAR.join('|')})(?:\\s+\\d{4})?`, 'iu');

/** Yazıdaki Türkçe tarihler ("7 Aralık 2026", "1 Aralık") sıralanabilir sayı olarak (yyyyaagg); yılı yazmayana `yilYoksa` */
export function tarihleriBul(metin: string, yilYoksa: number): number[] {
  const sonuc: number[] = [];
  for (const m of metin.matchAll(TARIH)) {
    const ay = AYLAR.indexOf(m[2].toLocaleLowerCase('tr')) + 1;
    const gun = Number(m[1]);
    if (ay < 1 || gun < 1 || gun > 31) continue;
    sonuc.push((m[3] ? Number(m[3]) : yilYoksa) * 10000 + ay * 100 + gun);
  }
  return sonuc;
}

/**
 * Tarihli başlık: "Fener turu · adım 2: … (6 Aralık 2026; öneri, `ajans/…`)" →
 * "Fener turu · adım 2: … (6 Aralık 2026)". Parantezde ";"den sonrası iş notudur, atılır.
 */
function tarihliBaslik(baslik: string): { metin: string; tarih: string } | null {
  const m = baslik.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if (!m) return null;
  const ilk = m[2].split(';')[0].trim();
  const t = ilk.match(TARIH_TEK);
  if (!t) return null;
  return { metin: kisalt(duzYazi(`${m[1]} (${ilk})`)), tarih: t[0] };
}

/**
 * Dosyanın en başında (ilk "## "ten önce) "**Etiket:** …" satırı, ajansın KKM için yazdığı tek cümle. Alt satıra
 * taşan cümle de alınır; boş satır, başka etiket, liste, tablo ya da alıntı bitirir.
 */
export function bastakiSatir(md: string, etiket: 'Kısaca' | 'Sırada'): string | undefined {
  const satirlar = md.replace(/\r\n?/g, '\n').split(/^## /m)[0].split('\n');
  const bas = `**${etiket}:**`;
  const i = satirlar.findIndex(s => s.trim().startsWith(bas));
  if (i < 0) return undefined;
  const parca = [satirlar[i].trim().slice(bas.length)];
  for (const s of satirlar.slice(i + 1)) {
    if (!s.trim() || /^\s*(\*\*|#|>|\||[-*+] |\d+[.)] )/.test(s)) break;
    parca.push(s);
  }
  return duzYazi(parca.join(' ')) || undefined;
}

/**
 * Yol haritasının özeti: "Neredeyiz", "Sıra / Sıradaki" ve "…bekleyenler"
 * bölümlerinin ilk maddeleri.
 *
 * 8 Aralık (Kemal: minigolf sayfasının "Neredeyiz"i 1 Aralık'ta kalmıştı): bazı
 * oyunlar yeni işleri "Neredeyiz"e değil, dosyanın başına tarihli başlık olarak
 * yazıyor ("## Fener turu · adım 2 … (6 Aralık 2026; …)"). "Neredeyiz"den önce
 * gelen ve oradaki en yeni tarihten yeni olan bu başlıklar özetin başına girer
 * (en çok 5 madde); en yenisinin "**Sıradaki:**" satırı "Sırada" olur. "Son
 * güncelleme" yazmayan dosyada en yeni başlığın tarihi gösterilir. Böyle başlığı
 * olmayan dosyanın özeti eskisi gibidir.
 */
export function yolHaritasiniOzetle(md: string): DurumOzeti {
  const bolumler = md.split(/^## /m).slice(1).map(b => {
    const i = b.indexOf('\n');
    return { baslik: (i < 0 ? b : b.slice(0, i)).trim(), govde: i < 0 ? '' : b.slice(i + 1) };
  });
  const bul = (sinama: RegExp) => bolumler.find(b => sinama.test(b.baslik));
  const nerede = bolumler.findIndex(b => /^Neredeyiz/i.test(b.baslik));
  const g = md.match(/Son güncelleme:\s*\*\*([^*]+)\*\*/);

  // Neredeyiz'den önceki tarihli başlıklar, en yenisi önde (aynı günde dosyadaki sıra)
  const yil = Number(md.match(/\b(20\d{2})\b/)?.[1]) || new Date().getFullYear();
  const tarihli = (nerede >= 0 ? bolumler.slice(0, nerede) : bolumler)
    .map((b, sira) => {
      const t = tarihliBaslik(b.baslik);
      return t ? { ...t, govde: b.govde, sira, deger: tarihleriBul(t.tarih, yil)[0] } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => b.deger - a.deger || a.sira - b.sira);
  const neredeyizGovde = nerede >= 0 ? bolumler[nerede].govde : '';
  const enYeni = Math.max(0, ...tarihleriBul(neredeyizGovde, tarihli[0] ? Math.floor(tarihli[0].deger / 10000) : yil));
  const taze = tarihli.filter(t => t.deger > enYeni);
  const tazeSiradaki = taze[0]?.govde.match(/^\*\*S[ıi]radaki:\*\*\s*(.+)$/m)?.[1];
  const sirada = tazeSiradaki ? kisalt(duzYazi(tazeSiradaki)) : '';
  // Neredeyiz tablosunda "Sıradaki" satırı varsa (Dondurmacı Kızlar) eski "Sıra" tablosundan güncel
  const tablodaSiradaki = maddeler(neredeyizGovde, 50).filter(m => /^S[ıi]radaki: /.test(m)).map(m => m.replace(/^S[ıi]radaki: /, '')).slice(0, 1);

  const kisaca = bastakiSatir(md, 'Kısaca');
  const bastakiSirada = bastakiSatir(md, 'Sırada');
  return {
    ...(kisaca ? { kisaca } : {}),
    ...(bastakiSirada ? { sirada: bastakiSirada } : {}),
    guncelleme: g ? g[1].trim() : tarihli[0]?.tarih,
    neredeyiz: taze.length
      ? [...taze.map(t => t.metin), ...maddeler(neredeyizGovde, 5)].slice(0, 5)
      : maddeler(neredeyizGovde, 3),
    siradaki: sirada ? [sirada]
      : tablodaSiradaki.length ? tablodaSiradaki
      : maddeler(bul(/^S[ıi]ra(daki)?\b/i)?.govde || '', 3, true),
    bekleyen: maddeler(bul(/bekleyen/i)?.govde || '', 4),
  };
}

export async function durumOzetiniOku(depo: string): Promise<DurumOzeti | null> {
  try {
    const { metin } = await belgeyiOku(depo, YOL_HARITASI_YOLLARI);
    return yolHaritasiniOzetle(metin);
  } catch {
    return null;
  }
}

/**
 * Oyunlar listesindeki kartın tek satırlık durumu (15 Aralık, Kemal: Oyunlar ana
 * sayfası sadeleşir). "Neredeyiz"in ilk maddesi, yoksa "Sırada"nın; ilk cümlesi
 * yeterince kısaysa o, değilse en çok `enFazla` harf. Özet yoksa boş.
 * 22 Aralık: ajansın yazdığı "Kısaca" satırı varsa kesilmeden o.
 */
export function kisaDurum(ozet: DurumOzeti | null | undefined, enFazla = 90): string {
  if (ozet?.kisaca) return ozet.kisaca;
  const ham = (ozet?.neredeyiz[0] || ozet?.siradaki[0] || '').replace(/\s+/g, ' ').trim();
  if (!ham) return '';
  const cumle = ham.match(/^(.+?[.!?])(?:\s|$)/)?.[1];
  // "İskele 3. Sokak" gibi erken noktada kesmesin: cümle en az 25 harf
  if (cumle && cumle.length >= 25 && cumle.length <= enFazla) return cumle;
  if (ham.length <= enFazla) return ham;
  const kesik = ham.slice(0, enFazla).replace(/\s+\S*$/, '').replace(/[\s,;:·…-]+$/, '');
  return `${kesik || ham.slice(0, enFazla)}…`;
}

const ozetOnbellek = new Map<string, Promise<DurumOzeti | null>>();
/** Aynı oturumda aynı deponun özeti bir kez okunur (Oyunlar listesi her açılışta yeniden istemesin) */
export function durumOzetiniOkuOnbellekli(depo: string): Promise<DurumOzeti | null> {
  let p = ozetOnbellek.get(depo);
  if (!p) { p = durumOzetiniOku(depo); ozetOnbellek.set(depo, p); }
  return p;
}
