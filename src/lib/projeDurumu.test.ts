import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depodaDahaYeni, kaydiBul, projeDurumunuCoz, projeKarti, type ProjeKaydi } from './projeDurumu';

// Uydurma örnekler; gerçek tablo verisi buraya yazılmaz (depo herkese açık)
const SIMDI = new Date('2030-05-20T09:00:00Z');
const kayit = (d: Partial<ProjeKaydi> = {}): ProjeKaydi => ({ depo: 'ornek/Oyun', simdi: 'Örnek durum.', siradaki: 'Örnek adım.', guncelleme: '2030-05-18', ...d });

test('dosya: bozuk kayıt atlanır, tanınmayan dosya hata verir', () => {
  assert.deepEqual(projeDurumunuCoz(JSON.stringify({ surum: 1, projeler: [null, { depo: 'a/b' }, { depo: 'a/b', simdi: ' x ', satirlar: ['X01', 3] }] })),
    [{ depo: 'a/b', simdi: 'x', siradaki: '', guncelleme: '' }]);
  assert.throws(() => projeDurumunuCoz('[]'));
  assert.throws(() => projeDurumunuCoz('bozuk'));
});

test('depo büyük-küçük harfe ve adres biçimine bakmadan bulunur', () => {
  assert.ok(kaydiBul([kayit()], 'https://github.com/ornek/oyun'));
  assert.equal(kaydiBul([kayit()], 'ornek/baska'), undefined);
});

test('7 gün güncel, 8 gün eski; tarihi olmayan kayıt da eski', () => {
  const eski = (d: Partial<ProjeKaydi>, simdi = SIMDI) => projeKarti(kayit(d), null, simdi)?.eski;
  assert.equal(eski({ guncelleme: '2030-05-13' }), '');
  assert.equal(eski({ guncelleme: '2030-05-12' }), '8 gün önce yazıldı');
  assert.equal(eski({ guncelleme: '' }), 'tarihi yok');
  // İstanbul günü: UTC'de 20 Mayıs 22:00, İstanbul'da 21 Mayıs
  assert.equal(eski({ guncelleme: '2030-05-13' }, new Date('2030-05-20T22:00:00Z')), '8 gün önce yazıldı');
});

test('son güncelleme gün ve İstanbul saatiyle; saat yazılmamışsa ya da günle tutmuyorsa yalnız gün', () => {
  const tarih = (d: Partial<ProjeKaydi>) => projeKarti(kayit(d), null, SIMDI)?.tarih;
  assert.equal(tarih({ guncellendi: '2030-05-18T10:05:00Z' }), '18 Mayıs 13:05');
  assert.equal(tarih({ guncelleme: '2030-05-19', guncellendi: '2030-05-18T22:30:00Z' }), '19 Mayıs 01:30');
  assert.equal(tarih({}), '18 Mayıs');
  assert.equal(tarih({ guncellendi: 'bozuk' }), '18 Mayıs');
  assert.equal(tarih({ guncellendi: '2030-05-02T10:00:00Z' }), '18 Mayıs');
});

test('kart: önce kayıt, yoksa yalnız Kısaca ve Sırada; Neredeyiz\'e dönülmez', () => {
  const ozet = { neredeyiz: ['eski madde'], siradaki: ['eski adım'], bekleyen: [] };
  const k = projeKarti(kayit(), { ...ozet, kisaca: 'Başka.' }, SIMDI);
  assert.deepEqual(k, { simdi: 'Örnek durum.', siradaki: 'Örnek adım.', gun: '2030-05-18', tarih: '18 Mayıs', eski: '', yedek: false });
  assert.equal(projeKarti(undefined, ozet, SIMDI), null);
  assert.deepEqual(projeKarti(undefined, { ...ozet, kisaca: 'Kısa.', sirada: 'Sonra.', guncelleme: '17 Mayıs 2030' }, SIMDI),
    { simdi: 'Kısa.', siradaki: 'Sonra.', gun: '2030-05-17', tarih: '17 Mayıs', eski: '', yedek: true });
  assert.equal(projeKarti(undefined, { ...ozet, kisaca: 'Kısa.' }, SIMDI)?.eski, 'tarihi yok');
});

test('oyunun yol haritası karttan yeniyse günü söylenir; aynı gün, ileri tarih ve yol haritasından gelen kart sayılmaz', () => {
  const kart = projeKarti(kayit(), null, SIMDI);
  const ozet = (...neredeyiz: string[]) => ({ neredeyiz, siradaki: [], bekleyen: [] });
  assert.equal(depodaDahaYeni(kart, ozet('19 Mayıs 2030: örnek iş', '17 Mayıs: eski iş'), SIMDI), '19 Mayıs');
  assert.equal(depodaDahaYeni(kart, ozet('18 Mayıs: örnek iş', '6 Haziran 2030: söz'), SIMDI), '');
  assert.equal(depodaDahaYeni(kart, { ...ozet(), guncelleme: '20 Mayıs 2030' }, SIMDI), '20 Mayıs');
  assert.equal(depodaDahaYeni(kart, null, SIMDI), '');
  const yedek = projeKarti(undefined, { ...ozet('20 Mayıs: iş'), kisaca: 'Kısa.', guncelleme: '1 Mayıs 2030' }, SIMDI);
  assert.equal(depodaDahaYeni(yedek, ozet('20 Mayıs: iş'), SIMDI), '');
});
