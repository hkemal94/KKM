import { test } from 'node:test';
import assert from 'node:assert/strict';
import { denemeGirisleri, yatayOyunMu } from './oyunDenemesi';

test('Minigolf: önce Imperial denemeleri, sonra ana ekran (Kemal, 22 Aralık)', () => {
  const g = denemeGirisleri('hkemal94/minigolf');
  assert.deepEqual(g.map(x => x.ad), ['Imperial denemeleri (taslak)', 'Stadyum turu']);
  assert.deepEqual(g.map(x => x.adres), ['https://hkemal94.github.io/minigolf/?imperialOnizleme=1', 'https://hkemal94.github.io/minigolf/']);
});

test('hazır girişi olmayan oyun ana ekranla; oynanacak sürümü olmayanda alan yok', () => {
  assert.deepEqual(denemeGirisleri('hkemal94/DK-Lite'), [{ ad: 'Burada oyna', adres: 'https://hkemal94.github.io/DK-Lite/' }]);
  assert.deepEqual(denemeGirisleri('hkemal94/TheImperialKemskoy'), []);
  assert.deepEqual(denemeGirisleri(''), []);
  assert.deepEqual(denemeGirisleri('hkemal94/DK-Lite', 'http://ornek.test/'), []);
});

test('yalnız Dondurmacı Kızlar yatay', () => {
  assert.equal(yatayOyunMu('hkemal94/DondurmaciKizlar'), true);
  assert.equal(yatayOyunMu('hkemal94/minigolf'), false);
});
