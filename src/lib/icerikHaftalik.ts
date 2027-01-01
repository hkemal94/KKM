/** İçerik satırının haftası (`hafta`, ajansın okuduğu alan). Saf. Test: `icerikHaftalik.test.ts`. */

/** ISO yıl ve hafta, yerel güne göre ('2026-W49') */
export function isoHaftaKodu(t: Date): string {
  const d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
  const gun = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - gun); // haftanın Perşembesi yılı belirler
  const yil = d.getUTCFullYear();
  const hafta = Math.ceil(((d.getTime() - Date.UTC(yil, 0, 1)) / 86400000 + 1) / 7);
  return `${yil}-W${String(hafta).padStart(2, '0')}`;
}
