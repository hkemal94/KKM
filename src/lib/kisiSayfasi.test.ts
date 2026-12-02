// Kişi sayfası denemesi (2 Aralık): okuma künyesi ve künyeden giriş paragrafı: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bulunma, dogumOlum, ekFiil, girisParagrafi, okumaKunyesi, tamlayan } from './kisiSayfasi';
import { soyDegeri } from '../components/wiki/soyDegeri';
import type { Item } from '../types';

const madde = (id: string, title: string, type: string, profile: Record<string, unknown> = {}, relations: unknown[] = [], region = ''): Item => ({
  id, title, area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata: { profile, relations, ...(region ? { region } : {}) },
} as unknown as Item);

test('ekler: ünlü uyumu ve kesme işareti', () => {
  assert.equal(bulunma('Merkez Mahallesi'), "Merkez Mahallesi'nde");
  assert.equal(bulunma('Liman'), "Liman'da");
  assert.equal(bulunma('Kemsköy'), "Kemsköy'de");
  assert.equal(tamlayan('Hatice Özdemir'), "Hatice Özdemir'in");
  assert.equal(tamlayan('Ayşe'), "Ayşe'nin");
  assert.equal(ekFiil('emekli bakkal'), 'emekli bakkaldır');
  assert.equal(ekFiil('kasap'), 'kasaptır');
  assert.equal(ekFiil('babası'), 'babasıdır');
  assert.equal(ekFiil('eşi', true), 'eşiydi');
});

test('doğum ve ölüm: Yaşam aralığından ayrılır; ölüm boşsa yok', () => {
  assert.deepEqual(dogumOlum('', '1920–1987'), { dogum: '1920', olum: '1987' });
  assert.deepEqual(dogumOlum('1940', '1940–'), { dogum: '1940', olum: '' });
  assert.deepEqual(dogumOlum('', ''), { dogum: '', olum: '' });
});

test('okuma künyesi: ad tek satır, Doğum yılı ve Yaşam yerine Doğum (ve Ölüm)', () => {
  const satirlar = [
    { id: 'tam_ad', label: 'Tam adı', value: 'Ahmet Özdemir' },
    { id: 'adi', label: 'Adı', value: 'Ahmet' },
    { id: 'soyadi', label: 'Soyadı', value: 'Özdemir' },
    { id: 'profession', label: 'Rol', value: 'Emekli bakkal' },
    { id: 'dogumYili', label: 'Doğum yılı', value: '1940' },
    { id: 'yasam', label: 'Yaşam', value: '1940–' },
  ];
  const l = okumaKunyesi(satirlar, 'Ahmet Özdemir', 'Ahmet Özdemir');
  assert.deepEqual(l.map(s => s.label), ['Adı', 'Rol', 'Doğum']);
});

test('giriş paragrafı: yalnız dolu alanlar ve bağlar', () => {
  const ahmet = madde('a', 'Ahmet Özdemir', 'kisi',
    { adi: 'Ahmet', soyadi: 'Özdemir', cinsiyet: 'Erkek', profession: 'Emekli bakkal', dogumYili: '1940', aile: 'Özdemir Ailesi' }, [], 'Merkez Mahallesi');
  const hatice = madde('h', 'Hatice Özdemir', 'kisi', { cinsiyet: 'Kadın' }, [{ targetId: 'a', type: 'eşi' }]);
  const kadir = madde('k', 'Kadir Özdemir', 'kisi', {}, [{ targetId: 'a', type: 'ebeveyni' }]);
  const aile = madde('f', 'Özdemir Ailesi', 'aile');
  const hepsi = [ahmet, hatice, kadir, aile];
  const p = girisParagrafi(ahmet, hepsi, id => soyDegeri(ahmet, id), 'Ahmet Özdemir');
  assert.equal(p, "Ahmet Özdemir (1940–) Merkez Mahallesi'nde yaşar; emekli bakkaldır. Hatice Özdemir'in eşi, Kadir Özdemir'in babasıdır; Özdemir Ailesi'ndendir.");
  // Boş kişide paragraf yok
  const bos = madde('b', 'Boş Kişi', 'kisi');
  assert.equal(girisParagrafi(bos, [bos], id => soyDegeri(bos, id)), '');
});
