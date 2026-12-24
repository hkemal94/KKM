import assert from 'node:assert/strict';
import test from 'node:test';
import type { Item } from '../types';
import { asamasi, gonderiBilgisi, gonderiGuncelle, yeniGonderi, type GonderiBilgisi, type TiktokBilgisi } from './sosyal';
import {
  TIKTOK_HESAPLARI, driveDosyasiMi, enErkenZamanlama, kolBolumuVar, kolDegisenler, kolDurumu, kolEksikleri, kolGeriAl,
  koldaMi, kolaVer, zamanlandiYap
} from './tiktokKol';

const SIMDI = Date.parse('2027-01-01T09:00:00Z');
const VIDEO = 'https://drive.google.com/file/d/ornek-dosya/view?usp=sharing';
const TAMAM: TiktokBilgisi = { video: VIDEO, hesap: 'kems-company', ticari: 'yok', yapay: false };
const kart = (g: Partial<GonderiBilgisi> = {}, ek: Partial<Item> = {}) => ({
  ...yeniGonderi({ kanallar: ['tiktok'], tarih: '2027-01-05', saat: '19:00', hashtag: '#ornek', ...g }), id: 'g', status: 'Onaylandı', notes: 'Deneme metni', ...ek
}) as unknown as Item;
const uygula = (i: Item, t: TiktokBilgisi) => gonderiGuncelle(i, { tiktok: t });
const verilmis = () => { const k = kart({ tiktok: TAMAM }); return uygula(k, kolaVer(k, SIMDI)); };

test('bölüm yalnız onaylı ve TikTok işaretli gönderide', () => {
  assert.equal(kolBolumuVar(kart()), true);
  assert.equal(kolBolumuVar(kart({}, { status: 'Hazır' })), true, 'eski "Hazır" onaylıdır');
  assert.equal(kolBolumuVar(kart({}, { status: 'Onayda' })), false);
  assert.equal(kolBolumuVar(kart({ kanallar: ['youtube'] })), false);
  assert.equal(kolBolumuVar(kart({ paylasilan: ['tiktok'] })), false);
});

test('eksik olan yazar; seçimler önden doldurulmaz', () => {
  assert.deepEqual(kolEksikleri(kart({ saat: '' }, { notes: '', metadata: { gonderi: { kanallar: ['tiktok'], kanalAyri: true } } }), SIMDI),
    ['videonun Drive bağlantısı', 'kartın metni', 'gün ve saat', 'hesap', 'ticari içerik seçimi', 'yapay zekâ etiketi seçimi']);
  assert.deepEqual(kolEksikleri(kart({ tiktok: TAMAM }), SIMDI), []);
  assert.equal(kolEksikleri(kart({ tiktok: TAMAM, tarih: '2026-12-31' }), SIMDI).length, 1, 'geçmiş saat');
  assert.deepEqual(TIKTOK_HESAPLARI.map(h => h.id), ['kems-company', 'eylul-altunkaya']);
});

test('yalnız Drive dosyası', () => {
  for (const a of [VIDEO, 'https://drive.google.com/file/u/0/d/ornek/view', 'https://drive.google.com/open?id=ornek']) assert.equal(driveDosyasiMi(a), true, a);
  for (const a of ['', 'ornek.mp4', 'javascript:alert(1)', 'http://drive.google.com/file/d/ornek', 'https://drive.google.com.ornek.com/file/d/x', 'https://drive.google.com/drive/folders/ornek']) assert.equal(driveDosyasiMi(a), false, a);
});

