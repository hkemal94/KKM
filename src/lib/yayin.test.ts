import assert from 'node:assert/strict';
import test from 'node:test';
import type { Item } from '../types';
import { gonderiBilgisi, gonderiGuncelle, seriBilgisi, yeniGonderi } from './sosyal';
import { yayinZamaniYap, zamanSorunu } from './yayin';

const kayit = (gonderi: object) => ({ id: 'g', type: 'sosyal_gonderi', metadata: { gonderi } }) as unknown as Item;

test('kartın saati İstanbul saatidir', () => {
  assert.equal(yayinZamaniYap('2027-07-01', '19:00'), '2027-07-01T16:00:00.000Z');
  assert.equal(yayinZamaniYap('2027-01-01', ''), null);
  assert.equal(yayinZamaniYap('2027-13-01', '19:00'), null);
  assert.ok(zamanSorunu('2027-01-01T10:14:00Z', Date.parse('2027-01-01T10:00:00Z')));
  assert.equal(zamanSorunu('2027-01-01T10:15:00Z', Date.parse('2027-01-01T10:00:00Z')), null);
});

test('eski "TikTok + YouTube Shorts" ikiye açılır, kayda yalnız değişince yazılır', () => {
  const eski = kayit({ kanallar: ['instagram', 'tiktok'], paylasilan: ['tiktok'] });
  const once = structuredClone(eski);
  const b = gonderiBilgisi(eski);
  assert.deepEqual([b.kanallar, b.paylasilan], [['instagram', 'youtube', 'tiktok'], ['youtube', 'tiktok']]);
  assert.deepEqual(eski, once, 'okumak kaydı değiştirmez');
  // YouTube kaldırılınca geri gelmez
  assert.deepEqual(gonderiBilgisi(gonderiGuncelle(eski, { kanallar: ['tiktok'] })).kanallar, ['tiktok']);
  assert.deepEqual(gonderiBilgisi(yeniGonderi({ kanallar: ['tiktok'] }) as unknown as Item).kanallar, ['tiktok']);
  assert.deepEqual(seriBilgisi({ metadata: { seri: { kanallar: ['tiktok'] } } } as unknown as Item).kanallar, ['youtube', 'tiktok']);
  assert.deepEqual(seriBilgisi({ metadata: { seri: { kanallar: ['tiktok'], kanalAyri: true } } } as unknown as Item).kanallar, ['tiktok']);
});
