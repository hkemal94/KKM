// Kişi maddesinin Profil sayfası (2 Aralık): künyeden gösterilecek satırlar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dogumOlum, profilDuzeninde, profilKunyesi, yalnizYil } from './kisiSayfasi';

test('yalnız yıl: süren yılda tire düşer', () => {
  assert.equal(yalnizYil('1940–'), '1940');
  assert.equal(yalnizYil('1940 - '), '1940');
  assert.equal(yalnizYil('1940'), '1940');
});

test('doğum ve ölüm: Yaşam aralığından ayrılır; ölüm boşsa yok', () => {
  assert.deepEqual(dogumOlum('', '1920–1987'), { dogum: '1920', olum: '1987' });
  assert.deepEqual(dogumOlum('1940', '1940–'), { dogum: '1940', olum: '' });
  assert.deepEqual(dogumOlum('', '1940–'), { dogum: '1940', olum: '' });
  assert.deepEqual(dogumOlum('Bilinmiyor', ''), { dogum: '', olum: '' });
  assert.deepEqual(dogumOlum('', ''), { dogum: '', olum: '' });
});

test('profil künyesi: dolu alanlar, ad tekrar etmez, yalnız yıl', () => {
  const l = profilKunyesi([
    { id: 'tam_ad', label: 'Tam adı', value: 'Ahmet Özdemir' },
    { id: 'adi', label: 'Adı', value: 'Ahmet' },
    { id: 'soyadi', label: 'Soyadı', value: 'Özdemir' },
    { id: 'cinsiyet', label: 'Cinsiyet', value: 'Erkek' },
    { id: 'dogumYili', label: 'Doğum yılı', value: '1940' },
    { id: 'yasam', label: 'Yaşam', value: '1940–' },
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
    { id: 'yasam', label: 'Yaşam', value: '1920–1987' },
    { id: 'region', label: 'Mahalle', value: 'Liman' },
  ]);
  assert.deepEqual(l.map(s => `${s.label}: ${s.value}`), ['Doğum: 1920', 'Ölüm: 1987', 'Mahalle: Liman']);
});

test('pilot: Profil yalnız Ahmet Özdemir maddesinde', () => {
  assert.equal(profilDuzeninde('madde_1795530051659_ze3ru'), true);
  assert.equal(profilDuzeninde('baska_kisi'), false);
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
