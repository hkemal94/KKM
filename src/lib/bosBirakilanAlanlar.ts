/**
 * Kemal'in bilerek boş bıraktığı künye alanları (28 Aralık viki soru turu, 30 Aralık'ta eklendi).
 * Bu alanlar soru olarak çıkmaz, eksik ve taslak sayımına girmez, ajana giden öneri isteğine yazılmaz.
 * Künyede boş görünür ve elle doldurulabilir. Kayda bir şey yazılmaz. Anahtar maddenin kimliğidir.
 */
const BOS_BIRAKILANLAR: Readonly<Record<string, readonly string[]>> = {
  madde_1794206907765_5782j: ['aile', 'evi'], // Burcu Sönmez
  madde_1794206907668_tnnpe: ['aile', 'evi'], // Yaşar Doğan
  madde_1794206907562_6qz91: ['aile', 'evi', 'workplace'], // Necdet Soydan
  madde_1795530051262_pbay7: ['kisiler', 'gelis', 'mekanlar'], // Atabey Ailesi
  madde_1795522002430_xi2eu: ['workplace'], // İsmail Demir
  madde_1795519150356_ou4hy: ['workplace'], // Elif Yılmaz
  madde_1796294960530_00qr8: ['aile'], // Melek Aksoy
  madde_1797323729244_5e8yo: ['aile'], // Sinan Kaya
  madde_1797323726002_bujs6: ['aile'], // Cemil Ataman
  madde_1797323727128_gnvzc: ['aile', 'soyadi'], // Müzeyyen
  madde_1796737207926: ['mekanlar'], // Yıldız Ailesi
  kems_company: ['leader'], // Kems Company
  madde_1795501914241_aw8g0: ['adinKokeni'], // Küçükkuyu (kaynak bulunursa yazılır)
};

export const bilerekBosMu = (maddeId: string, alanId: string): boolean => !!BOS_BIRAKILANLAR[maddeId]?.includes(alanId);

/** Listenin tamamı (madde kimliği, alan kimliği) */
export const bosBirakilanlar = (): Array<[string, string]> =>
  Object.entries(BOS_BIRAKILANLAR).flatMap(([id, alanlar]) => alanlar.map((a): [string, string] => [id, a]));
