// İlham ansiklopedisinin bölüm eşlemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOLUMSUZ, bolumeTasi, bolumlereAyir, etiketBolumu, ilhamBolumu } from './ilhamBolumleri';
import type { Item } from '../types';

const kayit = (id: string, tags: string[], metadata: Record<string, unknown> = {}): Item => ({
  id, title: id, area: 'ilham', type: 'ilham_madde', status: 'Fikir', priority: 'orta', tags, links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata,
} as unknown as Item);

test('etiketBolumu: yönelim etiketleri bölüme eşlenir', () => {
  assert.equal(etiketBolumu('Varsity & Preppy'), 'moda');
  assert.equal(etiketBolumu('Basics'), 'moda');
  assert.equal(etiketBolumu('Oyun arayüzü'), 'oyun');
  assert.equal(etiketBolumu('UI'), 'oyun');
  assert.equal(etiketBolumu('renk'), 'gorsel');
  assert.equal(etiketBolumu('İç mekân'), 'mimari');
  assert.equal(etiketBolumu('Ege'), 'ege');
  assert.equal(etiketBolumu('Yazı tipi'), 'tipografi');
  assert.equal(etiketBolumu('Tipografi'), 'tipografi');
});

test('etiketBolumu: yalnız bütün kelime eşleşir; boş ve tanımsız etiket null', () => {
  assert.equal(etiketBolumu('Lokal'), null);
  assert.equal(etiketBolumu('kadar'), null); // "ada" kelimenin içinde
  assert.equal(etiketBolumu('suit'), null); // "ui" kelimenin içinde
  assert.equal(etiketBolumu(''), null);
  assert.equal(etiketBolumu('  &  '), null);
});

test('ilhamBolumu: Kemal\'in seçtiği bölüm etiketten önce gelir', () => {
  assert.equal(ilhamBolumu(kayit('a', ['Basics'], { ilhamBolumu: 'tipografi' })), 'tipografi');
  assert.equal(ilhamBolumu(kayit('b', ['Basics'], { ilhamBolumu: 'olmayan' })), 'moda');
});

test('ilhamBolumu: ilk eşleşen etiket belirler; kategori yedek; eşleşmeyen bölümsüz', () => {
  assert.equal(ilhamBolumu(kayit('a', ['Lokal', 'Ege', 'Basics'])), 'ege');
  assert.equal(ilhamBolumu(kayit('b', ['Lokal'], { kategori: 'Font' })), 'tipografi');
  assert.equal(ilhamBolumu(kayit('c', ['Lokal'])), BOLUMSUZ);
  assert.equal(ilhamBolumu(kayit('d', [])), BOLUMSUZ);
  assert.equal(ilhamBolumu({ tags: undefined as unknown as string[], metadata: undefined }), BOLUMSUZ);
});

test('bolumlereAyir: her bölüm anahtarı var, sıra korunur', () => {
  const l = [kayit('1', ['Ege']), kayit('2', ['Lokal']), kayit('3', ['deniz'])];
  const g = bolumlereAyir(l);
  assert.deepEqual(g.ege.map(i => i.id), ['1', '3']);
  assert.deepEqual(g.bolumsuz.map(i => i.id), ['2']);
  assert.deepEqual(g.moda, []);
  assert.equal(Object.keys(g).length, 7);
});

test('bolumeTasi: yalnız ilhamBolumu yazılır; ikinci basış bir şey yapmaz; undefined yok', () => {
  const k = kayit('a', ['Lokal'], { baglanti: 'https://ornek.com', baglar: ['x'] });
  const y = bolumeTasi(k, 'mimari', 5);
  assert.ok(y);
  assert.deepEqual(y.metadata, { baglanti: 'https://ornek.com', baglar: ['x'], ilhamBolumu: 'mimari' });
  assert.equal(y.updatedAt, 5);
  assert.deepEqual(y.tags, ['Lokal']);
  assert.equal(Object.values(y.metadata || {}).some(v => v === undefined), false);
  assert.equal(bolumeTasi(y, 'mimari'), null);
  assert.equal(bolumeTasi(k, 'yok' as never), null);
  const bos = bolumeTasi(kayit('b', [], undefined as unknown as Record<string, unknown>), 'ege', 1);
  assert.deepEqual(bos?.metadata, { ilhamBolumu: 'ege' });
});
