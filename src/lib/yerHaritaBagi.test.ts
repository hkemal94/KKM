// Yer adları ↔ tek harita (2 Aralık, not 11): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { evGruplari, kisiYerleri, maddeninYapisi, mahalleKimligi, noktaBekleyenler, yazidanMadde } from './yerHaritaBagi';

const madde = (id: string, title: string, type: string, metadata: Record<string, unknown> = {}): Item => ({
  id, title, type: type as Item['type'], area: 'duzada', status: 'Fikir', priority: 'orta', tags: [], links: [], notes: '',
  images: [], createdAt: 0, updatedAt: 0, archived: false, isProposal: false, userId: 'u', metadata
});
const kisi = (id: string, title: string, profile: Record<string, string>, ek: Record<string, unknown> = {}) =>
  madde(id, title, 'kisi', { profile, ...ek });
const bag = (type: string, targetId: string) => ({ type, targetId });

// Tablodaki kimlikler (EV_ORTAKLARI, DUZ_YAZI_NOKTALARI, EK_YAPI_ESLEMESI)
const ADA = 'madde_1791465411264', CEM = 'madde_1795530052034_unpox', SIBEL = 'madde_1795530052271_bhtt1';
const KADIR = 'madde_1795522002174_w1pxh';
const CIFTLIK = 'madde_1791396429330';

const items: Item[] = [
  madde('viki_mekan_meyhane', 'Sade Meyhane', 'mekân'),
  madde('mekan_x', 'Merkez Pazarı', 'mekân'),
  madde(CIFTLIK, 'Küçükçetmi Çiftliği', 'mekân'),
  madde('kemskoy_hotel', 'The Imperial Kemsköy', 'mekân'),
  madde('mekan_yapisiz', 'Yapısız Dükkân', 'mekân'),
  kisi('eylul', 'Eylül Alimyeri', { evi: "İskele Mahallesi'nde, ayrı bir evde", workplace: 'Sade Meyhane' },
    { haritaEvi: 'konut_179', region: 'İskele Mahallesi', relations: [bag('sahibi', 'viki_mekan_meyhane'), bag('ebeveyni', CEM)] }),
  kisi(ADA, 'Ada Alimyeri', { evi: 'Kemsköy Caddesi’ne bağlı numaralı bir sokakta' }, { region: 'İskele Mahallesi', relations: [bag('ebeveyni', CEM)] }),
  kisi(CEM, 'Cem Alimyeri', { evi: "İskele'de, aile evinde" }, { region: 'İskele Mahallesi', relations: [bag('eşi', SIBEL)] }),
  kisi(SIBEL, 'Sibel Alimyeri', { evi: "İskele'de, aile evinde" }, { region: 'İskele Mahallesi' }),
  kisi('mehmet', 'Mehmet Yılmaz', { evi: 'müstakil' }, { haritaEvi: 'ev_10', region: 'Stadyum Mahallesi', relations: [bag('eşi', 'zeynep')] }),
  kisi('zeynep', 'Zeynep Öztürk Yılmaz', { evi: 'müstakil' }, { haritaEvi: 'ev_10', region: 'Stadyum Mahallesi' }),
  kisi('elif', 'Elif Yılmaz', { evi: "Stadyum Mahallesi'nde, ebeveyniyle müstakil bir evde" }, { region: 'Stadyum Mahallesi', relations: [bag('ebeveyni', 'mehmet')] }),
  kisi('orhan', 'Orhan Yıldız', { evi: "İskele'de, kendi evinde" }, { region: 'İskele Mahallesi' }),
  kisi('feriha', 'Feriha Yıldız', { evi: "İskele'de, eşinin evinde" }, { region: 'İskele Mahallesi', relations: [bag('eşi', 'orhan')] }),
  kisi('ali', 'Ali Eskibey', { evi: "Küçükçetmi Çiftliği'nde, kulüp evinin yanındaki ayrı bir evde", workplace: 'Küçükçetmi Çiftliği (sahibi)' },
    { region: 'Çiftlik Mahallesi', relations: [bag('sahibi', CIFTLIK)] }),
  kisi(KADIR, 'Kadir Özdemir', { evi: "Merkez'de, ailesinin evinde", workplace: 'Merkez Meydanı çarşısındaki bakkal' }, { region: 'Merkez Mahallesi' }),
  kisi('derya', 'Derya Özdemir', { evi: "Merkez'de ailesinin evinde" }, { region: 'Merkez Mahallesi', relations: [bag('ebeveyni', KADIR), bag('çalışanı', 'kemskoy_hotel')] }),
  kisi('burcu', 'Burcu Sönmez', { evi: 'anakarada' }, { region: 'Adada oturmaz' }),
  kisi('evsiz', 'Evi Yazmayan', {}, { region: 'Merkez Mahallesi' })
];

test('mahalle kimliği: yazılışlar', () => {
  assert.equal(mahalleKimligi('İskele Mahallesi'), 'yer_iskele');
  assert.equal(mahalleKimligi('iskele'), 'yer_iskele');
  assert.equal(mahalleKimligi('Çiftlik'), 'yer_ciftlik');
  assert.equal(mahalleKimligi('Adada oturmaz'), null);
  assert.equal(mahalleKimligi(undefined), null);
});

