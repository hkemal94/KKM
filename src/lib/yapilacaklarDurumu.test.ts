// Yapılacaklar tablosunun ekran durumu: biriktirme, taslak, çakışma, düşen yazma: `npm test`
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { GithubHatasi } from './oyunAyarlari';
import type { Okunan } from './yapilacaklarDeposu';
import { birlestir, yeniSatir, type Bekleyen, type YapilacaklarDosyasi } from './yapilacaklar';
import { BIRIKTIRME_MS, tabloKur } from './yapilacaklarDurumu';

const bosal = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
function kur(yer = new Map<string, string>()) {
  const depo = {
    dosya: { surum: 1, guncellendi: '', satirlar: [{ code: 'A01', cat: 'A', title: 'Bir' }, { code: 'A02', cat: 'A', title: 'İki' }], notlar: [] } as YapilacaklarDosyasi,
    surum: 1, yazmalar: [] as Bekleyen[], hata: null as Error | null, resimler: [] as string[], eskiOkuma: null as Okunan | null
  };
  const t = tabloKur({
    anahtar: () => 'x',
    oku: async () => {
      if (depo.hata) throw depo.hata;
      return depo.eskiOkuma || { tur: 'dosya', dosya: depo.dosya, sha: `s${depo.surum}`, etag: `e${depo.surum}` };
    },
    yaz: async (_, b) => {
      if (depo.hata) throw depo.hata;
      depo.yazmalar.push(b);
      const s = birlestir(depo.dosya, b);
      const eskiSha = `s${depo.surum}`;
      depo.dosya = s.dosya; depo.surum++;
      return { dosya: s.dosya, sha: `s${depo.surum}`, eskiSha, eksik: s.eksik, cakisan: s.cakisan };
    },
    gorselYaz: async (_, ad) => { if (depo.hata) throw depo.hata; depo.resimler.push(ad); },
    sakla: { al: k => yer.get(k) ?? null, koy: (k, d) => { if (d === null) yer.delete(k); else yer.set(k, d); } }
  });
  return { depo, t, yer };
}

test('tıklamalar biriktirilip tek yazmayla gider; Gönder beklemez', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { depo, t } = kur();
    await t.oku();
    t.satir('A01', { status: 'yap' }); t.satir('A02', { status: 'bitti' });
    assert.equal(t.durum().tablo!.satirlar[0].status, 'yap');
    assert.equal(t.durum().kayit, 'bekliyor');
    mock.timers.tick(BIRIKTIRME_MS - 1); await bosal();
    assert.equal(depo.yazmalar.length, 0);
    mock.timers.tick(1); await bosal();
    assert.equal(depo.yazmalar.length, 1);
    assert.equal(t.durum().kayit, 'kaydedildi');
    t.satir('A01', { sent: true }, true); await bosal();
    assert.equal(depo.yazmalar.length, 2);
  } finally { mock.timers.reset(); }
});

test('düşen yazma: taslak durur, sayfa yeniden açılınca görünür ve gider', async () => {
  const { depo, t, yer } = kur();
  await t.oku();
  depo.hata = new TypeError('Failed to fetch');
  t.satir('A01', { comment: 'çevrimdışı not' }, true);
  await t.yaz();
  assert.equal(t.durum().kayit, 'hata');
  assert.match(t.durum().kayitHatasi!, /internet/);
  const t2 = kur(yer);
  assert.equal(t2.t.durum().tablo!.satirlar[0].comment, 'çevrimdışı not'); // ağ olmadan, son hâl + taslak
  await t2.t.yaz();
  assert.equal(t2.depo.dosya.satirlar[0].comment, 'çevrimdışı not');
  assert.equal(yer.has('kkm-yapilacaklar-taslak'), false);
});

test('bağlantı gelince sıradaki tur kendiliğinden yazar; izin hatasında yazmaz', async () => {
  const { depo, t } = kur();
  await t.oku();
  depo.hata = new TypeError('x'); t.satir('A01', { status: 'yap' }, true); await t.yaz();
  depo.hata = null; await t.tik();
  assert.equal(depo.yazmalar.length, 1);
  depo.hata = new GithubHatasi(403, 'izin yok'); t.satir('A01', { status: 'bitti' }, true); await t.yaz();
  depo.hata = null; await t.tik();
  assert.equal(depo.yazmalar.length, 1);
  assert.equal(t.durum().tablo!.satirlar[0].status, 'bitti'); // ekranda durur
  await t.yaz(); // "Yeniden dene"
  assert.equal(depo.yazmalar.length, 2);
});

test('yazmadan sonra GitHub eski sürümü verirse ekran geri dönmez; Kems\'in yeni hâli gelir', async () => {
  const { depo, t } = kur();
  await t.oku();
  const eski: Okunan = { tur: 'dosya', dosya: depo.dosya, sha: 's1', etag: 'e1' };
  t.satir('A01', { status: 'yap' }, true); await t.yaz();
  depo.eskiOkuma = eski; await t.oku();
  assert.equal(t.durum().tablo!.satirlar[0].status, 'yap');
  depo.eskiOkuma = null; depo.surum++;
  depo.dosya = { ...depo.dosya, satirlar: depo.dosya.satirlar.map(s => ({ ...s, takenBy: 'Kems' })) };
  await t.oku();
  assert.deepEqual([t.durum().tablo!.satirlar[0].status, t.durum().tablo!.satirlar[0].takenBy], ['yap', 'Kems']);
});

test('tablo yok: boş durum; yazma sürerken gelen değişiklik kaybolmaz', async () => {
  const { depo, t } = kur();
  depo.eskiOkuma = { tur: 'yok' }; await t.oku();
  assert.deepEqual([t.durum().yok, t.durum().tablo], [true, null]);
  depo.eskiOkuma = null; await t.oku();
  assert.equal(t.durum().yok, false);
  t.satir('A01', { comment: 'bir' }, true);
  t.satir('A01', { comment: 'iki' });
  await t.yaz(); await bosal();
  assert.equal(depo.dosya.satirlar[0].comment, 'iki');
  assert.equal(t.durum().bekleyen, 0);
});

test('görsel önce yüklenir, sonra satıra girer; düşerse yeniden denenir', async () => {
  const { depo, t } = kur();
  await t.oku();
  depo.hata = new TypeError('x');
  await t.gorselEkle(t.durum().tablo!.satirlar[0], 'data:image/webp;base64,QUJD');
  assert.equal(t.durum().gorseller.length, 1);
  assert.ok(t.durum().gorseller[0].hata);
  depo.hata = null;
  await t.gorselYeniden(t.durum().gorseller[0].ad); await t.yaz();
  assert.match(depo.resimler[0], /^A01-\d+\.webp$/);
  assert.deepEqual(depo.dosya.satirlar[0].images, depo.resimler);
  assert.equal(t.durum().gorseller.length, 0);
});

test('yeni satır hemen kodunu alır', async () => {
  const { depo, t } = kur();
  await t.oku();
  const [s] = t.satirEkle([yeniSatir('A', 'Üç', '', new Date())]);
  assert.equal(s.code, 'A03');
  await t.yaz();
  assert.equal(depo.dosya.satirlar.length, 3);
});
