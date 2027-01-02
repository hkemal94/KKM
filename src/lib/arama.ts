/**
 * Tek arama (2 Ocak 2027, Kemal örneği onayladı): arama motoru. Kayıtları kuran `aramaKayitlari.ts`, ekranı `components/arama/`.
 *
 * - Yazı bir kez katlanır (`dizinKur`), her tuşta yalnız katlanmış yazıda aranır.
 * - Katlama harf harfe birebirdir (uzunluk değişmez): katlanmış yazıda bulunan yer özgün yazıda da aynı yerdir.
 * - `aramaKatla.ts`'ten farkı: aksanı da atar ("kemskoy" → Kemsköy, "eylul" → Eylül), noktalamayı boşluk sayar.
 *
 * Saf: ağ, tarayıcı, kayda yazma yok. Test: `arama.test.ts`.
 */
export type AramaTuru = 'sayfa' | 'viki' | 'is' | 'oyun' | 'icerik' | 'marka' | 'not';
/** Ekrandaki adlar; düğmelerin sırası da bu */
export const TUR_ADLARI: Record<AramaTuru, string> = {
  sayfa: 'Sayfalar', viki: 'Viki', is: 'İşler ve onaylar', oyun: 'Oyunlar', icerik: 'Stüdyo', marka: 'Marka ve merch', not: 'Notlar'
};
const TURLER = Object.keys(TUR_ADLARI) as AramaTuru[];

/** Sonuca basınca gidilecek yer */
export type AramaHedefi =
  | { tur: 'sayfa'; id: string }
  /** KKM kaydı */
  | { tur: 'madde'; id: string }
  /** Yapılacaklar tablosundaki satır */
  | { tur: 'is'; kod: string }
  /** Onay bekleyenler'deki satırın anahtarı */
  | { tur: 'onay'; anahtar: string }
  /** Ajansın içerik dosyasındaki satır */
  | { tur: 'icerik'; id: string };

export interface AramaKaydi {
  /** Değişmeyen kimlik; "Son baktıkların" bunu saklar */
  anahtar: string;
  tur: AramaTuru;
  baslik: string;
  /** Başlığın altında: türü ve yeri */
  alt: string;
  /** Yalnız aranan uzun yazı; eşleşirse çevresi gösterilir */
  govde?: string;
  /** Bitmiş iş: ayrı sayılır, istenince görünür */
  bitti?: boolean;
  /** Eşit sonuçlarda yenisi önde (ms) */
  zaman?: number;
  hedef: AramaHedefi;
}
export interface DizinKaydi extends AramaKaydi { kBaslik: string; kAlt: string; kGovde: string }

