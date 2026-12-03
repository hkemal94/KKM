// Senden beklenenler: kapatılan işlerin süzülmesi, kaynak adı, bekleyiş süresi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AjansIsi } from './isler';
import type { KemalIstegi } from './kemalIstekleri';
import { bekleyisSuresi, enEskiUstte, ilgiliAjan, kapatilanIsIdleri, kapatmaMetni, kaynakAdi, sendenBekleyenler } from './sendenBeklenen';

const isler: AjansIsi[] = [
  { id: 'a', metin: 'Kanalı aç', durum: 'yeni', kimde: 'Kemal', tarih: '2026-11-01T10:00:00Z' },
  { id: 'b', metin: 'Bağlantıyı yapıştır', durum: 'calisiyor', kimde: 'Kemal', tarih: '2026-12-02T10:00:00Z' },
  { id: 'c', metin: 'Bitmiş', durum: 'bitti', kimde: 'Kemal', tarih: '2026-12-02T10:00:00Z' },
  { id: 'd', metin: 'Kems işi', durum: 'yeni', kimde: 'Kems', tarih: '2026-12-02T10:00:00Z' },
];
const istek = (x: Partial<KemalIstegi> & Pick<KemalIstegi, 'id' | 'tur'>): KemalIstegi => ({ metin: 'm', tarih: '2026-12-03T00:00:00Z', ...x });

test('kapatilanIsIdleri: yalnız kapat satırlarının işleri', () => {
  const s = kapatilanIsIdleri([
    istek({ id: 'kapat-1', tur: 'kapat', isId: 'a', sonuc: 'bitti' }),
    istek({ id: 'istek-1', tur: 'istek', isId: 'b' }),
    istek({ id: 'kapat-2', tur: 'kapat' }),
  ]);
  assert.deepEqual([...s], ['a']);
});

test('sendenBekleyenler: kapatılan ve ekranda gizlenen işler düşer, en yeni üstte', () => {
  assert.deepEqual(sendenBekleyenler(isler, []).map(i => i.id), ['b', 'a']);
  assert.deepEqual(sendenBekleyenler(isler, [istek({ id: 'kapat-1', tur: 'kapat', isId: 'b', sonuc: 'gereksiz' })]).map(i => i.id), ['a']);
  assert.deepEqual(sendenBekleyenler(isler, [], ['a']).map(i => i.id), ['b']);
  assert.deepEqual(sendenBekleyenler(isler, [istek({ id: 'kapat-1', tur: 'kapat', isId: 'b' })], new Set(['a'])), []);
});

test('kapatmaMetni: okunur özet', () => {
  assert.equal(kapatmaMetni({ metin: ' Kanalı aç ' }, 'bitti'), 'Kemal: bitti — Kanalı aç');
  assert.equal(kapatmaMetni({ metin: 'Kanalı aç' }, 'gereksiz'), 'Kemal: artık gerekmiyor — Kanalı aç');
});

test('kaynakAdi: kaynak, konu ya da iş listesi', () => {
  assert.equal(kaynakAdi({ kaynak: 'istek-mx5vy0h1' }), 'Ajan düğmesinden isteğin');
  assert.equal(kaynakAdi({ kaynak: 'yapilacak-abc' }), 'Yapılacak notun');
  assert.equal(kaynakAdi({ kaynak: 'karar:2026-12-01' }), 'Onay bekleyenler · ajansın kararları');
  assert.equal(kaynakAdi({ kaynak: 'gunun-gorseli-deste' }), 'Onay bekleyenler · ajanların işleri');
  assert.equal(kaynakAdi({ konu: 'Merch' }), 'Ajansın iş listesi · Merch');
  assert.equal(kaynakAdi({}), 'Ajansın iş listesi');
});

test('ilgiliAjan: yalnız istek ya da öneri satırındaki ajan', () => {
  const istekler = [istek({ id: 'istek-1', tur: 'istek', ajan: 'viki-editoru' })];
  const oneriler = [{ id: 'o1', ajan: 'illustrator' }, { id: 'o2', ajan: 'Kems' }];
  assert.equal(ilgiliAjan({ kaynak: 'istek-1' }, istekler, oneriler), 'viki-editoru');
  assert.equal(ilgiliAjan({ kaynak: 'ajan:o1' }, istekler, oneriler), 'illustrator');
  assert.equal(ilgiliAjan({ kaynak: 'o2' }, istekler, oneriler), undefined);
  assert.equal(ilgiliAjan({}, istekler, oneriler), undefined);
});

test('bekleyisSuresi: gün sayısı', () => {
  const simdi = Date.parse('2026-12-03T12:00:00Z');
  assert.equal(bekleyisSuresi('2026-12-03T11:00:00Z', simdi), 'bugünden beri');
  assert.equal(bekleyisSuresi('2026-12-02T13:00:00Z', simdi), 'dünden beri');
  assert.equal(bekleyisSuresi('2026-11-21T12:00:00Z', simdi), '12 gündür');
  assert.equal(bekleyisSuresi(undefined, simdi), '');
});

test('enEskiUstte: en uzun bekleyen üstte, tarihsiz en altta', () => {
  const l = enEskiUstte([...isler, { id: 'e', metin: 'tarihsiz', durum: 'yeni', kimde: 'Kemal' }]);
  assert.deepEqual(l.map(i => i.id), ['a', 'b', 'c', 'd', 'e']);
});