test('ver, zamanla, geri al; aşama ve "Paylaşıldı" değişmez', () => {
  let k = verilmis();
  assert.deepEqual([kolDurumu(k), koldaMi(k), kolDegisenler(k)], ['kolda', true, []]);
  k = uygula(k, zamanlandiYap(k, SIMDI));
  assert.deepEqual([kolDurumu(k), koldaMi(k), asamasi(k), gonderiBilgisi(k).paylasilan], ['zamanlandi', false, 'Onaylandı', []]);
  k = uygula(k, kolGeriAl(k));
  assert.deepEqual([kolDurumu(k), kolDegisenler(k), gonderiBilgisi(k).tiktok?.yeniden], ['kolda', [], true]);
  k = uygula(k, kolGeriAl(k));
  assert.equal(kolDurumu(k), 'verilmedi');
  assert.equal(gonderiBilgisi(uygula(k, kolaVer(k, SIMDI))).tiktok?.yeniden, true, 'eskisi TikTok\'ta kalmış olabilir');
});

test('verildikten sonra değişen yazar, yeniden verince temizlenir', () => {
  const v = verilmis();
  const d = (g: Partial<GonderiBilgisi>, ek: Partial<Item> = {}) => kolDegisenler(gonderiGuncelle(v, g, ek));
  assert.deepEqual(d({}, { notes: 'Başka metin' }), ['yazı']);
  assert.deepEqual(d({ hashtag: '#baska' }), ['yazı']);
  assert.deepEqual(d({ saat: '20:00' }), ['gün ya da saat']);
  assert.deepEqual(d({ tiktok: { ...gonderiBilgisi(v).tiktok, video: VIDEO.replace('ornek', 'baska') } }), ['video']);
  assert.deepEqual(d({}, { status: 'Taslak' }), ['onay']);
  assert.deepEqual(d({ kanallar: ['youtube'] }), ['TikTok işareti']);
  assert.deepEqual(d({ not: 'kart notu', canva: 'x' }, { title: 'Başka ad' }), [], 'Kol\'u ilgilendirmeyen alan');
  const y = gonderiGuncelle(v, { saat: '20:00' });
  const t = kolaVer(y, SIMDI);
  assert.deepEqual([kolDegisenler(uygula(y, t)), t.yeniden], [[], true]);
});

test('TikTok sınırından ilerideki tarih not düşer, engel değil', () => {
  assert.equal(enErkenZamanlama('2027-01-11T09:00:00.000Z', SIMDI), null);
  assert.match(enErkenZamanlama('2027-01-20T16:00:00.000Z', SIMDI) || '', /10 Ocak/);
  assert.deepEqual(kolEksikleri(kart({ tiktok: TAMAM, tarih: '2027-03-01' }), SIMDI), []);
});

test('birleştirerek yazan kayıtta geri alınan durum geri gelmez', () => {
  // `saveItem` setDoc(merge) kullanır: nesnede olmayan alan sunucuda eski değeriyle kalır
  const birlestir = (eski: Item, t: TiktokBilgisi) => uygula(eski, { ...gonderiBilgisi(eski).tiktok, ...t });
  let k = verilmis();
  k = birlestir(k, zamanlandiYap(k, SIMDI));
  k = birlestir(k, kolGeriAl(k));
  assert.equal(kolDurumu(k), 'kolda');
  k = birlestir(k, zamanlandiYap(k, SIMDI));
  assert.equal(gonderiBilgisi(k).tiktok?.yeniden, false);
  k = birlestir(k, kolaVer(k, SIMDI));
  assert.equal(kolDurumu(k), 'kolda', 'yeniden verince zamanlandı kalkar');
  k = birlestir(k, kolGeriAl(k));
  assert.equal(kolDurumu(k), 'verilmedi');
});

test('kayda undefined ya da iç içe dizi yazılmaz', () => {
  const v = verilmis();
  for (const t of [gonderiBilgisi(v).tiktok!, zamanlandiYap(v, SIMDI), kolGeriAl(v), kolGeriAl(uygula(v, zamanlandiYap(v, SIMDI)))]) {
    assert.ok(Object.values(t).every(x => x !== undefined));
    assert.ok((t.iz || []).every(x => typeof x === 'string'));
  }
});
