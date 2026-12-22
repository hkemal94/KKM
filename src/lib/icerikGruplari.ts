/**
 * İçerik fikirlerini konusuna göre toplar (22 Aralık, Kemal: "oyuna, konuya göre gruplu"). Konu başlığın başından okunur:
 * "DK Lite · Yılbaşı", "Minigolf: Bir vuruş daha?". Başa yazılan "Stok 2 ·" konu sayılmaz. Tek kalan konular "Diğer"de.
 * Saf iş; başlık ve dosya değişmez, yalnız ekranda toplanır.
 */
export const DIGER_GRUP = 'Diğer';
export interface IcerikGrubu<T> { ad: string; satirlar: Array<{ i: T; /** Grubun adı çıkmış başlık */ kisa: string }> }

const AYRAC = /\s+·\s+|:\s+/;
const kucuk = (s: string) => s.trim().toLocaleLowerCase('tr');

function konusu(baslik: string): { konu: string; kisa: string } | null {
  const b = baslik.trim().replace(/^stok\s*\d*\s*(·|:)\s*/i, '');
  const m = AYRAC.exec(b);
  const kisa = m ? b.slice(m.index + m[0].length).trim() : '';
  return m && m.index > 0 && kisa ? { konu: b.slice(0, m.index).trim(), kisa } : null;
}

/** Gruplar dosyadaki sırayla, "Diğer" en sonda. Gruplanacak bir şey yoksa tek grup (adı "Diğer") */
export function icerikGruplari<T extends { baslik: string }>(liste: T[]): Array<IcerikGrubu<T>> {
  const m = new Map<string, IcerikGrubu<T>>();
  const diger: IcerikGrubu<T> = { ad: DIGER_GRUP, satirlar: [] };
  const sayi = new Map<string, number>();
  for (const i of liste) { const k = konusu(i.baslik); if (k) sayi.set(kucuk(k.konu), (sayi.get(kucuk(k.konu)) || 0) + 1); }
  for (const i of liste) {
    const k = konusu(i.baslik);
    if (!k || (sayi.get(kucuk(k.konu)) || 0) < 2) { diger.satirlar.push({ i, kisa: i.baslik }); continue; }
    const g = m.get(kucuk(k.konu)) || { ad: k.konu, satirlar: [] };
    g.satirlar.push({ i, kisa: k.kisa.charAt(0).toLocaleUpperCase('tr') + k.kisa.slice(1) });
    m.set(kucuk(k.konu), g);
  }
  return [...m.values(), ...(diger.satirlar.length ? [diger] : [])];
}
