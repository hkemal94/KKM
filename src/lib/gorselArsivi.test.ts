// Görsel arşivi denemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dosyaNotu, geceGorselleri, gunlereAyir, mesaiDaliTarihi, mesaiGorselleri, onizlemeYolu } from './gorselArsivi';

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
