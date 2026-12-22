import { test } from 'node:test';
import assert from 'node:assert/strict';
import { icerikGruplari } from './icerikGruplari';

const g = (...b: string[]) => icerikGruplari(b.map(baslik => ({ baslik }))).map(x => [x.ad, x.satirlar.map(s => s.kisa)]);

test('fikirler başlığın başındaki konuya göre; Stok numarası konu değil; tek kalan Diğer\'de, sonda', () => {
  assert.deepEqual(g('Tek başına bir fikir', 'Örnek A · ilk gönderi', 'Örnek B: Bir vuruş daha?', 'Stok 2 · Örnek A: ikinci', 'örnek b · son', 'Örnek C: yalnız', 'Stok 3 · Tanışma'), [
    ['Örnek A', ['İlk gönderi', 'İkinci']],
    ['Örnek B', ['Bir vuruş daha?', 'Son']],
    ['Diğer', ['Tek başına bir fikir', 'Örnek C: yalnız', 'Stok 3 · Tanışma']]
  ]);
});

test('gruplanacak bir şey yoksa tek grup; boş liste boş; ayraç başta ya da sonda ise konu yok', () => {
  assert.deepEqual(g('Bir', 'İki', ': üç', 'Dört: '), [['Diğer', ['Bir', 'İki', ': üç', 'Dört: ']]]);
  assert.deepEqual(g(), []);
});
