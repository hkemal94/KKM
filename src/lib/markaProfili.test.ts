import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markaninProfili } from './markaProfili';
import type { Profil } from './icerikProfilleri';

const PROFILLER: Profil[] = [
  { id: 'kems-company', ad: 'Kems Company', marka: 'kems_company', kanallar: [] },
  { id: 'eylul-altunkaya', ad: 'Eylül Altunkaya', kanallar: [] },
  { id: 'duzada-games', ad: 'Düzada Games', kanallar: [] },
];

test('kimlikle eşleşme; Kems Company\'nin iki kimliği aynı marka', () => {
  assert.equal(markaninProfili(PROFILLER, 'kems_company')?.id, 'kems-company');
  assert.equal(markaninProfili(PROFILLER, 'marka_kems', 'Kems Company')?.id, 'kems-company');
});

test('kimlik yoksa adla eşleşme: Türkçe harf, boşluk, büyük-küçük farkı yok', () => {
  assert.equal(markaninProfili(PROFILLER, 'abc123', 'Düzada Games')?.id, 'duzada-games');
  assert.equal(markaninProfili(PROFILLER, 'abc123', 'DUZADA  games')?.id, 'duzada-games');
});

test('eşleşmeyen markada profil yok; Eylül Altunkaya başka markaya düşmez', () => {
  assert.equal(markaninProfili(PROFILLER, 'abc123', 'Dondurmacı Kızlar'), null);
  assert.equal(markaninProfili(PROFILLER, 'abc123'), null);
  assert.equal(markaninProfili(PROFILLER, 'abc123', ''), null);
});
