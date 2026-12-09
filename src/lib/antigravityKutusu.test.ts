// Antigravity'ye gönder: saat hesabı ve kutuya ekleme denemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bolumMetni, istanbulAni, kutuyaEkle, siradakiCalisma } from './antigravityKutusu';

// İstanbul = UTC+3
const ist = (iso: string) => new Date(`${iso}+03:00`);

test('istanbulAni: tarih ve saat İstanbul saatiyle', () => {
  assert.deepEqual(istanbulAni(new Date('2026-12-09T22:30:00Z')), { tarih: '2026-12-10', saat: '01:30', dakika: 90 });
});

test('siradakiCalisma: gün içindeki sıradaki saat', () => {
  assert.deepEqual(siradakiCalisma(ist('2026-12-09T00:30:00')), { saat: '01:00', tarih: '2026-12-09', yarin: false });
  assert.deepEqual(siradakiCalisma(ist('2026-12-09T09:15:00')), { saat: '11:00', tarih: '2026-12-09', yarin: false });
  assert.deepEqual(siradakiCalisma(ist('2026-12-09T11:00:00')), { saat: '16:00', tarih: '2026-12-09', yarin: false });
  assert.deepEqual(siradakiCalisma(ist('2026-12-09T20:59:00')), { saat: '21:00', tarih: '2026-12-09', yarin: false });
});

test('siradakiCalisma: 21:00 sonrası ertesi günün 01:00 çalışması ve kutusu', () => {
  assert.deepEqual(siradakiCalisma(ist('2026-12-09T21:00:00')), { saat: '01:00', tarih: '2026-12-10', yarin: true });
  assert.deepEqual(siradakiCalisma(ist('2026-12-31T23:10:00')), { saat: '01:00', tarih: '2027-01-01', yarin: true });
});

const bolum = bolumMetni({ baslik: '  Liman pulu\nyeni ', metin: '## sahte başlık\nmetin', tur: 'pul', oyun: 'DK Lite' }, '14:05', '09.12.2026 14:05');

test('bolumMetni: başlık tek satır, metindeki ## alt başlık olur', () => {
  const s = bolum.split('\n');
  assert.equal(s[0], "## KEMAL'İN İŞİ (KKM, 14:05): Liman pulu yeni");
  assert.ok(bolum.includes('- Tür: Pul'));
  assert.ok(bolum.includes('- Oyun: DK Lite'));
  assert.ok(bolum.includes('### sahte başlık'));
  assert.equal(bolum.split('\n').filter(x => x.startsWith('## ')).length, 1);
  assert.ok(bolum.trimEnd().endsWith('Kurallar: `antigravity/TALIMAT.md`; pul işiyse `kalip/BENIOKU.md`.'));
});

test('kutuyaEkle: var olan içerik aynen kalır, bölüm sona eklenir', () => {
  const eski = '# 2026-12-09 · Günün görseli\n\n## İş: günün görseli\n\nmetin\n';
  const yeni = kutuyaEkle(eski, '2026-12-09', bolum);
  assert.ok(yeni.startsWith(eski.trimEnd()));
  assert.ok(yeni.endsWith(`${bolum}\n`));
});

test('kutuyaEkle: dosya yoksa başlıklı yeni dosya', () => {
  const yeni = kutuyaEkle(null, '2026-12-10', bolum);
  assert.ok(yeni.startsWith('# 2026-12-10 · '));
  assert.ok(yeni.includes(bolum));
});

test('kutuyaEkle: aynı başlık ikinci kez gelirse sıra eklenir', () => {
  const bir = kutuyaEkle(null, '2026-12-10', bolum);
  const iki = kutuyaEkle(bir, '2026-12-10', bolum);
  assert.ok(iki.includes("## KEMAL'İN İŞİ (KKM, 14:05): Liman pulu yeni (2)"));
  assert.ok(iki.startsWith(bir.trimEnd()));
});
