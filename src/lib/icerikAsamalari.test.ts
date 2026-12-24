// İçerik aşamaları ve Video'daki Sırada / Beklemede listeleri: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AKIS, akisKomsulari, ASAMALAR, asamaYaz, beklemeyeAlinabilir, videoListeleri, type Asama, varsayilanAsama } from './icerikAsamalari';

const satir = (id: string, tur: string, asama: Asama, tarih = '2026-12-01') => ({ id, tur, asama, tarih });

test('icerikAsamalari: Beklemede Fikir ile Taslak arasında, akışın dışında', () => {
  assert.deepEqual(ASAMALAR.map(a => a.id), ['fikir', 'beklemede', 'taslak', 'hazir', 'paylasildi']);
  assert.ok(!AKIS.includes('beklemede'));
  assert.deepEqual(akisKomsulari('fikir'), { onceki: undefined, sonraki: 'taslak' });
  assert.deepEqual(akisKomsulari('taslak'), { onceki: 'fikir', sonraki: 'hazir' });
  assert.deepEqual(akisKomsulari('paylasildi'), { onceki: 'hazir', sonraki: undefined });
  assert.deepEqual(akisKomsulari('beklemede'), {});
});

test('icerikAsamalari: yalnız fikir beklemeye alınır', () => {
  assert.equal(beklemeyeAlinabilir('fikir'), true);
  for (const a of ['beklemede', 'taslak', 'hazir', 'paylasildi'] as Asama[]) assert.equal(beklemeyeAlinabilir(a), false);
});

test('icerikAsamalari: Video listeleri yalnız video ve short, eskiden yeniye', () => {
  const l = videoListeleri([
    satir('a', 'video', 'fikir', '2026-12-02'),
    satir('b', 'short', 'fikir', '2026-11-30'),
    satir('c', 'gonderi', 'fikir'),
    satir('d', 'video', 'beklemede'),
    satir('e', 'hikaye', 'beklemede'),
    satir('f', 'video', 'taslak'),
  ]);
  assert.deepEqual(l.sirada.map(s => s.id), ['b', 'a']);
  assert.deepEqual(l.beklemede.map(s => s.id), ['d']);
  assert.deepEqual(videoListeleri([]), { sirada: [], beklemede: [] });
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

test('icerikAsamalari: açılışta hazır varsa Hazır, yoksa Fikir', () => {
  assert.equal(varsayilanAsama([{ asama: 'fikir' }, { asama: 'hazir' }]), 'hazir');
  assert.equal(varsayilanAsama([{ asama: 'taslak' }]), 'fikir');
  assert.equal(varsayilanAsama([]), 'fikir');
});
