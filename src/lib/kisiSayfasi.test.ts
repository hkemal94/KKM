// Kişi maddesinin Profil sayfası (2 Aralık): künyeden gösterilecek satırlar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dogumOlum, profilKunyesi, yalnizYil } from './kisiSayfasi';
import { yasamAyir } from './kisiYillari';

test('yalnız yıl: süren yılda tire düşer', () => {
  assert.equal(yalnizYil('1940–'), '1940');
  assert.equal(yalnizYil('1940 - '), '1940');
  assert.equal(yalnizYil('1940'), '1940');
});

test('doğum ve ölüm: yalnız yıl; ölüm boşsa yok', () => {
  assert.deepEqual(dogumOlum('1920', '1987'), { dogum: '1920', olum: '1987' });
  assert.deepEqual(dogumOlum('1940–', ''), { dogum: '1940', olum: '' });
  assert.deepEqual(dogumOlum('Bilinmiyor', ''), { dogum: '', olum: '' });
  assert.deepEqual(dogumOlum('', ''), { dogum: '', olum: '' });
});

test('eski Yaşam değeri doğum ve ölüme ayrılır', () => {
  assert.deepEqual(yasamAyir('1920–1987'), { dogum: '1920', olum: '1987' });
  assert.deepEqual(yasamAyir('1940–'), { dogum: '1940', olum: '' });
  assert.deepEqual(yasamAyir("1890'lar–1950'ler/1960'lar"), { dogum: "1890'lar", olum: "1950'ler/1960'lar" });
  assert.deepEqual(yasamAyir('1955'), { dogum: '1955', olum: '' });
  assert.deepEqual(yasamAyir('Bilinmiyor'), { dogum: '', olum: '' });
});

test('profil künyesi: dolu alanlar, ad tekrar etmez, yalnız yıl', () => {
  const l = profilKunyesi([
    { id: 'tam_ad', label: 'Tam adı', value: 'Ahmet Özdemir' },
    { id: 'adi', label: 'Adı', value: 'Ahmet' },
    { id: 'soyadi', label: 'Soyadı', value: 'Özdemir' },
    { id: 'cinsiyet', label: 'Cinsiyet', value: 'Erkek' },
    { id: 'dogumYili', label: 'Doğum', value: '1940' },
    { id: 'olumYili', label: 'Ölüm', value: '' },
    { id: 'origin', label: 'Köken', value: 'Adalı' },
    { id: 'workplace', label: 'Çalıştığı yer', value: 'Bilinmiyor' },
    { id: 'lakap', label: 'Lakabı', value: '  ' },
    { id: 'profession', label: 'Rol', value: 'Emekli bakkal' },
    { id: 'eşi', label: 'Eşi', value: 'Hatice Özdemir' },
    { id: 'es_hesap', label: 'Eşi', value: 'Hatice Özdemir' },
  ]);
  assert.deepEqual(l.map(s => `${s.label}: ${s.value}`), [
    'Cinsiyet: Erkek', 'Doğum: 1940', 'Köken: Adalı', 'Rol: Emekli bakkal', 'Eşi: Hatice Özdemir',
  ]);
  assert.ok(!l.some(s => s.value.includes('Ahmet')));
  assert.ok(!l.some(s => s.label === 'Ölüm'));
});

test('profil künyesi: hayatta olmayanda ayrı Ölüm satırı', () => {
  const l = profilKunyesi([
    { id: 'adi', label: 'Adı', value: 'Feriha' },
    { id: 'dogumYili', label: 'Doğum', value: '1920' },
    { id: 'olumYili', label: 'Ölüm', value: '1987' },
    { id: 'region', label: 'Mahalle', value: 'Liman' },
  ]);
  assert.deepEqual(l.map(s => `${s.label}: ${s.value}`), ['Doğum: 1920', 'Ölüm: 1987', 'Mahalle: Liman']);
});

import { cocukSatiriEkle } from './kisiSayfasi';
import { cocuklari } from './aileUyeligi';
import type { Item } from '../types';

const kisi = (id: string, title: string, profile: Record<string, string> = {}, relations: unknown[] = [], ek: Partial<Item> = {}) =>
  ({ id, type: 'kisi', title, metadata: { profile, relations }, ...ek } as unknown as Item);

