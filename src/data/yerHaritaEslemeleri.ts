/**
 * Yer adları ↔ tek harita ek eşlemeleri (2 Aralık 2026, KKM gezisi not 11; Kemal: "Yer adları haritaya
 * bağlansın (çalıştığı yer, evi…); haritada karşılığı olmayanlar listelenir, nokta yerini Kemal seçer").
 *
 * Elle tutulan küçük tablolar; haritanın üretilmiş dosyalarına (`public/harita/`, `vikiYapilari.ts`) dokunmaz.
 * Kaynak: Kems Ajans `oneriler/yer-harita-eslesme-02-12-2026.md` ve Kemal'in cevapları
 * (`oneriler/soru-turu-cevaplari-02-12-2026.md`, Not 11). Okuyan: `lib/yerHaritaBagi.ts`.
 */

/**
 * Madde → harita yapısı: üreteçte maddesi başka bir maddeye bağlı olan yapı.
 * Küçükçetmi Çiftliği kulüp evine bağlanır (Kemal, 2 Aralık): çiftlik evi Küçükçetmi Sürek Kulübü'nün evidir.
 */
export const EK_YAPI_ESLEMESI: Record<string, string> = {
  // Küçükçetmi Çiftliği → Küçükçetmi Sürek Kulübü'nün kulüp evi
  madde_1791396429330: 'bina_surek'
};

/**
 * Aynı evde oturan kişiler (Kemal, 2 Aralık: "ev başına tek nokta"). Anahtar evin kalıcı kimliğidir
 * (taslaktaki noktanın anahtarı olur; ekranda ad olarak görünmez). Eşler ve "ebeveyniyle", "ailesinin evinde"
 * yazan kişiler ayrıca kurala göre aynı eve katılır (`yerHaritaBagi.ts` → `evGruplari`).
 */
export const EV_ORTAKLARI: Record<string, string[]> = {
  // İskele, aile evi (Ada, Cem, Sibel Alimyeri; Eylül ayrı evde)
  'alimyeri-aile-evi': ['madde_1791465411264', 'madde_1795530052034_unpox', 'madde_1795530052271_bhtt1'],
  // İskele, otelin yakını (Hasan, Mustafa, Hüseyin, Saadet Ercan)
  'ercan-evi': ['madde_1794206907354_usnma', 'madde_1795516070828_carnp', 'madde_1795530052503_woqzp', 'madde_1795519149479_37q3x']
};

/**
 * Künyede düz yazı kalan (maddesi olmayan) ama nokta alacak yerler (Kemal, 2 Aralık: "düz yazı üç yerden
 * yalnız bakkal nokta alır"). Satırın yazısı kişinin künyesinden okunur; ad konmaz.
 */
export const DUZ_YAZI_NOKTALARI: Array<{ anahtar: string; kisiId: string; alan: 'workplace' | 'evi'; mahalle: string }> = [
  // Kadir Özdemir → Çalıştığı yer: "Merkez Meydanı çarşısındaki bakkal"
  { anahtar: 'yer:bakkal-merkez-meydani', kisiId: 'madde_1795522002174_w1pxh', alan: 'workplace', mahalle: 'yer_merkez' }
];