const harfler = new Map<string, string>();
function harf(c: string): string {
  let k = harfler.get(c);
  if (k === undefined) {
    const s = c === 'ı' ? 'i' : c.normalize('NFD')[0];
    k = /[\p{L}\p{N}]/u.test(s) ? s : ' ';
    harfler.set(c, k);
  }
  return k;
}
const birlesik = (s: string) => s.normalize('NFC');
/** Küçük harf, aksansız, noktalamasız; uzunluğu (NFC) yazıyla aynı */
export function katla(metin: string): string {
  const s = birlesik(metin);
  const k = s.toLocaleLowerCase('tr');
  // Küçültünce uzunluğu değişen ender yazı harf harf küçülür, yerler kaymasın
  const kucuk = k.length === s.length ? k : [...s].map(c => { const x = c.toLocaleLowerCase('tr'); return x.length === c.length ? x : c; }).join('');
  return kucuk.replace(/[\x00-\x2f\x3a-\x60\x7b-\x7f]/g, ' ').replace(/[^\x00-\x7f]/g, harf);
}
/** Aranan sözcükler; kesme işaretinden sonraki ek sayılmaz ("Kemsköy'ün" → kemskoy) */
export const sozcukler = (sorgu: string): string[] =>
  [...new Set(katla(birlesik(sorgu).replace(/(\p{L}|\p{N})['’]\p{L}*/gu, '$1')).split(' ').filter(Boolean))];

/** Uzun yazıdan gömülü görseller ve biçim işaretleri çıkar */
export const sadeYazi = (s: string) => s.replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, ' ').replace(/[*#_`>|~\s]+/g, ' ').trim();

export const dizinKur = (l: AramaKaydi[]): DizinKaydi[] => l.map(k => {
  const baslik = birlesik(k.baslik), alt = birlesik(k.alt), govde = birlesik(sadeYazi(k.govde || ''));
  return { ...k, baslik, alt, govde, kBaslik: ` ${katla(baslik)}`, kAlt: ` ${katla(alt)}`, kGovde: ` ${katla(govde)}` };
});

/** 0: uymadı. Bütün sözcükler geçmeli; başlıkta geçen ve sözcük başında geçen önde */
function puanla(k: DizinKaydi, p: string[]): number {
  let puan = 0, baslikta = 0;
  for (const w of p) {
    if (k.kBaslik.includes(w)) { baslikta++; puan += k.kBaslik.includes(` ${w}`) ? 20 : 10; }
    else if (k.kAlt.includes(w)) puan += k.kAlt.includes(` ${w}`) ? 4 : 3;
    else if (k.kGovde.includes(w)) puan += k.kGovde.includes(` ${w}`) ? 2 : 1;
    else return 0;
  }
  if (baslikta === p.length) {
    puan += 1000;
    const tam = p.join(' ');
    if (k.kBaslik.trim() === tam) puan += 200;
    else if (k.kBaslik.startsWith(` ${tam}`)) puan += 100;
    else if (k.kBaslik.startsWith(` ${p[0]}`)) puan += 50;
  }
  return puan / (p.length || 1);
}

export interface SonucGrubu { tur: AramaTuru; baslik: string; /** Gösterilmeyenlerle birlikte */ toplam: number; satirlar: DizinKaydi[] }
export interface AramaSonucu {
  sozcukler: string[];
  /** Seçili türde sonuç kalmadıysa boş (Hepsi) */
  tur: AramaTuru | '';
  toplam: number;
  /** Sonucu olan türler ve sayıları */
  turler: Array<{ tur: AramaTuru; sayi: number }>;
  gruplar: SonucGrubu[];
  /** Eşleşen bitmiş işler (gösterilsin gösterilmesin) */
  biten: number;
}
/** "Hepsi"nde tür başına gösterilen */
export const ILK_KAC = 4;

/** Türler, içindeki en iyi sonuca göre sıralanır; `bitenler` açıksa bitmiş işler en altta ayrı grup */
export function ara(dizin: DizinKaydi[], sorgu: string, secim: { tur?: AramaTuru | ''; bitenler?: boolean } = {}): AramaSonucu {
  const p = sozcukler(sorgu);
  if (!p.length) return { sozcukler: p, tur: '', toplam: 0, turler: [], gruplar: [], biten: 0 };
  const uyan = dizin.map(k => ({ k, puan: puanla(k, p) })).filter(x => x.puan > 0)
    .sort((a, b) => b.puan - a.puan || TURLER.indexOf(a.k.tur) - TURLER.indexOf(b.k.tur) || (b.k.zaman ?? 0) - (a.k.zaman ?? 0)).map(x => x.k);
  const acik = new Map<AramaTuru, DizinKaydi[]>(), biten: DizinKaydi[] = [];
  for (const k of uyan) {
    if (k.bitti) biten.push(k);
    else if (acik.has(k.tur)) acik.get(k.tur)!.push(k);
    else acik.set(k.tur, [k]);
  }
  const tur = secim.tur && (acik.has(secim.tur) || (secim.tur === 'is' && biten.length)) ? secim.tur : '';
  const gruplar: SonucGrubu[] = [...acik].filter(([t]) => !tur || t === tur)
    .map(([t, l]) => ({ tur: t, baslik: TUR_ADLARI[t], toplam: l.length, satirlar: tur ? l : l.slice(0, ILK_KAC) }));
  const bitenSayisi = !tur || tur === 'is' ? biten.length : 0;
  if (secim.bitenler && bitenSayisi) gruplar.push({ tur: 'is', baslik: 'Biten işler', toplam: biten.length, satirlar: biten });
  return {
    sozcukler: p, tur, gruplar, biten: bitenSayisi, toplam: uyan.length - biten.length,
    turler: TURLER.filter(t => acik.has(t)).map(t => ({ tur: t, sayi: acik.get(t)!.length }))
  };
}

export interface Parca { yazi: string; vurgu: boolean }
/** Yazıyı eşleşen ve eşleşmeyen parçalara ayırır; sözcük başı varsa yalnız onlar, yoksa ilk geçtiği yer */
export function vurgula(metin: string, p: string[]): Parca[] {
  const s = birlesik(metin), k = ` ${katla(s)}`, isaret = new Uint8Array(s.length);
  for (const w of p) {
    let i = k.indexOf(` ${w}`);
    if (i < 0) { i = k.indexOf(w); if (i > 0) isaret.fill(1, i - 1, i - 1 + w.length); continue; }
    for (; i >= 0; i = k.indexOf(` ${w}`, i + w.length)) isaret.fill(1, i, i + w.length);
  }
  const l: Parca[] = [];
  for (let i = 0, bas = 0; i < s.length; i++) {
    if (i + 1 < s.length && isaret[i + 1] === isaret[i]) continue;
    l.push({ yazi: s.slice(bas, i + 1), vurgu: !!isaret[i] });
    bas = i + 1;
  }
  return l;
}

/** Sözcük yalnız uzun yazıda geçiyorsa çevresi ("… 1954 yılında açıldı …"); yoksa boş */
export function kesit(k: DizinKaydi, p: string[], cevre = 45): string {
  const w = p.find(x => !k.kBaslik.includes(x) && !k.kAlt.includes(x));
  if (!w || !k.govde) return '';
  const b = k.kGovde.indexOf(` ${w}`), yer = b >= 0 ? b : k.kGovde.indexOf(w) - 1;
  if (yer < 0) return '';
  const once = yer - cevre > 0 ? k.govde.indexOf(' ', yer - cevre) + 1 : 0;
  const bas = once > yer ? yer : once, bit = yer + w.length + cevre;
  const sonBosluk = k.govde.lastIndexOf(' ', bit);
  const son = bit >= k.govde.length ? k.govde.length : sonBosluk > yer + w.length ? sonBosluk : bit;
  return `${bas ? '… ' : ''}${k.govde.slice(bas, son)}${son < k.govde.length ? ' …' : ''}`;
}

// ---------------------------------------------------------------- son baktıkların

export const SON_KAC = 4;
/** Basılan en başa; fazlası tutulur ki silinen kaydın yeri dolsun */
export const sonaEkle = (l: string[], anahtar: string): string[] => [anahtar, ...l.filter(x => x !== anahtar)].slice(0, 12);
/** Saklanan kimliklerin bugünkü kayıtları; silinmiş olan görünmez */
export function sonBaktiklarin(l: string[], dizin: DizinKaydi[]): DizinKaydi[] {
  const bul = new Map(dizin.map(k => [k.anahtar, k]));
  return l.flatMap(a => bul.get(a) ?? []).slice(0, SON_KAC);
}
