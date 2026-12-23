// Yaşayan harita kartının denemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { kisaGiris, rakimsiz } from './yasayanHarita';

const madde = (id: string, title: string, notes = '', metadata: Item['metadata'] = {}): Item => ({
  id, title, notes, metadata, area: 'duzada', type: 'mekân', status: '', priority: 'orta', tags: [], links: [], images: [],
  createdAt: 0, updatedAt: 0, archived: false, isProposal: false, userId: 'u'
} as unknown as Item);

const items = [
  madde('viki_mekan_fener', 'Deniz Feneri', 'Deniz feneri · Liman Mahallesi · 69 m rakım\n* Bekçilik: Bekçi fenerin yanındaki evde yaşardı'),
  madde('marka_1782600611254_j7gg5', 'Küçükçetmi Sürek Kulübü', 'Kulüp.'),
  madde('madde_1791396429330', 'Küçükçetmi Çiftliği'),
  madde('viki_mekan_dirlik_stadi', 'Dirlik Stadı', '', { haritaBinaId: 'bina_stad' }),
  madde('mekan_1791406291488_7jtvw', 'Düzada Jandarma Karakolu', 'Düzada Jandarma Karakolu, Merkez Mahallesi\'nde, Belediye Binası\'nın yanındadır.'),
  madde('m_baska', 'Bağlı yapı')
];

test('rakım kartta görünmez', () => {
  assert.equal(rakimsiz('Deniz feneri · Liman Mahallesi · 69 m rakım'), 'Deniz feneri · Liman Mahallesi');
  assert.equal(rakimsiz('Ev, rakım: 120 m'), 'Ev');
  assert.ok(!/rakım|69/.test(kisaGiris(items[0])));
  assert.match(kisaGiris(items[0]), /Bekçilik/);
});

test('kartın künye satırları: en çok 3, rakımsız, "Bilinmiyor"suz', async () => {
  const { kunyeSatirlari } = await import('./yasayanHarita');
  const m = madde('madde_1791557701651', 'Efendi Kuruyemiş',
    '* Tür: Dükkân\n* Mahalle: Liman Mahallesi\n* Rakım: 31 m\n* Kurucu: Bilinmiyor\n* Faaliyette: 2020\n* Sahibi: X\n\nKuruyemiş dükkânı.');
  assert.deepEqual(kunyeSatirlari(m), ['Tür: Dükkân', 'Faaliyette: 2020', 'Sahibi: X']);
  assert.deepEqual(kunyeSatirlari(madde('m', 'Künyesiz', 'Yalnız metin.')), []);
});

test('Liman ve İskele eşlemesi: iskele ve mendirek cins adla, maddesiz', async () => {
  const { ESLEME, kartMaddesi } = await import('./yasayanHarita');
  for (const id of ['iskele_dondurmaci', 'iskele_imperial', 'iskele_eski_feribot', 'iskele_su_sporlari']) {
    assert.equal(ESLEME[id].ad, 'İskele');
    assert.equal(kartMaddesi(id, null), undefined);
  }
  assert.equal(ESLEME.mendirek_liman.ad, 'Mendirek');
  assert.equal(kartMaddesi('yapi_efendi_kuruyemis', null), 'madde_1791557701651');
  assert.equal(kartMaddesi('yapi_rum_mezarligi', 'baska'), 'baska');
});

