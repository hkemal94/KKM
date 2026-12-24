import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depodaDahaYeni, eskiNedeni, kaydiBul, projeDurumunuCoz, projeKarti, satirDegisti, type ProjeKaydi } from './projeDurumu';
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

test('bağlı satır sonra ilerlediyse eski; başka satır ve önceki değişiklik sayılmaz', () => {
  assert.equal(satirDegisti(satir({ changedAt: '2030-05-01T00:00:00Z', sentAt: '2030-05-02T00:00:00Z' })), Date.parse('2030-05-02T00:00:00Z'));
  assert.equal(eskiNedeni(kayit(), [satir({ log: [{ who: 'a', text: 'not', at: '2030-05-17T08:00:00Z' }] })], SIMDI), '');
  // Ajansın yaptığı iş yalnız konuşmaya düşer; o da ilerlemedir (24 Aralık)
  assert.equal(eskiNedeni(kayit(), [satir({ log: [{ who: 'a', text: 'yayımlandı', at: '2030-05-20T08:00:00Z' }] })], SIMDI), 'sonra iş ilerledi (X01)');
  assert.equal(eskiNedeni(kayit(), [satir({ status: 'sil', changedAt: '2030-05-19T10:00:00Z' })], SIMDI), 'sonra iş ilerledi (X01)');
  const sonra = { handledAt: '2030-05-19T10:00:00Z' };
  assert.equal(eskiNedeni(kayit(), [satir(sonra)], SIMDI), 'sonra iş ilerledi (X01)');
  assert.equal(eskiNedeni(kayit(), [satir({ ...sonra, code: 'X02' })], SIMDI), '');
  assert.equal(eskiNedeni(kayit(), [satir({ sentAt: '2030-05-18T10:00:00Z' })], SIMDI), '');
  // Yazıldığı an biliniyorsa aynı gün içindeki değişiklik de görülür
  const anli = kayit({ guncellendi: '2030-05-18T09:00:00Z' });
  assert.equal(eskiNedeni(anli, [satir({ sentAt: '2030-05-18T10:00:00Z' })], SIMDI), 'sonra iş ilerledi (X01)');
  assert.equal(eskiNedeni(anli, [satir({ sentAt: '2030-05-18T08:00:00Z' })], SIMDI), '');
});

test('kart: önce kayıt, yoksa yalnız Kısaca ve Sırada; Neredeyiz\'e dönülmez', () => {
  const ozet = { neredeyiz: ['eski madde'], siradaki: ['eski adım'], bekleyen: [] };
  const k = projeKarti(kayit(), null, { ...ozet, kisaca: 'Başka.' }, SIMDI);
  assert.deepEqual(k, { simdi: 'Örnek durum.', siradaki: 'Örnek adım.', gun: '2030-05-18', tarih: '18 Mayıs', eski: '', yedek: false });
  assert.equal(projeKarti(undefined, null, ozet, SIMDI), null);
  assert.deepEqual(projeKarti(undefined, null, { ...ozet, kisaca: 'Kısa.', sirada: 'Sonra.', guncelleme: '17 Mayıs 2030' }, SIMDI),
    { simdi: 'Kısa.', siradaki: 'Sonra.', gun: '2030-05-17', tarih: '17 Mayıs', eski: '', yedek: true });
  assert.equal(projeKarti(undefined, null, { ...ozet, kisaca: 'Kısa.' }, SIMDI)?.eski, 'tarihi yok');
});

test('oyunun yol haritası karttan yeniyse günü söylenir; aynı gün, ileri tarih ve yol haritasından gelen kart sayılmaz', () => {
  const kart = projeKarti(kayit(), null, null, SIMDI);
  const ozet = (...neredeyiz: string[]) => ({ neredeyiz, siradaki: [], bekleyen: [] });
  assert.equal(depodaDahaYeni(kart, ozet('19 Mayıs 2030: örnek iş', '17 Mayıs: eski iş'), SIMDI), '19 Mayıs');
  assert.equal(depodaDahaYeni(kart, ozet('18 Mayıs: örnek iş', '6 Haziran 2030: söz'), SIMDI), '');
  assert.equal(depodaDahaYeni(kart, { ...ozet(), guncelleme: '20 Mayıs 2030' }, SIMDI), '20 Mayıs');
  assert.equal(depodaDahaYeni(kart, null, SIMDI), '');
  const yedek = projeKarti(undefined, null, { ...ozet('20 Mayıs: iş'), kisaca: 'Kısa.', guncelleme: '1 Mayıs 2030' }, SIMDI);
  assert.equal(depodaDahaYeni(yedek, ozet('20 Mayıs: iş'), SIMDI), '');
});
