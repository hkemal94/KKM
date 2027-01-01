// İçeriğin günü: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paylasimGunu, planGunu } from './icerikSonGonderi';

test('icerikSonGonderi: paylaşım günü yalnız Paylaşıldı satırında guncellendi', () => {
  assert.equal(paylasimGunu({ asama: 'paylasildi', tarih: '2026-11-01', guncellendi: '2026-11-20' }), '2026-11-20');
  assert.equal(paylasimGunu({ asama: 'paylasildi', tarih: '2026-11-25' }), '2026-11-25');
  assert.equal(paylasimGunu({ asama: 'hazir', tarih: '2026-11-01', guncellendi: '2026-11-20' }), '2026-11-01');
});

test('icerikSonGonderi: bozuk ya da yazılmamış plan günü boştur', () => {
  assert.deepEqual([planGunu({ gun: '2030-06-01' }), planGunu({}), planGunu({ gun: 'bozuk' })], ['2030-06-01', '', '']);
});
