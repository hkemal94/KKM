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
  // Eşlemede olmayan adsız dükkân kart açmaz (eşleştirme ayrı iş)
  assert.ok(!kartAcar({ id: 'ev_ara_merkez_81ccdf_sol_25', vikiId: null }));
  assert.ok(kartAcar({ id: 'ev_x', vikiId: null, oturanli: true }));
});