test('Merkez, Stadyum, Çiftlik eşlemesi: maddesiz yerler cins adla, dokununca açılır', async () => {
  const { ESLEME, kartMaddesi, kartAcar } = await import('./yasayanHarita');
  assert.equal(ESLEME.yapi_merkez_mezarligi.ad, 'Mezarlık');
  assert.equal(ESLEME.yapi_gozetleme_kulesi.ad, 'Yangın gözetleme kulesi');
  assert.equal(ESLEME.yapi_antik_surlar.ad, 'Antik yerleşim duvarları');
  for (const id of ['yapi_merkez_mezarligi', 'yapi_gozetleme_kulesi', 'yapi_antik_surlar', 'yapi_fener_bekci_evi']) {
    assert.equal(kartMaddesi(id, null), undefined);
    assert.ok(kartAcar({ id, vikiId: null }));
  }
  // Eski, veride olmayan kimlik kalktı
  assert.equal(ESLEME.bina_fener_evi, undefined);
  assert.equal(kartMaddesi('yapi_merkez_camii', null), 'mekan_1791406290403_o0m2j');
  // Merkez çarşısı (Kemal, 5 Aralık gece): beş dükkân maddesiz, adları Kemal'den (22 ve 23 Aralık); eşlemede olmayan dükkân kart açmaz
  const carsi: Record<string, string> = {
    ev_ara_merkez_81ccdf_sol_25: 'Derya Bakkal', yapi_merkez_firini: 'Çınar Fırını', ev_ara_merkez_bcc326_sag_121: 'Terzi Nebahat',
    ev_sokak_merkez_c7ab40_sol_122: 'Çarşı Kasabı', ev_sokak_merkez_631b4f_sag_19: 'Berber Sinan'
  };
  // Liman'daki öbür kafe; Dondurmacı Kızlar ayrı yapı, kendi maddesiyle açılır
  assert.equal(ESLEME.yapi_liman_kordonu_kafe.ad, 'Kordon Kahvesi');
  assert.equal(kartMaddesi('bina_liman_kafe', null), 'viki_mekan_liman_kafe');
  for (const [id, ad] of Object.entries(carsi)) {
    assert.equal(ESLEME[id].ad, ad);
    assert.equal(kartMaddesi(id, null), undefined);
    assert.ok(kartAcar({ id, vikiId: null }));
  }
  assert.ok(!kartAcar({ id: 'ev_sokak_merkez_69028c_sag_88', vikiId: null }));
  // Fırının 23 Aralık'a kadarki yeri artık sıradan yapı; çarşının beş kartı da haritada olan bir yapıda
  assert.ok(!kartAcar({ id: 'ev_sokak_merkez_177458_sol_17', vikiId: null }));
  const { readFileSync } = await import('node:fs');
  const haritada = new Set(JSON.parse(readFileSync('public/harita/duzada-yapilar.geojson', 'utf8')).features.map((f: { properties: { id?: string } }) => f.properties.id));
  for (const id of Object.keys(carsi)) assert.ok(haritada.has(id), `${id} haritada yok`);
  assert.ok(kartAcar({ id: 'ev_x', vikiId: null, oturanli: true }));
});

