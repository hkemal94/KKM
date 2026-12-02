// Kişi künyesinin kuralları: gizlenen ve eksik sayılmayan alanlar (1 Aralık): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anakaradaMi, cinsiyetOku, cinsiyeteGoreGizli, calismayanRolMu, kisiAlaniEksikSayilmaz, kisiAlaniGizli } from './kisiKunyeKurallari';
import { alaniDegistirDegeri } from './vikiKarari';
import { eksikSayilmaz, getKunyeFields, kunyeCompleteness, kisiCinsiyeti } from '../components/wiki/wikiSchema';
import { tamAd } from './kisiAdi';
import { semaAlanlari } from './alanSablonu';
import type { Item } from '../types';

const kisi = (profile: Record<string, unknown>, notes = '', region = ''): Item => ({
  id: 'k1', title: 'Deneme Kişi', area: 'duzada', type: 'kisi', status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes, images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata: { profile, ...(region ? { region } : {}) },
} as unknown as Item);
const alanlar = (i: Item) => getKunyeFields(i, { includeEmpty: true }).map(f => f.id);

test('cinsiyetOku: büyük küçük harf ve boşluk farkı yok; tanınmayan boş', () => {
  assert.equal(cinsiyetOku(' erkek '), 'Erkek');
  assert.equal(cinsiyetOku('KADIN'), 'Kadın');
  assert.equal(cinsiyetOku('kadın'), 'Kadın');
  assert.equal(cinsiyetOku(''), '');
  assert.equal(cinsiyetOku('başka'), '');
  assert.equal(cinsiyetOku(undefined), '');
});

test('erkekte doğumdaki soyadı ve doğduğu aile gizli; kadında ve boşta değil', () => {
  assert.equal(cinsiyeteGoreGizli('Erkek', 'dogumSoyadi'), true);
  assert.equal(cinsiyeteGoreGizli('Erkek', 'dogumAilesi'), true);
  assert.equal(cinsiyeteGoreGizli('Erkek', 'soyadi'), false);
  assert.equal(cinsiyeteGoreGizli('Kadın', 'dogumSoyadi'), false);
  assert.equal(cinsiyeteGoreGizli('', 'dogumSoyadi'), false);
});

test('Emekli ve Ev hanımında çalıştığı yer eksik sayılmaz', () => {
  assert.equal(calismayanRolMu('Emekli'), true);
  assert.equal(calismayanRolMu('  ev HANIMI '), true);
  assert.equal(calismayanRolMu('Balıkçı'), false);
  assert.equal(kisiAlaniEksikSayilmaz({ rol: 'emekli' }, 'workplace'), true);
  assert.equal(kisiAlaniEksikSayilmaz({ rol: 'emekli' }, 'region'), false);
  assert.equal(kisiAlaniEksikSayilmaz({ rol: 'Balıkçı' }, 'workplace'), false);
});

test('künyede Cinsiyet alanı var; erkekte iki alan görünmez, kayıttaki değer durur', () => {
  const kadin = kisi({ cinsiyet: 'Kadın', dogumSoyadi: 'Demir' });
  const erkek = kisi({ cinsiyet: 'Erkek', dogumSoyadi: 'Demir', soyadi: 'Kaya', adi: 'Ali' });
  const bos = kisi({});
  assert.ok(alanlar(kadin).includes('cinsiyet'));
  assert.ok(alanlar(kadin).includes('dogumSoyadi') && alanlar(kadin).includes('dogumAilesi'));
  assert.ok(!alanlar(erkek).includes('dogumSoyadi') && !alanlar(erkek).includes('dogumAilesi'));
  assert.ok(alanlar(bos).includes('dogumSoyadi') && alanlar(bos).includes('dogumAilesi'));
  assert.equal((erkek.metadata?.profile as Record<string, unknown>).dogumSoyadi, 'Demir');
  // Tam adda da erkeğin doğumdaki soyadı yok
  assert.equal(tamAd(erkek), 'Ali Kaya');
  assert.equal(tamAd(kisi({ cinsiyet: 'Kadın', dogumSoyadi: 'Demir', soyadi: 'Kaya', adi: 'Ayşe' })), 'Ayşe Demir Kaya');
});

