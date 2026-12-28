/**
 * Ajansın gönderi yazısını bölümlerine ayırır (24 Aralık, Kemal: "Görselleri ve postları KKM İçerik sayfasında
 * neden göremiyorum?"). Ajans `ozet`i tek yazı olarak yazar:
 *   "her zaman. TR: … — EN: … — #etiket #etiket"
 * İngilizce ve etiketler olmayabilir. Biçime uymayan yazı `duz` olarak, hiç dokunulmadan döner.
 * Kural: yalnız "TR:", "EN:" işaretleri ve aradaki uzun çizgiler düşer; başka hiçbir harf kaybolmaz.
 * Baş yazıda "Önce İngilizce" geçerse İngilizce üstte durur ve önce kopyalanır (DK Lite videoları; Kemal, 28 Aralık).
 * Saf; dosyaya yazmaz. Test: `gonderiYazisi.test.ts`.
 */
export interface GonderiYazisi {
  /** Baştaki zaman notu: "her zaman", "yayından sonra", "özel gün: …" */
  neZaman: string;
  /** Zaman notu olmayan baş yazı, ör. "TASLAK"; kopyalanmaz, ekranda ayrı görünür */
  not: string;
  tr: string;
  en: string;
  /** "#bir #iki"; yazıldığı gibi */
  etiketler: string;
  /** Biçime uymayan yazı, olduğu gibi; doluysa öbür alanlar boştur */
  duz: string;
}

const BOS: GonderiYazisi = { neZaman: '', not: '', tr: '', en: '', etiketler: '', duz: '' };
const ZAMAN = /^(her zaman|yayından önce|yayından sonra|özel gün)(?=$|[\s.:,;(])/i;
const isaretSayisi = (s: string, isaret: string) => s.match(new RegExp(`(^|\\s)${isaret}:`, 'g'))?.length || 0;

/** Baş yazı: "TASLAK · her zaman." → not "TASLAK", ne zaman "her zaman" */
function basiAyir(ham: string): Pick<GonderiYazisi, 'neZaman' | 'not'> {
  const bas = ham.trim().replace(/\.$/, '').trim();
  const parcalar = bas.split(/\s+·\s+/);
  const n = parcalar.findIndex(p => ZAMAN.test(p));
  if (n < 0) return { neZaman: '', not: bas };
  return { neZaman: parcalar.slice(n).join(' · '), not: parcalar.slice(0, n).join(' · ') };
}

export function gonderiYazisiCoz(ozet: string | undefined): GonderiYazisi {
  const ham = (ozet || '').trim();
  if (!ham) return { ...BOS };
  // İşaretler birer kez geçmeli; iki "TR:" varsa hangisinin yazı olduğu bilinmez
  if (isaretSayisi(ham, 'TR') !== 1 || isaretSayisi(ham, 'EN') > 1) return { ...BOS, duz: ham };
  const tr = /(^|\s)TR:/.exec(ham)!;
  let govde = ham.slice(tr.index + tr[0].length);
  let etiketler = '';
  const e = /\s+[—–]\s+(#\S+(?:\s+#\S+)*)$/.exec(govde);
  if (e) { etiketler = e[1]; govde = govde.slice(0, e.index); }
  let en = '';
  if (isaretSayisi(ham, 'EN')) {
    const i = /\s+[—–]\s+EN:/.exec(govde);
    if (!i) return { ...BOS, duz: ham };   // "EN:" var ama beklenen yerde değil
    en = govde.slice(i.index + i[0].length).trim();
    govde = govde.slice(0, i.index);
  }
  if (!govde.trim()) return { ...BOS, duz: ham };
  return { ...BOS, ...basiAyir(ham.slice(0, tr.index)), tr: govde.trim(), en, etiketler };
}

export const onceIngilizce = (y: GonderiYazisi): boolean => /(^|\s)Önce İngilizce(?=$|[\s.·])/.test(y.not);

export type KopyaDili = 'hepsi' | 'tr' | 'en';

/** Panoya gidecek yazı: seçilen dil ve etiketler, aralarında boş satır. Zaman notu ve "TASLAK" girmez */
export function kopyaMetni(y: GonderiYazisi, dil: KopyaDili = 'hepsi'): string {
  if (y.duz) return y.duz;
  const tr = dil !== 'en' && y.tr, en = dil !== 'tr' && y.en;
  return [...(onceIngilizce(y) ? [en, tr] : [tr, en]), y.etiketler].filter(Boolean).join('\n\n');
}
