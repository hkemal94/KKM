import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eskiNedeni, kaydiBul, projeDurumunuCoz, projeKarti, satirDegisti, type ProjeKaydi } from './projeDurumu';
import type { YapilacakSatiri } from './yapilacaklar';

// Uydurma örnekler; gerçek tablo verisi buraya yazılmaz (depo herkese açık)
const SIMDI = new Date('2030-05-20T09:00:00Z');
const kayit = (d: Partial<ProjeKaydi> = {}): ProjeKaydi => ({ depo: 'ornek/Oyun', simdi: 'Örnek durum.', siradaki: 'Örnek adım.', guncelleme: '2030-05-18', satirlar: ['X01'], ...d });
const satir = (d: Partial<YapilacakSatiri> = {}): YapilacakSatiri => ({ code: 'X01', cat: 'X', title: 'Örnek', ...d });

test('dosya: bozuk kayıt atlanır, tanınmayan dosya hata verir', () => {
  assert.deepEqual(projeDurumunuCoz(JSON.stringify({ surum: 1, projeler: [null, { depo: 'a/b' }, { depo: 'a/b', simdi: ' x ', satirlar: ['X01', 3] }] })),
    [{ depo: 'a/b', simdi: 'x', siradaki: '', guncelleme: '', satirlar: ['X01'] }]);
  assert.throws(() => projeDurumunuCoz('[]'));
  assert.throws(() => projeDurumunuCoz('bozuk'));
});

test('depo büyük-küçük harfe ve adres biçimine bakmadan bulunur', () => {
  assert.ok(kaydiBul([kayit()], 'https://github.com/ornek/oyun'));
  assert.equal(kaydiBul([kayit()], 'ornek/baska'), undefined);
});

test('7 gün güncel, 8 gün eski; tarihi olmayan kayıt da eski', () => {
  assert.equal(eskiNedeni(kayit({ guncelleme: '2030-05-13' }), null, SIMDI), '');
  assert.equal(eskiNedeni(kayit({ guncelleme: '2030-05-12' }), null, SIMDI), '8 gün önce yazıldı');
  assert.equal(eskiNedeni(kayit({ guncelleme: '' }), null, SIMDI), 'tarihi yok');
  // İstanbul günü: UTC'de 20 Mayıs 22:00, İstanbul'da 21 Mayıs
  assert.equal(eskiNedeni(kayit({ guncelleme: '2030-05-13' }), null, new Date('2030-05-20T22:00:00Z')), '8 gün önce yazıldı');
});

test('bağlı satır sonra ilerlediyse eski; konuşma, başka satır ve önceki değişiklik sayılmaz', () => {
  assert.equal(satirDegisti(satir({ changedAt: '2030-05-01T00:00:00Z', sentAt: '2030-05-02T00:00:00Z' })), Date.parse('2030-05-02T00:00:00Z'));
  assert.equal(eskiNedeni(kayit(), [satir({ log: [{ who: 'a', text: 'not', at: '2030-05-20T08:00:00Z' }] })], SIMDI), '');
  assert.equal(eskiNedeni(kayit(), [satir({ status: 'sil', changedAt: '2030-05-19T10:00:00Z' })], SIMDI), 'sonra iş ilerledi');
  const sonra = { handledAt: '2030-05-19T10:00:00Z' };
  assert.equal(eskiNedeni(kayit(), [satir(sonra)], SIMDI), 'sonra iş ilerledi');
  assert.equal(eskiNedeni(kayit(), [satir({ ...sonra, code: 'X02' })], SIMDI), '');
  assert.equal(eskiNedeni(kayit(), [satir({ sentAt: '2030-05-18T10:00:00Z' })], SIMDI), '');
  // Yazıldığı an biliniyorsa aynı gün içindeki değişiklik de görülür
  const anli = kayit({ guncellendi: '2030-05-18T09:00:00Z' });
  assert.equal(eskiNedeni(anli, [satir({ sentAt: '2030-05-18T10:00:00Z' })], SIMDI), 'sonra iş ilerledi');
  assert.equal(eskiNedeni(anli, [satir({ sentAt: '2030-05-18T08:00:00Z' })], SIMDI), '');
});

test('kart: önce kayıt, yoksa yalnız Kısaca ve Sırada; Neredeyiz\'e dönülmez', () => {
  const ozet = { neredeyiz: ['eski madde'], siradaki: ['eski adım'], bekleyen: [] };
  const k = projeKarti(kayit(), null, { ...ozet, kisaca: 'Başka.' }, SIMDI);
  assert.deepEqual(k, { simdi: 'Örnek durum.', siradaki: 'Örnek adım.', tarih: '18 Mayıs', eski: '', yedek: false });
  assert.equal(projeKarti(undefined, null, ozet, SIMDI), null);
  assert.deepEqual(projeKarti(undefined, null, { ...ozet, kisaca: 'Kısa.', sirada: 'Sonra.', guncelleme: '17 Mayıs 2030' }, SIMDI),
    { simdi: 'Kısa.', siradaki: 'Sonra.', tarih: '17 Mayıs', eski: '', yedek: true });
  assert.equal(projeKarti(undefined, null, { ...ozet, kisaca: 'Kısa.' }, SIMDI)?.eski, 'tarihi yok');
});
