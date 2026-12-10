// Kitap çıktısında imza (10 Aralık, Kemal): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { epubDosyalari, kapakAltSatirlari, sonKunyeSatirlari, type KitapCiktisi } from './kitapCiktisi';
import { DUZADA_IMZASI } from './markaImzasi';

const kitap: KitapCiktisi = { baslik: 'Deneme kitabı', yazar: '', not: '', bolumler: [{ baslik: 'Bölüm', metin: 'Metin.' }] };

test('kapakta künye satırının altında imza var', () => {
  assert.deepEqual(kapakAltSatirlari(), ['Kems Company · Düzada, TR', DUZADA_IMZASI]);
});

test('sondaki künye sayfası yalnız ad, künye satırı ve imza', () => {
  assert.deepEqual(sonKunyeSatirlari(kitap), ['Deneme kitabı', 'Kems Company · Düzada, TR', DUZADA_IMZASI]);
});

test('EPUB: kapakta imza, en sonda künye sayfası; yıl ve ISBN yok', () => {
  const d = epubDosyalari(kitap, 'kimlik', new Date('2026-12-10T00:00:00Z'));
  const kapak = d.find(([y]) => y === 'OEBPS/kapak.xhtml')![1];
  assert.ok(kapak.indexOf('Kems Company · Düzada, TR') < kapak.indexOf(DUZADA_IMZASI));
  const son = d[d.length - 1];
  assert.equal(son[0], 'OEBPS/kunye.xhtml');
  assert.ok(son[1].includes('Deneme kitabı') && son[1].includes(DUZADA_IMZASI));
  const govde = son[1].slice(son[1].indexOf('<section'));
  assert.ok(!/ISBN|\b(19|20)\d\d\b/.test(govde));
  const opf = d.find(([y]) => y === 'OEBPS/content.opf')![1];
  assert.ok(opf.trimEnd().includes('<itemref idref="kunye"/>\n</spine>'));
});
