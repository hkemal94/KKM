import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oyunBolumu, oyundaBekleyenler, satirinOyunu } from './oyundaBekleyenler';
import type { YapilacakSatiri } from './yapilacaklar';

// Uydurma satırlar; gerçek tablo gizli depodadır
const satir = (code: string, d: Partial<YapilacakSatiri> = {}): YapilacakSatiri => ({ code, cat: code[0], title: `Örnek ${code}`, status: 'acik', ...d });

test('oyunun bölümü deposundan, depo yoksa adından; tanınmayan oyunda boş', () => {
  assert.equal(oyunBolumu('hkemal94/DK-Lite'), 'D');
  assert.equal(oyunBolumu('https://github.com/hkemal94/minigolf'), 'E');
  assert.equal(oyunBolumu('', 'Düzada Cards Club'), 'F');
  assert.equal(oyunBolumu('hkemal94/DondumaciKizlar'), 'G');
  assert.equal(oyunBolumu(undefined, 'The Imperial Kemskoy'), 'H');
  assert.equal(oyunBolumu('hkemal94/baska-oyun', 'DK Lite'), null);
  assert.equal(oyunBolumu('', ''), null);
});

test('satırın oyunu bölümünden; V ve W satırlarında başlığın başındaki addan', () => {
  assert.equal(satirinOyunu(satir('D01')), 'D');
  assert.equal(satirinOyunu(satir('W02', { title: 'Minigolf: örnek soru' })), 'E');
  assert.equal(satirinOyunu(satir('V03', { title: 'DK Lite için örnek' })), 'D');
  assert.equal(satirinOyunu(satir('W04', { title: 'Örnek soru, Minigolf ile ilgili' })), null);
  assert.equal(satirinOyunu(satir('W05', { title: 'Minigolfçü örneği' })), null);
  assert.equal(satirinOyunu(satir('O06', { title: 'DK Lite tişörtü' })), null);
});

test('yalnız cevabı beklenen satırlar; önce faz, sonra tablodaki sıra', () => {
  const l = [
    satir('D01', { order: 1, phase: '2' }),
    satir('D02', { sent: true, bucket: 'kemal', order: 2, phase: '1' }),
    satir('D10', { sent: true, bucket: 'kemal', order: 1 }),
    satir('D03', { sent: true, bucket: 'kemal', order: 3 }),
    satir('D04', { sent: true, bucket: 'kol', takenBy: 'Kol' }),
    satir('D05', { sent: true }), satir('D09', { bucket: 'kemal', order: 4 }), satir('D11', { bucket: 'kems' }),
    satir('D06', { sent: true, bucket: 'park' }),
    satir('D07', { status: 'bitti' }),
    satir('D08', { sent: true, handled: true, bucket: 'kemal' }),
    satir('E09')
  ];
  assert.deepEqual(oyundaBekleyenler(l, 'D').map(s => s.code), ['D02', 'D10', 'D03', 'D09']);
  assert.deepEqual(oyundaBekleyenler(l, 'H'), []);
  assert.deepEqual(oyundaBekleyenler(l, null), []);
});
