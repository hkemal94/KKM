// Takvim'de ajansın içerik planı: `npm test` (başlıklar uydurma)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { icerikPlani, planHatasi, planIcs, planSuz, planYeri } from './icerikPlani';
import type { Icerik, IcerikDosyasi } from './icerikProfilleri';
import { GithubHatasi } from './oyunAyarlari';

const satir = (id: string, ek: Partial<Icerik>): Icerik => ({
  id, profil: 'p1', tur: 'gonderi', kanallar: ['instagram'], baslik: `Deneme ${id}`, asama: 'hazir', tarih: '2027-01-01T09:00:00Z', ...ek,
});
const dosya = (icerikler: Icerik[]): IcerikDosyasi => ({ profiller: [{ id: 'p1', ad: 'Deneme Profili', kanallar: [] }], icerikler });

test('icerikPlani: yalnız günü olanlar, beklemede yok, güne göre', () => {
  const l = icerikPlani(dosya([
    satir('d', { gun: '2027-03-09', asama: 'fikir' }), satir('b', { gun: '2027-03-05' }), satir('a', { gun: '2027-03-02', asama: 'paylasildi' }),
    satir('gunsuz', {}), satir('bozuk', { gun: '5 Mart' }), satir('bekleyen', { gun: '2027-03-03', asama: 'beklemede' }),
    satir('taslak', { gun: '2027-03-05', asama: 'taslak' }),
  ]));
  assert.deepEqual(l.map(s => s.id), ['a', 'b', 'taslak', 'd']);
  assert.deepEqual(l.map(s => s.planli), [true, true, false, false]);
  assert.deepEqual(l.map(s => s.asamaAdi), ['Paylaşıldı', 'Hazır', 'Taslak', 'Fikir']);
});

test('icerikPlani: aynı günde planlı olan önce', () => {
  const l = icerikPlani(dosya([satir('fikir', { gun: '2027-03-05', asama: 'fikir' }), satir('hazir', { gun: '2027-03-05' })]));
  assert.deepEqual(l.map(s => s.id), ['hazir', 'fikir']);
});

test('icerikPlani: özetteki saat satıra taşınmaz', () => {
  const [s] = icerikPlani(dosya([satir('a', { gun: '2027-03-02', ozet: 'Onaylı; saat 20:00.' })]));
  assert.equal(JSON.stringify(s).includes('20:00'), false);
  assert.equal(planIcs([s])[0].saat, undefined);
});

test('planYeri: profil ve kanal; bilinmeyen profil uydurulmaz', () => {
  const [a, b] = icerikPlani(dosya([satir('a', { gun: '2027-03-02', kanallar: ['instagram', 'tiktok'] }), satir('b', { gun: '2027-03-03', profil: 'yok' })]));
  assert.equal(planYeri(a), 'Deneme Profili · Instagram, TikTok');
  assert.equal(planYeri(b), 'Instagram');
});

test('planSuz: kanal süzgeci; Threads "X · Threads"te; seri seçiliyken boş', () => {
  const l = icerikPlani(dosya([satir('ig', { gun: '2027-03-02' }), satir('th', { gun: '2027-03-03', kanallar: ['threads'] }), satir('fb', { gun: '2027-03-04', kanallar: ['facebook'] })]));
  assert.deepEqual(planSuz(l, '', '').map(s => s.id), ['ig', 'th', 'fb']);
  assert.deepEqual(planSuz(l, 'instagram', '').map(s => s.id), ['ig']);
  assert.deepEqual(planSuz(l, 'x', '').map(s => s.id), ['th']);
  assert.deepEqual(planSuz(l, '', 'seri-1'), []);
});

test('planIcs: yalnız Hazır', () => {
  const l = icerikPlani(dosya([satir('h', { gun: '2027-03-02' }), satir('p', { gun: '2027-03-01', asama: 'paylasildi' }), satir('f', { gun: '2027-03-03', asama: 'fikir' })]));
  assert.deepEqual(planIcs(l), [{ uid: 'kkm-icerik-h@kkm.kems', baslik: 'Deneme h', aciklama: 'Deneme Profili · Instagram', tarih: '2027-03-02' }]);
});

test('planHatasi: neden okunur yazılır', () => {
  assert.match(planHatasi(new GithubHatasi(404, 'x')), /bulunamadı/);
  assert.match(planHatasi(new GithubHatasi(401, 'GitHub anahtarı geçersiz ya da süresi dolmuş')), /anahtarı geçersiz/);
  assert.match(planHatasi(new TypeError('Failed to fetch')), /internet/);
  assert.match(planHatasi(new SyntaxError('Unexpected token')), /dosya bozuk/);
});
