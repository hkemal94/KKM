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
