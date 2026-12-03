/**
 * Haftada 3 taslak gönderi (2 Aralık, Kemal; KKM gezisi not 21, 5. adım).
 * Yalnız Kems Company. Ajansın Sosyal Medya Yapımcısı, Zamanlayıcı'da Kemal'in
 * seçtiği gecelerde bu hafta 3'ü bulmadıysa bir gönderi taslağı açar
 * (`kkm/icerik.json`, 'fikir' aşamasında). Profil kartı "Bu hafta: n/3" yazar.
 *
 * Saf; dosyaya yazmaz. Ajansın `araclar/gece_turu.py hafta-taslak` komutuyla
 * aynı kural: profil tutar, tür gönderi, getiren ajan (Kemal'in eklediği
 * 'kemal' sayılmaz), açıldığı gün bu ISO haftasında (Pazartesi–Pazar). Aşaması
 * sonradan değişmiş satır da sayılır; silinen sayılmaz.
 */

export const HAFTALIK_HEDEF = 3;
export const HAFTALIK_PROFIL = 'kems-company';

/** ISO yıl ve hafta, yerel güne göre ('2026-H49') */
export function isoHaftaAnahtari(t: Date): string {
  const d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
  const gun = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - gun); // haftanın Perşembesi yılı belirler
  const yil = d.getUTCFullYear();
  const hafta = Math.ceil(((d.getTime() - Date.UTC(yil, 0, 1)) / 86400000 + 1) / 7);
  return `${yil}-H${hafta}`;
}

interface HaftalikSatir { profil: string; tur: string; kaynak?: string; tarih: string }

/** Bu ISO haftasında ajansın açtığı gönderi satırları */
export function haftaTaslaklari<T extends HaftalikSatir>(satirlar: T[], profilId: string, simdi = new Date()): T[] {
  const bu = isoHaftaAnahtari(simdi);
  return satirlar.filter(s => {
    if (s.profil !== profilId || s.tur !== 'gonderi' || !s.kaynak || s.kaynak === 'kemal') return false;
    const t = new Date(s.tarih);
    return !Number.isNaN(t.getTime()) && isoHaftaAnahtari(t) === bu;
  });
}

export const haftaTaslakSayisi = (satirlar: HaftalikSatir[], profilId: string, simdi = new Date()): number =>
  haftaTaslaklari(satirlar, profilId, simdi).length;
