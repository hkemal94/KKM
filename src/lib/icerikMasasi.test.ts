// Stüdyo → Akış ve takvim: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { akis, ayGunleri, ayinUzunlari, ayKaydir, gunDegistir, guneKonabilir, guneUygun, gununOzelleri, gunuGecti, ilkBosGun, rafAdi, takvimGunu, yaklasanlar } from './icerikMasasi';
import type { Icerik } from './icerikProfilleri';
import type { OzelGun } from './ozelGunler';

const B = '2030-01-10';
const i = (id: string, asama: Icerik['asama'], d: Partial<Icerik> = {}): Icerik => ({ id, profil: 'p1', tur: 'gonderi', kanallar: ['instagram'], baslik: id, asama, tarih: '2030-01-01T00:00:00Z', ...d });
const o = (ad: string, baslangic: string, bitis = baslangic, d: Partial<OzelGun> = {}): OzelGun => ({ id: ad, ad, tur: 'ozel', baslangic, bitis, ...d });
const idler = (l: Icerik[]) => l.map(x => x.id);

test('icerikMasasi: ay sayfası tam haftalardan oluşur', () => {
  const g = ayGunleri('2027-01');
  assert.deepEqual([g[0], g.at(-1), g.length], ['2026-12-28', '2027-01-31', 35]);
  assert.equal(ayGunleri('2027-02').length, 28);
  assert.deepEqual([ayKaydir('2026-12', 1), ayKaydir('2027-01', -1)], ['2027-01', '2026-12']);
});

test('icerikMasasi: günü geçen; paylaşılan, beklemede ve bugünkü geçmiş sayılmaz', () => {
  const l = [i('a', 'hazir', { gun: '2030-01-09' }), i('b', 'hazir', { gun: B }), i('c', 'paylasildi', { gun: '2030-01-02' }), i('d', 'beklemede', { gun: '2030-01-02' }), i('e', 'fikir', { gun: '2030-01-02' }), i('f', 'taslak')];
  assert.deepEqual(idler(l.filter(x => gunuGecti(x, B))), ['a', 'e']);
  assert.deepEqual([takvimGunu(l[3]), takvimGunu(i('g', 'paylasildi', { guncellendi: '2030-01-05T09:00:00Z' }))], ['', '2030-01-05']);
});

test('icerikMasasi: akış en yeniden eskiye; günü geçen ve günsüz hazır girmez', () => {
  assert.deepEqual(idler(akis([i('p', 'paylasildi', { gun: '2030-01-02' }), i('gec', 'hazir', { gun: '2030-01-03' }), i('h1', 'hazir', { gun: '2030-01-12' }), i('h2', 'hazir', { gun: '2030-01-20' }), i('yok', 'hazir'), i('t', 'taslak', { gun: '2030-01-15' })], B)), ['h2', 'h1', 'p']);
});

test('icerikMasasi: gün değişince haftası da değişir, kalkınca ikisi de kalkar; öbür satırlara dokunulmaz', () => {
  const l = [i('a', 'hazir', { gun: '2026-12-31', hafta: '2026-W53' }), i('b', 'hazir', { gun: '2026-12-30' })];
  const y = gunDegistir(l, 'a', '2027-01-08', 'z');
  assert.deepEqual([y[0].gun, y[0].hafta, y[0].guncellendi, y[0].asama], ['2027-01-08', '2027-W01', 'z', 'hazir']);
  assert.equal(y[1], l[1]);
  const k = gunDegistir(l, 'a', '', 'z')[0];
  assert.ok(!('gun' in k) && !('hafta' in k));
});

test('icerikMasasi: ilk boş gün yalnız o hesabın doluluğuna bakar', () => {
  const l = [i('a', 'hazir', { gun: B }), i('b', 'taslak', { gun: '2030-01-11' }), i('c', 'hazir', { gun: '2030-01-12', profil: 'p2' })];
  assert.deepEqual([ilkBosGun(l, 'p1', B), ilkBosGun(l, 'p2', B)], ['2030-01-12', B]);
});

test('icerikMasasi: uzun gelenek güne değil aya yazılır', () => {
  const l = [o('Hasat', '2030-01-01', '2030-02-20'), o('Bayram', '2030-01-14', '2030-01-16')];
  assert.deepEqual(gununOzelleri(l, '2030-01-15').map(x => x.ad), ['Bayram']);
  assert.deepEqual(gununOzelleri(l, '2030-01-17'), []);
  assert.deepEqual(ayinUzunlari(l, '2030-02').map(x => x.ad), ['Hasat']);
  assert.deepEqual(ayinUzunlari(l, '2030-03'), []);
});

test('icerikMasasi: güne uygun içerik adındaki ayırt edici sözle bulunur', () => {
  const sev = o('Sevgililer Günü', '2030-02-14');
  assert.ok(guneUygun({ baslik: 'DK Lite · Sevgililer Günü' }, sev));
  assert.ok(guneUygun({ baslik: 'x', ozet: 'özel gün: SEVGİLİLER günü' }, sev));
  assert.ok(!guneUygun({ baslik: 'Anneler Günü' }, sev));
  assert.ok(!guneUygun({ baslik: 'Kurban Bayramı' }, o('Ramazan Bayramı', '2030-02-04')));
  const k = guneKonabilir([i('f', 'fikir', { baslik: 'Sevgililer' }), i('h', 'hazir'), i('g', 'hazir', { gun: B }), i('b', 'beklemede'), i('gec', 'taslak', { gun: '2030-01-02' })], [sev], B);
  assert.deepEqual([idler(k.uygun), idler(k.oteki)], [['f'], ['h', 'gec']]);
});

test('icerikMasasi: yaklaşan özel günler; boş gün içeriksiz gelir, arefe de sayılır', () => {
  const l = [o('Geçmiş', '2030-01-05'), o('Bayram', '2030-02-04', '2030-02-06', { arife: '2030-02-03' }), o('Sevgililer Günü', '2030-02-14'), o('Uzak', '2030-06-01')];
  const y = yaklasanlar(l, [i('f', 'fikir', { gun: '2030-02-04' }), i('h', 'hazir', { gun: '2030-02-03' })], B);
  assert.deepEqual(y.map(x => [x.gun.ad, x.icerik?.id]), [['Bayram', 'h'], ['Sevgililer Günü', undefined]]);
});

test('icerikMasasi: raf adı başlığın başından, yoksa seriden', () => {
  assert.deepEqual([rafAdi({ baslik: 'Cards Club · Boş sütun' }), rafAdi({ baslik: 'Minigolf: Bir vuruş' }), rafAdi({ baslik: 'Tek başlık', seri: 'Pullar' }), rafAdi({ baslik: 'Tek başlık' })], ['Cards Club', 'Minigolf', 'Pullar', 'Diğer']);
});
