// İçeriğin önizleme yolları: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onizlemeYollari } from './icerikTakvimi';

test('icerikTakvimi: önizleme yolları', () => {
  assert.deepEqual(onizlemeYollari({}), []);
  assert.deepEqual(onizlemeYollari({ onizleme: '/icerik-onizleme/ic-a.jpg' }), ['icerik-onizleme/ic-a.jpg']);
  assert.deepEqual(onizlemeYollari({ onizleme: 'x.jpg', onizlemeler: ['a.jpg', ' b.jpg ', '', 3, 'a.jpg'] }), ['a.jpg', 'b.jpg']);
  assert.deepEqual(onizlemeYollari({ onizleme: 'x.jpg', onizlemeler: [] }), ['x.jpg']);   // boş dizi: tek resme düşer
  assert.deepEqual(onizlemeYollari({ onizleme: '  ', onizlemeler: 'a.jpg' }), []);
});
