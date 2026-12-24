// Kems'in henüz almadığı istek ve notlar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { takipListesi, type AjanstaVeri } from './ajansta';

const ESKI = 'karar:2030-01-01T00:00:00Z', YENI = 'karar:2030-02-01T00:00:00Z';
const ayar = { id: 'ayar', type: 'kkm_ayar', title: 'KKM ayarları', metadata: { onaylar: { [ESKI]: { durum: 'duzenle', zaman: 1 } } } } as unknown as Item;
const veri = (d: Partial<AjanstaVeri> = {}): AjanstaVeri => ({ istekler: [], isler: [], oneriler: [], kararlar: {}, tepsiOnaylar: null, kararAnahtari: null, ...d });
const kaynaklar = (d: Partial<AjanstaVeri>) => takipListesi([ayar], veri(d)).map(s => s.kaynak);

test('karar dosyası yenilendiyse eski dosyanın notu bekleyen istek sayılmaz', () => {
  assert.deepEqual(kaynaklar({ kararAnahtari: ESKI }), [ESKI]);
  assert.deepEqual(kaynaklar({ kararAnahtari: YENI }), []);
  assert.deepEqual(kaynaklar({ kararAnahtari: '' }), []);
  assert.deepEqual(kaynaklar({ kararAnahtari: null }), [ESKI]); // dosya okunamadı: bilinmiyor, kalır
  // Notun işi açıksa yenilenen dosyada da izlenir
  assert.deepEqual(kaynaklar({ kararAnahtari: YENI, isler: [{ id: 'a', metin: 'Uydurma', durum: 'yeni', kimde: 'Kems', kaynak: ESKI }] }), [ESKI]);
});
