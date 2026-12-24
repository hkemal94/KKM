// Profil kartındaki son gönderi seçimi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunYazisi, planGunu, profilSonGonderi } from './icerikSonGonderi';
import type { Asama } from './icerikAsamalari';

const s = (id: string, asama: Asama, tarih: string, guncellendi?: string, profil = 'p1') =>
  ({ id, profil, asama, tarih, ...(guncellendi ? { guncellendi } : {}) });

test('icerikSonGonderi: paylaşılanların en yenisi, paylaşım günü guncellendi', () => {
  const l = [
    s('a', 'paylasildi', '2026-11-01', '2026-11-20'),
    s('b', 'paylasildi', '2026-11-10', '2026-11-15'),
    s('c', 'paylasildi', '2026-11-25'),
    s('d', 'hazir', '2026-12-01'),
    s('e', 'paylasildi', '2026-12-02', undefined, 'p2'),
  ];
  assert.equal(profilSonGonderi(l, 'p1').son?.id, 'c');
  assert.equal(profilSonGonderi(l, 'p1').siradaki, undefined);
  assert.equal(profilSonGonderi(l, 'p2').son?.id, 'e');
});

test('icerikSonGonderi: paylaşılan yoksa yayına en yakın, aynı aşamada en eski', () => {
  const l = [
    s('f1', 'fikir', '2026-11-01'),
    s('t2', 'taslak', '2026-11-20'),
    s('t1', 'taslak', '2026-11-05'),
    s('b', 'beklemede', '2026-10-01'),
  ];
  assert.deepEqual(profilSonGonderi(l, 'p1'), { siradaki: l[2] });
  assert.equal(profilSonGonderi([...l, s('h', 'hazir', '2026-12-01')], 'p1').siradaki?.id, 'h');
  assert.equal(profilSonGonderi([s('f', 'fikir', '2026-12-01'), s('f0', 'fikir', '2026-11-01')], 'p1').siradaki?.id, 'f0');
});

test('icerikSonGonderi: beklemedeki sıraya girmez, boş profil boş döner', () => {
  assert.deepEqual(profilSonGonderi([s('b', 'beklemede', '2026-11-01')], 'p1'), {});
  assert.deepEqual(profilSonGonderi([], 'p1'), {});
  assert.deepEqual(profilSonGonderi([s('a', 'paylasildi', '2026-11-01')], 'yok'), {});
});

test('icerikSonGonderi: planı geçmiş satır sıradaki değil; plan günü en yakın olan önce', () => {
  const simdi = new Date('2030-05-15T09:00:00Z'); // Çarşamba, 2030-W20
  const p = (id: string, d: { gun?: string; hafta?: string }) => ({ ...s(id, 'fikir', '2030-05-01'), ...d });
  const gecmis = [p('g', { gun: '2030-05-14' }), p('h', { hafta: '2030-W19' })];
  assert.deepEqual(profilSonGonderi(gecmis, 'p1', simdi), {});
  const l = [...gecmis, p('plansiz', {}), p('uzak', { gun: '2030-06-01' }), p('bugun', { gun: '2030-05-15' })];
  assert.equal(profilSonGonderi(l, 'p1', simdi).siradaki?.id, 'bugun');
  assert.equal(profilSonGonderi([p('bu', { hafta: '2030-W20' })], 'p1', simdi).siradaki?.id, 'bu');
  assert.deepEqual([planGunu(l[3]), planGunu(l[2]), planGunu({ gun: 'bozuk' })], ['2030-06-01', '', '']);
});

test('icerikSonGonderi: gün yazısı', () => {
  assert.equal(gunYazisi('2026-12-03T10:00:00Z'), '3 Aralık 2026');
  assert.equal(gunYazisi('bozuk'), '');
});
