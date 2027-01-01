// İçerik aşamaları: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AKIS, asamaAdi, asamaYaz, type Asama } from './icerikAsamalari';

const satir = (id: string, tur: string, asama: Asama, tarih = '2026-12-01') => ({ id, tur, asama, tarih });

test('icerikAsamalari: Beklemede akışın dışında', () => {
  assert.deepEqual(AKIS.map(asamaAdi), ['Fikir', 'Taslak', 'Hazır', 'Paylaşıldı']);
  assert.equal(asamaAdi('beklemede'), 'Beklemede');
});

test('icerikAsamalari: asamaYaz yalnız o satırı değiştirir, ikinci basışta bir şey yapmaz', () => {
  const ilk = [{ ...satir('a', 'video', 'fikir') }, { ...satir('b', 'video', 'fikir') }];
  const bir = asamaYaz(ilk, 'a', 'beklemede', 'Z1');
  assert.equal(bir[0].asama, 'beklemede');
  assert.equal((bir[0] as { guncellendi?: string }).guncellendi, 'Z1');
  assert.equal(bir[1], ilk[1]);
  assert.equal(ilk[0].asama, 'fikir');
  assert.equal(asamaYaz(bir, 'a', 'beklemede', 'Z2'), bir);
  assert.equal(asamaYaz(bir, 'yok', 'fikir', 'Z2'), bir);
  const geri = asamaYaz(bir, 'a', 'fikir', 'Z3');
  assert.equal(geri[0].asama, 'fikir');
});