test('eksik sayımı: erkekte iki alan, Emekli / Ev hanımında Çalıştığı yer', () => {
  const erkek = kisi({ cinsiyet: 'erkek' });
  assert.equal(eksikSayilmaz(erkek, 'dogumSoyadi'), true);
  assert.equal(eksikSayilmaz(erkek, 'dogumAilesi'), true);
  assert.equal(eksikSayilmaz(kisi({}), 'dogumSoyadi'), false);
  assert.equal(eksikSayilmaz(kisi({ profession: 'Ev hanımı' }), 'workplace'), true);
  assert.equal(eksikSayilmaz(kisi({ profession: 'Balıkçı' }), 'workplace'), false);
  // Rol künye satırında yazılıysa da
  assert.equal(eksikSayilmaz(kisi({}, '* Rol: Emekli'), 'workplace'), true);
  // Cinsiyet künye satırında yazılıysa da okunur
  assert.equal(kisiCinsiyeti(kisi({}, '* Cinsiyet: Erkek')), 'Erkek');
});

test('doluluk: Emeklide boş Çalıştığı yer yüzdeyi düşürmez', () => {
  const tam = { origin: 'Adalı', dogumYili: '1950', aile: 'Kaya Ailesi', evi: 'Ev', adi: 'Ali', soyadi: 'Kaya' };
  const emekli = kunyeCompleteness(kisi({ ...tam, profession: 'Emekli' }, '', 'Liman'));
  const balikci = kunyeCompleteness(kisi({ ...tam, profession: 'Balıkçı' }, '', 'Liman'));
  assert.equal(emekli.total, balikci.total - 1);
  assert.equal(emekli.pct, 100);
  assert.ok(balikci.pct < 100);
});

test('alaniDegistir: Cinsiyet alanı künyede bulunur, değer Erkek / Kadın olur', () => {
  const f = semaAlanlari('kisi').find(x => x.label.toLocaleLowerCase('tr') === 'cinsiyet');
  assert.equal(f?.fieldPath, 'metadata.profile.cinsiyet');
  assert.equal(alaniDegistirDegeri('metadata.profile.cinsiyet', 'kadın'), 'Kadın');
  assert.equal(alaniDegistirDegeri('metadata.profile.cinsiyet', 'Erkek'), 'Erkek');
  assert.equal(alaniDegistirDegeri('metadata.profile.cinsiyet', 'bilinmiyor'), null);
  assert.equal(alaniDegistirDegeri('metadata.profile.origin', ' Adalı '), 'Adalı');
});

test('Anakarada yaşar: Mahalle künyede görünmez, eksik sayılmaz', () => {
  assert.equal(anakaradaMi('  anakarada   YAŞAR '), true);
  assert.equal(anakaradaMi('Adalı'), false);
  assert.equal(kisiAlaniGizli({ koken: 'Anakarada yaşar' }, 'region'), true);
  assert.equal(kisiAlaniGizli({ koken: 'Anakarada yaşar' }, 'origin'), false);
  const ana = kisi({ origin: 'Anakarada yaşar' });
  assert.ok(!alanlar(ana).includes('region') && alanlar(ana).includes('origin'));
  assert.equal(eksikSayilmaz(ana, 'region'), true);
  assert.equal(eksikSayilmaz(kisi({ origin: 'Adalı' }), 'region'), false);
  assert.ok(alanlar(kisi({ origin: 'Adalı' })).includes('region'));
  // Künye satırında yazılıysa da
  assert.equal(eksikSayilmaz(kisi({}, '* Köken: Anakarada yaşar'), 'region'), true);
  const tam = { profession: 'Balıkçı', workplace: 'Liman', dogumYili: '1950', aile: 'Kaya Ailesi', evi: 'Ev', adi: 'Ali', soyadi: 'Kaya' };
  assert.equal(kunyeCompleteness(kisi({ ...tam, origin: 'Anakarada yaşar' })).pct, 100);
});