test('çocukları: ebeveyni bağından tersten okunur, doğum yılına göre, yılsız sonda ada göre', () => {
  const baba = kisi('b', 'Baba');
  const items = [
    baba,
    kisi('c1', 'Zeki', { dogumYili: '1960' }, [{ type: 'ebeveyni', targetId: 'b' }]),
    kisi('c2', 'Ayşe', { yasam: '1955–2010' }, [{ type: 'ebeveyni', targetId: 'b' }, { type: 'ebeveyni', targetId: 'b' }]),
    kisi('c3', 'Ceren', {}, [{ type: 'ebeveyni', targetId: 'b' }]),
    kisi('c4', 'Bora', {}, [{ type: 'ebeveyni', targetId: 'b' }]),
    kisi('c5', 'Öneri', {}, [{ type: 'ebeveyni', targetId: 'b', isProposal: true }]),
    kisi('c6', 'Arşiv', {}, [{ type: 'ebeveyni', targetId: 'b' }], { archived: true }),
    kisi('c7', 'Torun', {}, [{ type: 'ebeveyni', targetId: 'c1' }]),
    kisi('c8', 'Eş', {}, [{ type: 'eşi', targetId: 'b' }])
  ];
  assert.deepEqual(cocuklari(baba, items).map(c => c.title), ['Ayşe', 'Zeki', 'Bora', 'Ceren']);
  assert.deepEqual(cocuklari(items[1], items).map(c => c.title), ['Torun']);
  assert.deepEqual(cocuklari(items[7], items), []);
});

test('çocukları satırı: yoksa eklenmez; elle yazılan aynıysa tek satır, farklıysa ikisi de', () => {
  const temel = [{ id: 'cinsiyet', label: 'Cinsiyet', value: 'Erkek' }];
  assert.deepEqual(cocukSatiriEkle(temel, []), temel);
  assert.deepEqual(cocukSatiriEkle(temel, ['Ali', 'Veli']).map(s => [s.id, s.value]),
    [['cinsiyet', 'Erkek'], ['cocuk_hesap', 'Ali, Veli']]);
  const elle = [{ id: 'x', label: 'Çocukları', value: 'Veli ve Ali' }, ...temel];
  assert.deepEqual(cocukSatiriEkle(elle, ['Ali', 'Veli']).map(s => [s.id, s.value]),
    [['cocuk_hesap', 'Ali, Veli'], ['cinsiyet', 'Erkek']]);
  const farkli = [{ id: 'x', label: 'Çocukları', value: 'Ali' }];
  assert.deepEqual(cocukSatiriEkle(farkli, ['Ali', 'Veli']).map(s => s.id), ['x', 'cocuk_hesap']);
});

test('profil künyesi: hesaplanan Çocukları satırı görünür', () => {
  const l = profilKunyesi(cocukSatiriEkle([{ id: 'cinsiyet', label: 'Cinsiyet', value: 'Erkek' }], ['Kadir Özdemir']));
  assert.deepEqual(l.map(s => s.label), ['Cinsiyet', 'Çocukları']);
});

// 2 Aralık (Kemal): künyede "Yaşam" alanı yok; ayrı Doğum ve Ölüm. Eski Yaşam göç bitene kadar okunur.
import { getKunyeFields, getEkBilgiler, kunyeCompleteness } from '../components/wiki/wikiSchema';
import { sablonuOku, semaAlanlari } from './alanSablonu';
import { gecerliIslemler, type KararIslemi } from './ajansKararlari';

const kunye = (i: Item) => getKunyeFields(i).map(f => `${f.label}: ${f.value}`);

test('künye: Yaşam alanı yok; Doğum ve Ölüm ayrı, yalnız yıl', () => {
  const sema = semaAlanlari('kisi').map(f => f.id);
  assert.ok(!sema.includes('yasam'));
  assert.ok(sema.indexOf('olumYili') === sema.indexOf('dogumYili') + 1);
  const l = kunye(kisi('a', 'A', { dogumYili: '1920', olumYili: '1987' }));
  assert.ok(l.includes('Doğum: 1920') && l.includes('Ölüm: 1987'));
  assert.ok(!l.some(x => x.startsWith('Yaşam')));
});