test('maddesiz yerin kart görseli eşlemeden; maddenin görseli önce gelir (6 Aralık)', async () => {
  const { kartGorseliSec, ESLEME } = await import('./yasayanHarita');
  const { existsSync } = await import('node:fs');
  const beklenen: Record<string, string> = {
    iskele_dondurmaci: '/viki/harita-liman-dondurmaci-kizlar-iskelesi.jpg',
    yapi_merkez_mezarligi: '/viki/harita-merkez-mezarlik.jpg',
    yapi_gozetleme_kulesi: '/viki/harita-ada-tepesi-yangin-gozetleme-kulesi.jpg',
    yapi_antik_surlar: '/viki/harita-ada-tepesi-antik-yerlesim-duvarlari.jpg',
    ev_ara_merkez_81ccdf_sol_25: '/viki/harita-merkez-carsi-dukkanlari.jpg',
    // 7 Aralık: İskele'nin üç iskelesi ve çarşının dört dükkânı
    iskele_imperial: '/viki/harita-iskele-otel-iskelesi.jpg',
    iskele_eski_feribot: '/viki/harita-iskele-eski-feribot-iskelesi.jpg',
    iskele_su_sporlari: '/viki/harita-iskele-su-sporlari-iskelesi.jpg',
    yapi_merkez_firini: '/viki/harita-merkez-firin.jpg',
    ev_ara_merkez_bcc326_sag_121: '/viki/harita-merkez-terzi.jpg',
    ev_sokak_merkez_c7ab40_sol_122: '/viki/harita-merkez-kasap.jpg',
    ev_sokak_merkez_631b4f_sag_19: '/viki/harita-merkez-berber.jpg'
  };
  for (const [id, yol] of Object.entries(beklenen)) {
    assert.equal(kartGorseliSec(id, undefined), yol);
    assert.ok(existsSync(`public${yol}`), `${yol} dosyası yok`);
  }
  // Her eşleme görseli sitede var
  for (const [id, e] of Object.entries(ESLEME)) if (e.gorsel) assert.ok(existsSync(`public${e.gorsel}`), id);
  assert.equal(kartGorseliSec('yapi_efendi_kuruyemis', '/viki/cizim-efendi-kuruyemis.jpg'), '/viki/cizim-efendi-kuruyemis.jpg');
  // Görseli olmayan maddesiz yer görselsiz açılır
  assert.equal(kartGorseliSec('mendirek_iskele', undefined), undefined);
  // Çarşı çizimi yalnız Bakkal'da (Kemal, 6 Aralık); dört dükkânın her biri kendi çizimiyle (7 Aralık)
  const dukkanGorselleri = ['ev_ara_merkez_81ccdf_sol_25', 'yapi_merkez_firini', 'ev_ara_merkez_bcc326_sag_121',
    'ev_sokak_merkez_c7ab40_sol_122', 'ev_sokak_merkez_631b4f_sag_19'].map(id => ESLEME[id].gorsel);
  assert.equal(new Set(dukkanGorselleri).size, 5);
});

test('oyunu olan mekânın kartında "Oyunu aç": adres Oyunlar ekranının verisinden', async () => {
  const { mekaninOyunu } = await import('./yasayanHarita');
  const oyun = (id: string, title: string, depo: string): Item => ({ ...madde(id, title, '', { depo }), type: 'oyun_tanitim' } as Item);
  const kayitlar = [oyun('o1', 'Dondurmacı Kızlar', 'hkemal94/DondumaciKizlar'), oyun('o2', 'DK Lite', 'https://github.com/hkemal94/dk-lite')];
  assert.deepEqual(mekaninOyunu({ id: 'viki_mekan_liman_kafe', title: 'Dondurmacı Kızlar' }, kayitlar),
    { ad: 'Dondurmacı Kızlar', adres: 'https://hkemal94.github.io/DondurmaciKizlar/' });
  assert.equal(mekaninOyunu({ id: 'viki_mekan_meyhane', title: 'Sade Meyhane' }, kayitlar)?.adres, 'https://hkemal94.github.io/DK-Lite/');
  // Oyun kartı yoksa bilinen adresler tablosu (Oyna düğmesiyle aynı)
  assert.equal(mekaninOyunu({ id: 'viki_mekan_dirlik_stadi', title: 'Dirlik Stadı' }, [])?.adres, 'https://hkemal94.github.io/minigolf/');
  assert.equal(mekaninOyunu({ id: 'kemskoy_hotel', title: 'The Imperial Kemsköy' }, [])?.adres, 'https://hkemal94.github.io/TheImperialKemskoy/');
  // Kimlik tutmazsa adıyla
  assert.equal(mekaninOyunu({ id: 'baska_id', title: 'sade meyhane' }, [])?.adres, 'https://hkemal94.github.io/DK-Lite/');
  // Oyunu olmayan mekân: düğme yok
  assert.equal(mekaninOyunu({ id: 'viki_mekan_fener', title: 'Deniz Feneri' }, kayitlar), null);
});

