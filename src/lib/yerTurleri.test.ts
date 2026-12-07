// Mahalle bölüm sırası (24 Kasım viki madde standardı; Kemal, 6 Aralık): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAHALLE_BOLUM_SIRASI, siraya } from './yerTurleri';
import type { WikiSection } from '../types';

const b = (title: string): WikiSection => ({ id: title, title, content: '.', status: 'resmi' });
const basliklar = (l: WikiSection[]) => l.map(x => x.title);

test('standart sıra: dört bölüm, eski iki başlık listede yok', () => {
  assert.deepEqual(MAHALLE_BOLUM_SIRASI, ['Konum ve sınırlar', 'Tarihçe', 'Gündelik hayat', 'Yapılar ve işletmeler']);
});

test('türe özgü bölümler listedekilerin arkasında, kendi sıralarıyla', () => {
  const l = [b('Liman işleyişi'), b('Yapılar ve işletmeler'), b('Adı'), b('Tarihçe'), b('Gündelik hayat')];
  assert.deepEqual(basliklar(siraya(l)), ['Tarihçe', 'Gündelik hayat', 'Yapılar ve işletmeler', 'Liman işleyişi', 'Adı']);
});

test('başlık büyük/küçük harf ve boşluk farkıyla da tanınır; giriş dizisi değişmez', () => {
  const l = [b('Tarım ve üretim'), b('yapılar  ve İşletmeler'), b('TARİHÇE')];
  const once = basliklar(l);
  assert.deepEqual(basliklar(siraya(l)), ['TARİHÇE', 'yapılar  ve İşletmeler', 'Tarım ve üretim']);
  assert.deepEqual(basliklar(l), once);
});

test('eski başlıklar artık standart değil: sona kalır, adları değişmez', () => {
  const l = [b('Kamu binaları'), b('Çarşı ve işletmeler'), b('Tarihçe')];
  assert.deepEqual(basliklar(siraya(l)), ['Tarihçe', 'Kamu binaları', 'Çarşı ve işletmeler']);
});
