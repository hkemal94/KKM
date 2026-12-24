// Görsel arşivi denemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dosyaNotu, ekranGoruntusuMu, geceGorselleri, gunlereAyir, klasorTarihi, mesaiDaliTarihi, mesaiGorselleri, onizlemeYolu } from './gorselArsivi';

test('mesai dalının tarihi', () => {
  assert.equal(mesaiDaliTarihi('mesai-05-12-2026'), '2026-12-05');
  assert.equal(mesaiDaliTarihi('mesai-5-12-2026'), null);
  assert.equal(mesaiDaliTarihi('claude/mesai-05-12-2026'), null);
  assert.equal(mesaiDaliTarihi('mesai-05-13-2026'), null);
});

test('mesai görselleri: yalnız mesai/<ajan>/<dosya>, önizleme varsa yolu', () => {
  const l = mesaiGorselleri('mesai-05-12-2026', [
    'mesai/sosyal-medya-yapimcisi/gonderi-h49-1.png',
    'mesai/sosyal-medya-yapimcisi/gonderi-h49-1.md',
    'mesai/merch-tasarimcisi/rozet-01.png',
    'onizleme/mesai/merch-tasarimcisi/rozet-01.jpg',
    'raporlar/x/ekran.png',
    'mesai/a/b/derin.png'
  ]);
  assert.deepEqual(l.map(g => g.yol), ['mesai/merch-tasarimcisi/rozet-01.png', 'mesai/sosyal-medya-yapimcisi/gonderi-h49-1.png']);
  assert.equal(l[0].onizleme, 'onizleme/mesai/merch-tasarimcisi/rozet-01.jpg');
  assert.equal(l[1].onizleme, undefined);
  assert.equal(l[1].ajan, 'sosyal-medya-yapimcisi');
  assert.equal(l[1].tarih, '2026-12-05');
  assert.equal(l[1].kaynak, 'mesai');
  assert.equal(dosyaNotu('a/b/gonderi-h49_1.png'), 'gonderi h49 1');
  assert.equal(onizlemeYolu('gorseller/2026-12-03/pul-x.png'), 'onizleme/gorseller/2026-12-03/pul-x.jpg');
});

test('gece turu ve mesai aynı günde: gün üstte en yeni, gün içinde önce gece', () => {
  const gece = geceGorselleri({ gorselDali: 'gece-turu-gorseller', turlar: [
    { tarih: '2026-12-05', ajanlar: [], gorseller: [{ yol: 'gorseller/2026-12-05/a.jpg', baslik: 'Pul', ajan: 'illustrator', onizleme: 'onizleme/gorseller/2026-12-05/a.jpg' }] },
    { tarih: '2026-12-03', ajanlar: [], gorseller: [{ yol: 'gorseller/2026-12-03/b.jpg' }] },
    { tarih: '2026-12-04', ajanlar: [], gorseller: [] }
  ] });
  assert.equal(gece.length, 2);
  assert.equal(gece[0].not, 'Pul');
  assert.equal(gece[1].ajan, '');
  const mesai = mesaiGorselleri('mesai-05-12-2026', ['mesai/illustrator/c.png']);
  const gunler = gunlereAyir([...mesai, ...gece]);
  assert.deepEqual(gunler.map(g => g.tarih), ['2026-12-05', '2026-12-03']);
  assert.deepEqual(gunler[0].gorseller.map(g => g.kaynak), ['gece', 'mesai']);
  assert.deepEqual(geceGorselleri(null), []);
});

test('mesai klasörü günse: gün klasörden, ajan boş; kadroda olmayan klasör ajan sayılmaz', () => {
  const l = mesaiGorselleri('mesai-22-12-2030', ['mesai/24-12/uydurma.png', 'mesai/02-01/uydurma.png', 'mesai/merch-tasarimcisi/rozet.png', 'mesai/ornek/x.png']);
  const bul = (k: string) => l.find(g => g.yol.startsWith(`mesai/${k}/`))!;
  assert.deepEqual([bul('24-12').tarih, bul('24-12').ajan], ['2030-12-24', '']);
  assert.equal(bul('02-01').tarih, '2031-01-02');
  assert.deepEqual([bul('merch-tasarimcisi').tarih, bul('merch-tasarimcisi').ajan], ['2030-12-22', 'merch-tasarimcisi']);
  assert.deepEqual([bul('ornek').tarih, bul('ornek').ajan], ['2030-12-22', '']);
  assert.equal(klasorTarihi('04-12', '2030-12-05'), '2030-12-04');
  assert.equal(klasorTarihi('31-02', '2030-12-05'), null);
  assert.equal(klasorTarihi('45-12', '2030-12-05'), null);
});

test('ekran görüntüsü: yalnız yolun açıkça söylediği; emin olunmayan taslak kalır', () => {
  for (const y of ['mesai/24-12/ornek-oyun-1.0.3-acilis.png', 'mesai/a/masa-390x844.png', 'mesai/a/oyun-kaydi-karesi-2.jpg', 'mesai/a/ekran-goruntusu.png']) assert.equal(ekranGoruntusuMu(y), true, y);
  assert.equal(ekranGoruntusuMu('g/x.jpg', 'Oyunun ekran görüntüsü'), true);
  assert.equal(ekranGoruntusuMu('mesai/oyun-gelistiricisi/3-ayarlar.png', '', 'oyun-gelistiricisi'), true);
  for (const y of ['mesai/a/gonderi-h49-1.png', 'g/pul-2030-05-liman.jpg', 'g/ornek-lobi-v4.jpg', 'mesai/a/acilis-ekrani.png', 'mesai/a/afis-1080x1350.png', 'mesai/a/ornek-1.0.3-kapak.png', 'mesai/a/ekran-goruntusu-taslagi.png']) assert.equal(ekranGoruntusuMu(y), false, y);
  assert.equal(ekranGoruntusuMu('mesai/oyun-gelistiricisi/yeni-ikon.png', '', 'oyun-gelistiricisi'), false);
});