test('maddenin yapısı: viki bağı, haritaBinaId, ek eşleme (Küçükçetmi Çiftliği → kulüp evi)', () => {
  assert.equal(maddeninYapisi(madde('viki_mekan_meyhane', 'Sade Meyhane', 'mekân')), 'bina_meyhane');
  assert.equal(maddeninYapisi(madde('m', 'X', 'mekân', { haritaBinaId: 'bina_q' })), 'bina_q');
  assert.equal(maddeninYapisi(madde(CIFTLIK, 'Küçükçetmi Çiftliği', 'mekân')), 'bina_surek');
  assert.equal(maddeninYapisi(madde('mekan_yapisiz', 'Yapısız Dükkân', 'mekân')), null);
});

test('künye yazısından madde: parantez atılır, kişiler sayılmaz', () => {
  assert.equal(yazidanMadde('Küçükçetmi Çiftliği (sahibi)', items)?.id, CIFTLIK);
  assert.equal(yazidanMadde('sade meyhane', items)?.id, 'viki_mekan_meyhane');
  assert.equal(yazidanMadde('Eylül Alimyeri', items), null);
  assert.equal(yazidanMadde('Kooperatif (üye)', items), null);
});

test('ev grupları: tablo, eşler, ebeveyniyle; "ayrı" yazan katılmaz', () => {
  const g = evGruplari(items);
  const grup = (id: string) => g.find(x => x.kisiler.some(k => k.id === id))!;
  assert.deepEqual(grup(ADA).kisiler.map(k => k.id).sort(), [ADA, CEM, SIBEL].sort());
  assert.equal(grup(ADA).anahtar, 'ev:alimyeri-aile-evi');
  assert.equal(grup('eylul').kisiler.length, 1, 'Eylül ayrı evde');
  assert.equal(grup('eylul').ev, 'konut_179');
  assert.equal(grup('elif').ev, 'ev_10', 'Elif ebeveyniyle: ebeveynin evi');
  assert.deepEqual(grup('feriha').kisiler.map(k => k.id).sort(), ['feriha', 'orhan']);
  assert.deepEqual(grup('derya').kisiler.map(k => k.id).sort(), ['derya', KADIR].sort());
  assert.ok(!g.some(x => x.kisiler.some(k => k.id === 'evsiz')), 'evi yazmayan sayılmaz');
});

test('ev grupları: haritada iki ayrı eve bağlı eşler birleşmez', () => {
  const l = [
    kisi('a', 'A', { evi: 'x' }, { haritaEvi: 'e1', relations: [bag('eşi', 'b')] }),
    kisi('b', 'B', { evi: 'y' }, { haritaEvi: 'e2' })
  ];
  assert.equal(evGruplari(l).length, 2);
});

test('kişinin yerleri: ev, çalıştığı yer (bağ ya da yazı), sahibi; yapısı olmayan yok', () => {
  const eylul = kisiYerleri(items.find(i => i.id === 'eylul')!, items);
  assert.deepEqual(eylul.map(y => [y.alan, y.yapi]), [['evi', 'konut_179'], ['workplace', 'bina_meyhane'], ['sahibi', 'bina_meyhane']]);
  const ali = kisiYerleri(items.find(i => i.id === 'ali')!, items);
  assert.deepEqual(ali.map(y => [y.alan, y.yapi]), [['workplace', 'bina_surek'], ['sahibi', 'bina_surek']]);
  const elif = kisiYerleri(items.find(i => i.id === 'elif')!, items);
  assert.deepEqual(elif.map(y => [y.alan, y.yapi, y.dolayli]), [['evi', 'ev_10', true]]);
  const derya = kisiYerleri(items.find(i => i.id === 'derya')!, items);
  assert.deepEqual(derya.map(y => [y.alan, y.yapi]), [['workplace', 'bina_imperial']]);
  assert.deepEqual(kisiYerleri(items.find(i => i.id === 'viki_mekan_meyhane')!, items), []);
});

test('nokta bekleyenler: ev başına tek satır, Ali Eskibey kulüp evinin yakınında, bakkal; adada oturmayan yok', () => {
  const l = noktaBekleyenler(items);
  const anahtarlar = l.map(x => x.anahtar);
  assert.equal(new Set(anahtarlar).size, anahtarlar.length, 'anahtarlar tekil');
  const alimyeri = l.find(x => x.anahtar === 'ev:alimyeri-aile-evi')!;
  assert.equal(alimyeri.kisiler.length, 3);
  assert.equal(alimyeri.mahalle, 'yer_iskele');
  const ali = l.find(x => x.kisiler.some(k => k.id === 'ali'))!;
  assert.equal(ali.yakin, 'bina_surek');
  assert.equal(ali.mahalle, 'yer_ciftlik');
  const bakkal = l.find(x => x.anahtar === 'yer:bakkal-merkez-meydani')!;
  assert.equal(bakkal.baslik, 'Merkez Meydanı çarşısındaki bakkal');
  assert.equal(bakkal.tur, 'yer');
  assert.ok(!l.some(x => x.kisiler.some(k => ['eylul', 'elif', 'mehmet', 'burcu'].includes(k.id))), 'haritada evi olan ve adada oturmayan yok');
  // Merkez önce gelir (mahalle sırası)
  assert.equal(l[0].mahalle, 'yer_merkez');
});

test('nokta bekleyenler: iki kez hesaplanınca aynı (kayda yazmaz, saf)', () => {
  assert.deepEqual(noktaBekleyenler(items), noktaBekleyenler(items));
});