test('yerler (14 Aralık): meydan viki bağından, mahalle mahalle eşlemesinden, zirve ve plaj birebir adla', async () => {
  const { yerMaddesi } = await import('./yasayanHarita');
  const yer = (id: string, ad: string, tur: string, vikiId: string | null = null) => ({ id, ad, tur, vikiId });
  const liste = [
    madde('meydan_1791406291222_rjnix', 'Merkez Meydanı'),
    { ...madde('region_liman', 'Liman Mahallesi'), type: 'yer' } as Item,
    madde('tepe_madde', 'Ada Tepesi'),
    madde('plaj_madde', 'Kuzey Plajı'),
    madde('kisi_1', 'Kuzey Sırtı'),
    madde('arsivli', 'Fener Burnu')
  ];
  (liste[4] as { type: string }).type = 'kisi';
  (liste[5] as { archived: boolean }).archived = true;
  assert.equal(yerMaddesi(yer('meydan_1791406291222_rjnix', 'Merkez Meydanı', 'meydan', 'meydan_1791406291222_rjnix'), liste)?.id, 'meydan_1791406291222_rjnix');
  assert.equal(yerMaddesi(yer('yer_liman', 'Liman Mahallesi', 'mahalle'), liste)?.id, 'region_liman');
  assert.equal(yerMaddesi(yer('tepe_ana', 'Ada Tepesi', 'zirve'), liste)?.id, 'tepe_madde');
  assert.equal(yerMaddesi(yer('kuzey_plaji_kiyi', 'Kuzey Plajı', 'plaj'), liste)?.id, 'plaj_madde');
  // Kişi ve arşivdeki madde eşlenmez; bulunamazsa kart yalnız adla açılır
  assert.equal(yerMaddesi(yer('tepe_kuzey', 'Kuzey Sırtı', 'zirve'), liste), undefined);
  assert.equal(yerMaddesi(yer('tepe_bati', 'Fener Burnu', 'zirve'), liste), undefined);
});

test('yerin dokunma yeri: küçük yerler önce, mahalle yalnız uzaktan, yol yok', async () => {
  const { yerBul } = await import('../components/harita/tek/yerler');
  const kare = (x: number, z: number, r: number): [number, number][] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r], [x - r, z - r]];
  const yerler = [
    { anahtar: 'yer:yer_merkez', id: 'yer_merkez', ad: 'Merkez Mahallesi', tur: 'mahalle' as const, merkez: [0, 0] as [number, number], kot: 0, vikiId: null, mahalle: null, alanlar: [kare(0, 0, 2000)], hat: [] },
    { anahtar: 'yer:m', id: 'm', ad: 'Merkez Meydanı', tur: 'meydan' as const, merkez: [100, 100] as [number, number], kot: 0, vikiId: 'm', mahalle: 'yer_merkez', alanlar: [kare(100, 100, 30)], hat: [] },
    { anahtar: 'yer:tepe_ana', id: 'tepe_ana', ad: 'Ada Tepesi', tur: 'zirve' as const, merkez: [1000, 1000] as [number, number], kot: 742, vikiId: null, mahalle: 'yer_merkez', alanlar: [], hat: [] },
    { anahtar: 'yer:p', id: 'p', ad: 'Kuzey Plajı', tur: 'plaj' as const, merkez: [-1500, 0] as [number, number], kot: 0, vikiId: null, mahalle: null, alanlar: [], hat: [[-1500, -300], [-1500, 300]] as [number, number][] }
  ];
  assert.equal(yerBul(yerler, [110, 95], 500, 1400)?.anahtar, 'yer:m');
  assert.equal(yerBul(yerler, [1040, 1000], 800, 1400)?.anahtar, 'yer:tepe_ana');
  assert.equal(yerBul(yerler, [-1490, 200], 500, 1400)?.anahtar, 'yer:p');
  // Yakında boş zemin kartı kapatır; uzaktan mahallenin içi mahalleyi açar
  assert.equal(yerBul(yerler, [500, -500], 800, 1400), null);
  assert.equal(yerBul(yerler, [500, -500], 5000, 1400)?.anahtar, 'yer:yer_merkez');
});
