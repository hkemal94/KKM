/**
 * Kanonun tarih kuralları (W, 29 Eylül 2026).
 *
 * Kaynak: docs/03-duzada-kunyesi.md (soru-cevap W3). Her kural bir yerin ya
 * da olgunun hangi yıldan önce ya da sonra olamayacağını söyler. Kitap,
 * Blog ve tutarlılık denetçisi bir metinde aynı cümlede hem bu adı hem
 * de kuralla çelişen bir yılı görürse uyarır — örneğin "1972" geçen bir
 * cümlede Liman Mahallesi (1980–1990'larda kuruldu).
 *
 * Uyarı yalnız ipucudur: metni değiştirmez. Aralıklar kanondaki aralığın
 * en erken yılıyla yazıldı; "1980–1990'lar" → 1980.
 */

export interface TarihKurali {
  ad: string;
  desen: RegExp;
  /** Bu yıldan önce olamaz */
  baslangic?: number;
  /** Bu yıldan sonra olamaz */
  bitis?: number;
  /** Kanondaki cümle */
  not: string;
}

export const TARIH_KURALLARI: TarihKurali[] = [
  { ad: 'Liman Mahallesi', desen: /\bLiman Mahalles|yeni liman|Liman İdare Binas/i, baslangic: 1980, not: "Liman Mahallesi 1980–1990'larda kuruldu; öncesinde feribot İskele'ye yanaşırdı." },
  { ad: 'The Imperial Kemsköy', desen: /Imperial Kemsk[öo]y|\botel(in|e|de|den)?\b/i, baslangic: 1954, not: 'Otel 1954\'te açıldı.' },
  { ad: 'Dirlik Spor Kulübü', desen: /\bDirlik\b/i, baslangic: 1957, not: 'Dirlik Spor Kulübü 12 Mayıs 1957\'de kuruldu.' },
  { ad: 'Dirlik Stadı', desen: /Dirlik Stad|\bstat(ta|tan|ın)?\b/i, baslangic: 1981, not: "Dirlik Stadı 1981'de yapıldı; öncesinde toprak saha vardı." },
  { ad: 'Belediye', desen: /\bbelediye/i, baslangic: 1980, not: 'Belediye 1980 sonrası kuruldu; öncesinde Düzada Köyü muhtarlıktı.' },
  { ad: 'Sağlık ocağı', desen: /sağlık ocağ/i, baslangic: 1980, not: 'Sağlık ocağı 1980 sonrası açıldı.' },
  { ad: 'Sade Meyhane', desen: /Sade (Meyhane|Meze)/i, baslangic: 1988, not: "Eski fabrika binası 1988'de meyhane (Sade Meyhane) oldu." },
  { ad: 'Dondurmacı Kızlar', desen: /Dondurmacı Kızlar/i, baslangic: 2020, not: 'Dondurmacı Kızlar 2020 sonrası açıldı.' },
  { ad: 'Butik şaraphaneler', desen: /şaraphane/i, baslangic: 2000, not: 'Çiftlik\'teki butik şaraphaneler 2000 sonrası.' },
  { ad: 'Kems Company dükkânı', desen: /Kems Company('nin)? dükkân/i, baslangic: 2024, not: 'Kemsköy Caddesi\'ndeki dükkân 2024 ve sonrası.' },
  { ad: 'Fener bekçisi', desen: /fener bekçi|bekçi(si)? fener/i, bitis: 1979, not: "Fener 1970'lerde otomatiğe geçti; sonrasında bekçi yok." },
  { ad: 'Sürek avı', desen: /sürek avı/i, bitis: 2000, not: "Sürek avı 1990–2000'lerde bırakıldı; gelenek kulüpte sürer." }
];

export interface TarihUyarisi {
  kural: TarihKurali;
  /** "Yanlış alarm" deyince maddeye yazılan anahtar */
  anahtar: string;
  yil: number;
  /** Uyarının bulunduğu paragrafın başı */
  alinti: string;
}

const YIL = /\b(1[89]\d\d|20[0-3]\d)\b/g;

interface Aralik { bas: number; son: number }

/** Kuralın desenini cümlede bütün eşleşmeleriyle bulur. */
function eslesmeler(desen: RegExp, cumle: string): Aralik[] {
  const genel = new RegExp(desen.source, desen.flags.includes('g') ? desen.flags : desen.flags + 'g');
  return Array.from(cumle.matchAll(genel))
    .filter(m => m[0].length > 0)
    .map(m => ({ bas: m.index!, son: m.index! + m[0].length }));
}

/** İki aralık arasındaki boşluk (iç içe ya da bitişikse 0). */
function uzaklik(a: Aralik, b: Aralik): number {
  if (a.son <= b.bas) return b.bas - a.son;
  if (b.son <= a.bas) return a.bas - b.son;
  return 0;
}

/**
 * ";" sonrası yan cümle kendi öznesi olmadan başlıyorsa ("; 1975'te
 * yapılmıştır") önceki yan cümleye bağlıdır. Bir sözcükle başlıyorsa
 * ("; limandaki kafe … açıldı") kendi öznesi vardır.
 */
const OZNESIZ = /^\s*(?:(?:ve|ama|fakat|ancak|yani)\s+)?\d/iu;

/**
 * Cümledeki her yılın hangi kurallara ait olduğu (2 Aralık, yanlış alarm):
 * - Parantez içindeki yıl, parantezin hemen önündeki ada aittir
 *   ("Eylül Alimyeri (1995–)" Dondurmacı Kızlar'ın yılı değildir).
 * - Parantez dışındaki yıl, kural adıyla aynı yan cümlede (";" ile ayrılan)
 *   olmalı; öznesiz yan cümle öncekine bağlanır.
 * - Yılı aynı cümlede yıla daha yakın başka bir kural kabul ediyorsa yıl o
 *   kuralındır ("Dirlik Spor Kulübü, 1957'de kurulan, … Dirlik Stadı'nın
 *   yanında" → 1957 kulübün yılı).
 * Bir kuralın eşleşmesi başka kuralın daha uzun eşleşmesinin içindeyse
 * sayılmaz ("Dirlik Stadı"ndaki "Dirlik" kulüp değil, stat).
 */
function yilSahipleri(cumle: string): Map<TarihKurali, number[]> {
  const tumu = TARIH_KURALLARI.map(kural => ({ kural, araliklar: eslesmeler(kural.desen, cumle) }));
  const kurallar = tumu.map(({ kural, araliklar }) => ({
    kural,
    araliklar: araliklar.filter(a => !tumu.some(o => o.kural !== kural && o.araliklar.some(b =>
      b.bas <= a.bas && a.son <= b.son && (b.son - b.bas) > (a.son - a.bas)))),
  })).filter(k => k.araliklar.length);

  // Yan cümleler
  const yanlar: Aralik[] = [];
  let bas = 0;
  for (const parca of cumle.split(';')) {
    yanlar.push({ bas, son: bas + parca.length });
    bas += parca.length + 1;
  }
  const yanIndeksi = (konum: number) => yanlar.findIndex(y => konum >= y.bas && konum <= y.son);

  const sahipler = new Map<TarihKurali, number[]>();
  for (const m of cumle.matchAll(YIL)) {
    const yil = Number(m[1]);
    const yilAraligi = { bas: m.index!, son: m.index! + m[0].length };
    const once = cumle.slice(0, yilAraligi.bas);
    const acik = once.lastIndexOf('(');
    let adaylar: typeof kurallar;
    if (acik > once.lastIndexOf(')')) {
      // Parantez içi: parantezin önündeki ad ("," ";" "(" ya da cümle başından)
      const sinir = Math.max(once.lastIndexOf(',', acik), once.lastIndexOf(';', acik), once.lastIndexOf('(', acik - 1)) + 1;
      adaylar = kurallar.filter(k => k.araliklar.some(a => a.bas >= sinir && a.son <= acik + 1));
    } else {
      let i = yanIndeksi(yilAraligi.bas);
      const yanda = (j: number) => kurallar.filter(k => k.araliklar.some(a => a.bas >= yanlar[j].bas && a.son <= yanlar[j].son));
      adaylar = yanda(i);
      while (!adaylar.length && i > 0 && OZNESIZ.test(cumle.slice(yanlar[i].bas, yanlar[i].son))) {
        i -= 1;
        adaylar = yanda(i);
      }
    }
    const yakinlik = (k: (typeof kurallar)[number]) => Math.min(...k.araliklar.map(a => uzaklik(a, yilAraligi)));
    const uyar = (k: TarihKurali) =>
      (k.baslangic === undefined || yil >= k.baslangic) && (k.bitis === undefined || yil <= k.bitis);
    for (const k of adaylar) {
      if (!uyar(k.kural)) {
        const d = yakinlik(k);
        if (adaylar.some(o => o !== k && uyar(o.kural) && yakinlik(o) < d)) continue;
      }
      sahipler.set(k.kural, [...(sahipler.get(k.kural) || []), yil]);
    }
  }
  return sahipler;
}

/**
 * Metindeki tarih çelişkileri — satır satır, satırda cümle cümle.
 *
 * Eskiden paragraf paragraf bakılıyordu; künye tek paragraf olduğu için
 * "* Kuruluş: 1957" ile "* Stat: Dirlik Stadı" aynı yerde sayılıyor, yanlış
 * uyarı çıkıyordu (Kemal, 29 Eylül gece: "çakışan bir şeyimiz yok").
 * Artık ad ile yıl aynı cümlede geçmeli; cümlede de yıl o ada ait olmalı
 * (`yilSahipleri`).
 */
export function tarihUyarilari(metin: string): TarihUyarisi[] {
  const cikti: TarihUyarisi[] = [];
  const gorulen = new Set<string>();
  const cumleler = (metin || '').split('\n').flatMap(satir => satir.split(/(?<=[.!?])\s+/));
  for (const paragraf of cumleler) {
    if (!paragraf.match(YIL)) continue;
    const sahipler = yilSahipleri(paragraf);
    for (const kural of TARIH_KURALLARI) {
      const yillar = sahipler.get(kural);
      if (!yillar?.length) continue;
      const uyan = (y: number) =>
        (kural.baslangic === undefined || y >= kural.baslangic)
        && (kural.bitis === undefined || y <= kural.bitis);
      // Cümlede kurala uyan bir yıl da varsa ("1950'lerden beri… stat
      // 1980'ler") o yıl yerin kendi tarihidir; öteki başka bir şeyin.
      if (yillar.some(uyan)) continue;
      // "otelden önce, 1923'te…" kuralı bozmaz: cümle o yerin öncesini
      // (ya da bitişten sonrasını) anlatıyor (2 Ekim, İskele yanlış alarmı)
      if (kural.baslangic !== undefined && /(?<!\p{L})(önce|öncesi|öncesinde|evvel)(?!\p{L})/iu.test(paragraf)) continue;
      if (kural.bitis !== undefined && /(?<!\p{L})(sonra|sonrası|sonrasında)(?!\p{L})/iu.test(paragraf)) continue;
      const celisen = yillar.find(y => !uyan(y));
      if (celisen === undefined) continue;
      const anahtar = `${kural.ad}|${celisen}`;
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      cikti.push({ kural, anahtar, yil: celisen, alinti: paragraf.trim().slice(0, 160) });
    }
  }
  return cikti;
}
