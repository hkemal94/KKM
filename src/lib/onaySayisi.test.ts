import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import type { AjanOnerisi, OneriKarari } from './ajanOnerileri';
import type { Bildirim } from './bildirimler';
import { bekleyenDugmeler, eksiklerDugmeleri, onaydakiIsler } from './bekleyenIsler';
import { bildirimToplami, onayBildirimleri, onaySayimi, zilSatirlari } from './onaySayisi';

// Uydurma kayıtlar
const kayit = (id: string, type: string, title: string, metadata: Record<string, unknown> = {}): Item => ({
  id, type, title, metadata, area: 'duzada', status: '', priority: 'orta', tags: [], links: [], notes: '', images: [],
  isProposal: false, archived: false, createdAt: 1, updatedAt: 1, userId: 'u'
} as unknown as Item);
const aday = (id: string) => kayit(id, 'aday', 'Uydurma öneri', { aday: { tur: 'kanon_cevabi', durum: 'bekliyor', anahtar: `m::${id}`, hedefId: 'm', alanId: id } });
const ajanIsi = (id: string): AjanOnerisi => ({ id, ajan: 'viki-editoru', tur: 'dosya', baslik: 'Uydurma iş', tarih: '2027-01-01' });
const karar = (durum: string, d: Partial<OneriKarari> = {}) => ({ durum, zaman: 1, ...d }) as OneriKarari;
const gun = '2027-01-02';
const say = (items: Item[], d: Partial<Parameters<typeof onaySayimi>[0]> = {}) => onaySayimi({ items, oneriler: [], kararlar: {}, kararDosyasi: null, ...d }, gun);

test('dört kaynağın toplamı: tek seferlik iş, öneri, ajan işi, ajansın kararları', () => {
  const s = say([aday('a1'), aday('a2'), kayit('m', 'yer', 'Uydurma Mahalle (Eski Ad)')], { oneriler: [ajanIsi('o1')], kararDosyasi: { olusturuldu: 'x' } });
  assert.deepEqual([s.oneri, s.ajan, s.karar], [['oneri:a1', 'oneri:a2'], ['ajan:o1'], ['karar:x']]);
  assert.equal(s.is.length, onaydakiIsler([kayit('m', 'yer', 'Uydurma Mahalle (Eski Ad)')]).length);
  assert.equal(s.toplam, s.is.length + 4);
});

test('bekletilen, arşivdeki, ajanstaki, silinen ve onaylanan sayılmaz; günü gelen bekletme sayılır', () => {
  const kararlar = { o1: karar('uygula'), o2: karar('duzenle', { not: 'x' }), o3: karar('arsiv'), o4: karar('silindi'), o5: karar('bekle', { tarih: '2027-01-03' }), o6: karar('bekle', { tarih: gun }) };
  assert.deepEqual(say([], { oneriler: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7'].map(ajanIsi), kararlar }).ajan, ['ajan:o6', 'ajan:o7']);
  const ayar = kayit('ayar', 'kkm_ayar', 'KKM ayarları', { onaylar: { 'oneri:a1': { durum: 'arsiv', zaman: 1 }, 'karar:x': { durum: 'silindi', zaman: 1 } } });
  const s = say([ayar, aday('a1'), aday('a2')], { kararDosyasi: { olusturuldu: 'x' } });
  assert.deepEqual([s.oneri, s.karar], [['oneri:a2'], []]);
});

test('Onay\'daki işler ile yalnız Eksikler\'deki düğmeler ayrı; ikisi bir arada eski liste', () => {
  const l = [kayit('m', 'yer', 'Uydurma Mahalle (Eski Ad)'), kayit('k', 'kisi', 'Uydurma Kişi')];
  const hepsi = bekleyenDugmeler(l), eksik = eksiklerDugmeleri(l);
  assert.ok(eksik.length > 0 && eksik.every(e => hepsi.includes(e)));
  assert.equal(hepsi.length, eksik.length + onaydakiIsler(l).filter(i => i.id !== 'eski-alan').length);
});

test('her yerde aynı sayı: kart, rozet ve zilin satırı; yedek, kanon ve Eksikler onay sayılmaz', () => {
  const b = (tur: Bildirim['tur'], sayi: number): Bildirim => ({ tur, sayi, baslik: tur, ayrinti: tur });
  const l = [b('is', 1), b('aday', 2), b('ajan', 2), b('dugme', 3), b('kanon', 4), b('yedek', 1)];
  assert.equal(bildirimToplami(onayBildirimleri(l)), 5);
  const zil = zilSatirlari(l);
  assert.deepEqual(zil.map(x => [x.tur, x.sayi]), [['onay', 5], ['dugme', 3], ['kanon', 4], ['yedek', 1]]);
  assert.equal(bildirimToplami(zil), bildirimToplami(l)); // rozet, satırların toplamı
  assert.deepEqual(zilSatirlari([b('yedek', 1)]).map(x => x.tur), ['yedek']);
});