test('künye: eski Yaşam boş Doğum ve Ölüm\'e okunur, "Yaşam" hiçbir yerde görünmez', () => {
  const olmus = kisi('a', 'A', { yasam: '1920–1987' });
  assert.ok(kunye(olmus).includes('Doğum: 1920') && kunye(olmus).includes('Ölüm: 1987'));
  const yasayan = kisi('b', 'B', { dogumYili: '1940', yasam: '1940–' });
  assert.ok(kunye(yasayan).includes('Doğum: 1940'));
  assert.ok(!kunye(yasayan).some(x => x.startsWith('Ölüm')));
  // Metindeki "* Yaşam: …" satırı da okunur, "Bilgiler"e inmez
  const metinli = kisi('c', 'C', {}, [], { notes: 'Giriş.\n\n* Yaşam: 1925–1991\n* Lakabı: Usta' });
  assert.ok(kunye(metinli).includes('Doğum: 1925') && kunye(metinli).includes('Ölüm: 1991'));
  assert.deepEqual(getEkBilgiler(metinli).map(f => f.label), ['Lakabı']);
  // "Yaş" satırı Yaşam sanılmaz
  assert.ok(!kunye(kisi('d', 'D', {}, [], { notes: '* Yaş: 38' })).some(x => x.startsWith('Doğum')));
  // Kayıttaki alan önce gelir
  assert.ok(kunye(kisi('e', 'E', { dogumYili: '1921', olumYili: '1990', yasam: '1920–1987' })).includes('Ölüm: 1990'));
});

test('doluluk: Doğum sayılır, Ölüm boşken eksik sayılmaz', () => {
  const tam = { origin: 'Adalı', profession: 'Emekli', aile: 'Kaya Ailesi', evi: 'Ev', adi: 'Ali', soyadi: 'Kaya', region: 'Liman' };
  const a = kunyeCompleteness(kisi('a', 'A', { ...tam, dogumYili: '1950' }));
  const b = kunyeCompleteness(kisi('b', 'B', { ...tam, yasam: '1950–' }));
  const c = kunyeCompleteness(kisi('c', 'C', { ...tam }));
  assert.equal(a.filled, b.filled);
  assert.equal(a.total, c.total);
  assert.equal(c.filled, a.filled - 1);
});

test('şablon: kayıttaki Yaşam düşer, eski "Doğum yılı" adı "Doğum" olur, Ölüm arkasına girer', () => {
  const s = sablonuOku({ kisi: [{ id: 'origin', label: 'Köken' }, { id: 'dogumYili', label: 'Doğum yılı' }, { id: 'yasam', label: 'Yaşam' }, { id: 'aile', label: 'Aile' }] });
  const ids = new Set(['origin', 'dogumYili', 'olumYili', 'aile']);
  assert.deepEqual(s.kisi.filter(a => ids.has(a.id)).map(a => `${a.id}:${a.label}`), ['origin:Köken', 'dogumYili:Doğum', 'olumYili:Ölüm', 'aile:Aile']);
  assert.ok(!s.kisi.some(a => a.id === 'yasam'));
  // Kemal'in kendi verdiği ad korunur
  assert.equal(sablonuOku({ kisi: [{ id: 'dogumYili', label: 'Doğduğu yıl' }] }).kisi.find(a => a.id === 'dogumYili')?.label, 'Doğduğu yıl');
});

test('göç kararları: Ölüm yazılır, Yaşam boşaltılır; ikinci basışta iş yok', () => {
  const m = kisi('m1', 'Mustafa', { dogumYili: '1925', yasam: '1925–1991' });
  const islemler: KararIslemi[] = [
    { kimlik: 'k1', tur: 'alaniDegistir', madde: 'm1', alan: 'olumYili', eski: '', deger: '1991', baslik: 'Ölüm', neden: 'göç' },
    { kimlik: 'k2', tur: 'alaniBosalt', madde: 'm1', alan: 'yasam', eski: '1925–1991', baslik: 'Yaşam' },
  ];
  assert.deepEqual(gecerliIslemler([m], islemler).map(i => i.kimlik), ['k1', 'k2']);
  const bitmis = kisi('m1', 'Mustafa', { dogumYili: '1925', olumYili: '1991', yasam: '' });
  assert.deepEqual(gecerliIslemler([bitmis], islemler), []);
  assert.ok(kunye(bitmis).includes('Ölüm: 1991'));
});
