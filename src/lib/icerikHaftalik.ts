/**
 * Haftada 3 taslak gönderi (2 Aralık, Kemal; KKM gezisi not 21, 5. adım).
 * Yalnız Kems Company. Ajansın Sosyal Medya Yapımcısı, Zamanlayıcı'da Kemal'in
 * seçtiği gecelerde bu hafta 3'ü bulmadıysa bir gönderi taslağı açar
 * (`kkm/icerik.json`, 'fikir' aşamasında). Profil kartı "Bu hafta: n/3" yazar.
 *
 * Saf; dosyaya yazmaz. Ajansın `araclar/gece_turu.py hafta-taslak` komutuyla
 * aynı kural: profil tutar, tür gönderi ya da karusel, getiren ajan (Kemal'in eklediği
 * 'kemal' sayılmaz), haftası bu ISO haftası (Pazartesi–Pazar). Aşaması
 * sonradan değişmiş satır da sayılır; silinen sayılmaz.
 *
 * 6 Aralık (Kemal: "Diğer haftaları bilmiyorum"): satırın isteğe bağlı `hafta`
 * alanı (ISO hafta, "2026-W50") varsa satır o haftanındır; yoksa açıldığı günün
 * haftası sayılır (eski satırlar). Takvim aynı haftayı kullanır (`icerikTakvimi.ts`).
 */

export const HAFTALIK_HEDEF = 3;
export const HAFTALIK_PROFIL = 'kems-company';

/** ISO yıl ve hafta, yerel güne göre ('2026-W49') */
export function isoHaftaKodu(t: Date): string {
  const d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
  const gun = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - gun); // haftanın Perşembesi yılı belirler
  const yil = d.getUTCFullYear();
  const hafta = Math.ceil(((d.getTime() - Date.UTC(yil, 0, 1)) / 86400000 + 1) / 7);
  return `${yil}-W${String(hafta).padStart(2, '0')}`;
}

/** O yılın ISO hafta sayısı (52 ya da 53): 28 Aralık her zaman son haftadadır */
const yilinHaftaSayisi = (yil: number) => Number(isoHaftaKodu(new Date(yil, 11, 28)).slice(-2));

/**
 * `hafta` alanını okur: "2026-W50", "2026-w5", "2026-H50" → "2026-W50".
 * Bozuk ya da olmayan hafta (ör. 2026-W60) null.
 */
export function haftaKoduCoz(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const m = /^\s*(\d{4})-?[WwHh](\d{1,2})\s*$/.exec(v);
  if (!m) return null;
  const yil = Number(m[1]);
  const hafta = Number(m[2]);
  if (hafta < 1 || hafta > yilinHaftaSayisi(yil)) return null;
  return `${yil}-W${String(hafta).padStart(2, '0')}`;
}

/** Haftanın Pazartesisi (yerel gün, saat 00:00) */
export function haftaPazartesi(kod: string): Date {
  const k = haftaKoduCoz(kod);
  if (!k) throw new Error(`hafta okunamadı: ${kod}`);
  const yil = Number(k.slice(0, 4));
  const hafta = Number(k.slice(-2));
  const d4 = new Date(yil, 0, 4); // 4 Ocak her zaman 1. haftada
  const pzt = new Date(yil, 0, 4 - ((d4.getDay() || 7) - 1));
  return new Date(pzt.getFullYear(), pzt.getMonth(), pzt.getDate() + (hafta - 1) * 7);
}

/** n hafta sonrası (n eksi ise öncesi) */
export function haftaKaydir(kod: string, n: number): string {
  const p = haftaPazartesi(kod);
  return isoHaftaKodu(new Date(p.getFullYear(), p.getMonth(), p.getDate() + n * 7));
}

/**
 * Kemal'in gördüğü hafta adı (8 Aralık, Kemal: "49. hafta" gibi numara yazılmaz):
 * "7–13 Aralık haftası", ay değişirse "30 Kasım–6 Aralık haftası"; haftanın
 * Pazar'ı bu yıldan değilse sonuna yıl ("28 Aralık–3 Ocak haftası 2027").
 * Kod içindeki anahtar ISO kalır ("2026-W50").
 */
export function haftaAraligiYazisi(kod: string, simdi: Date = new Date()): string {
  const p = haftaPazartesi(kod);
  const z = new Date(p.getFullYear(), p.getMonth(), p.getDate() + 6);
  const ay = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'long' });
  const aralik = p.getMonth() === z.getMonth() ? `${p.getDate()}–${z.getDate()} ${ay(z)}` : `${p.getDate()} ${ay(p)}–${z.getDate()} ${ay(z)}`;
  return `${aralik} haftası${z.getFullYear() !== simdi.getFullYear() ? ` ${z.getFullYear()}` : ''}`;
}

interface HaftalikSatir { profil: string; tur: string; kaynak?: string; tarih: string; hafta?: unknown }

/** Satırın haftası: `hafta` alanı geçerliyse o, yoksa açıldığı gün; ikisi de yoksa null */
export function sayimHaftasi(s: Pick<HaftalikSatir, 'tarih' | 'hafta'>): string | null {
  const h = haftaKoduCoz(s.hafta);
  if (h) return h;
  const t = new Date(s.tarih);
  return Number.isNaN(t.getTime()) ? null : isoHaftaKodu(t);
}

/** Haftalık hedefe sayılan satır mı (profil, gönderi, ajansın açtığı) */
export const hedefeSayilir = (s: HaftalikSatir, profilId: string): boolean =>
  s.profil === profilId && (s.tur === 'gonderi' || s.tur === 'karusel') && !!s.kaynak && s.kaynak !== 'kemal';

/** Verilen ISO haftasında ajansın açtığı gönderi satırları */
export function haftaninTaslaklari<T extends HaftalikSatir>(satirlar: T[], profilId: string, kod: string): T[] {
  return satirlar.filter(s => hedefeSayilir(s, profilId) && sayimHaftasi(s) === kod);
}

/** Bu ISO haftasında ajansın açtığı gönderi satırları */
export const haftaTaslaklari = <T extends HaftalikSatir>(satirlar: T[], profilId: string, simdi = new Date()): T[] =>
  haftaninTaslaklari(satirlar, profilId, isoHaftaKodu(simdi));

export const haftaTaslakSayisi = (satirlar: HaftalikSatir[], profilId: string, simdi = new Date()): number =>
  haftaTaslaklari(satirlar, profilId, simdi).length;
