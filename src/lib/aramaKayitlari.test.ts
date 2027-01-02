// Tek aramanın kayıtları (uydurma veriyle): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item, ItemType } from '../types';
import type { AjanOnerisi } from './ajanOnerileri';
import { icerikKayitlari, maddeKayitlari, onayKayitlariniKur, sayfaKayitlari, tabloKayitlari } from './aramaKayitlari';
import type { YapilacakSatiri } from './yapilacaklar';

const i = (id: string, type: ItemType | string, x: Partial<Item> = {}): Item => ({
  id, type: type as ItemType, title: id, area: 'duzada', status: '', priority: 'orta', tags: [], links: [], notes: '', images: [], createdAt: 1, updatedAt: 1, archived: false, isProposal: false, userId: 'u', ...x
});
const bir = (x: Item, ...oburleri: Item[]) => maddeKayitlari([x, ...oburleri]).find(k => k.anahtar === `madde:${x.id}`);

test('her tür kendi düğmesinin altında', () => {
  const beklenen: Record<string, string> = {
    kisi: 'viki', mekân: 'viki', yer: 'viki', kulüp: 'viki', olay: 'viki', marka: 'marka', drop: 'marka', merch_urun: 'marka', ilham_madde: 'marka', ilham_gorsel: 'marka', channel: 'marka',
    blog_post: 'icerik', kitap_bolum: 'icerik', kitap_proje: 'icerik', sosyal_gonderi: 'icerik', oyun_tanitim: 'oyun', oyun_is: 'oyun', gdd_bolum: 'oyun', oyun_fikir: 'oyun', fikir: 'not'
  };
  for (const [t, tur] of Object.entries(beklenen)) assert.equal(bir(i('a', t))?.tur, tur, t);
  assert.equal(bir(i('a', 'bilinmeyen', { area: 'merch' }))?.tur, 'marka', 'tanınmayan tür kaybolmaz');
  assert.equal(bir(i('a', 'bilinmeyen'))?.tur, 'viki');
  for (const t of ['kkm_ayar', 'map_settings', 'aday']) assert.equal(bir(i('a', t)), undefined, t);
});

test('arşivden yalnız merch; dönüşmüş fikir yok; defter notu not', () => {
  assert.equal(bir(i('a', 'kisi', { archived: true })), undefined);
  assert.equal(bir(i('a', 'drop', { archived: true, status: 'Satışta' }))?.alt, 'Drop, Satışta, arşivde');
  assert.equal(bir(i('a', 'fikir', { metadata: { donusenId: 'b' } })), undefined);
  assert.deepEqual([bir(i('a', 'fikir', { tags: ['gunluk-not'] }))?.tur, bir(i('a', 'fikir', { tags: ['gunluk-not'] }))?.alt], ['not', 'Not']);
});

test('alt yazı ve aranan yazı kayıttan', () => {
  const yer = i('m', 'yer', { title: 'Örnek Mahalle' });
  const k = bir(i('o', 'mekân', { notes: 'Notu', links: ['m'], metadata: { placeId: 'm', aliases: ['Takma'], wikiSections: [{ id: '1', title: 'Tarih', content: 'Bölüm yazısı', status: 'resmi' }] } }), yer)!;
  assert.equal(k.alt, 'Mekân, Örnek Mahalle');
  for (const s of ['Notu', 'Takma', 'Bölüm yazısı', 'Bağlı: Örnek Mahalle']) assert.ok(k.govde!.includes(s), s);
  const oyun = i('oy', 'oyun_tanitim', { title: 'kayıt', metadata: { ad: 'Örnek Oyun' } });
  assert.equal(bir(oyun)!.baslik, 'Örnek Oyun');
  assert.equal(bir(i('f', 'oyun_fikir', { metadata: { oyunId: 'oy' } }), oyun)!.alt, 'Oyun fikri, Örnek Oyun');
});

test('tablo: satırın durumu ve açılacağı yer', () => {
  const s = (x: Partial<YapilacakSatiri>): YapilacakSatiri => ({ code: 'D01', cat: 'D', title: 'Satır', ...x });
  const t = (x: Partial<YapilacakSatiri>) => { const [k] = tabloKayitlari([s(x)], new Date(2027, 0, 2)); return [k.alt, k.hedef.tur, !!k.bitti]; };
  assert.deepEqual(t({ bucket: 'kemal' }), ['Senden beklenen, D01', 'onay', false]);
  assert.deepEqual(t({ bucket: 'kemal', hatirlat: '2027-01-08' }), ['Beklettiğin, D01', 'onay', false]);
  assert.deepEqual(t({ sent: true, takenBy: 'Kems' }), ['Ajansta, D01', 'is', false]);
  assert.deepEqual(t({ sent: true }), ['Sırada, D01', 'is', false]);
  assert.deepEqual(t({ bucket: 'park' }), ['Park, D01', 'is', false]);
  assert.deepEqual(t({}), ['Göndermediğin, D01', 'is', false]);
  assert.deepEqual(t({ handled: true }), ['Bitti, D01', 'is', true]);
});

test('onaylar: anahtar ekrandakiyle aynı, kararına göre yeri', () => {
  const o = (id: string, x: Partial<AjanOnerisi> = {}): AjanOnerisi => ({ id, ajan: 'Kems', tur: 'dosya', baslik: `İş ${id}`, tarih: '2027-01-01', ...x });
  const aday = i('ad1', 'aday', { title: 'Öneri', metadata: { aday: { durum: 'bekliyor', soru: 'Soru', cevap: 'Cevap' } } });
  const l = onayKayitlariniKur([aday], {
    oneriler: [o('1'), o('2'), o('3'), o('4'), o('5'), o('6', { kaynak: 'ajan:5' })],
    kararlar: { 2: { durum: 'uygula', zaman: 1 }, 3: { durum: 'arsiv', zaman: 1 }, 4: { durum: 'bekle', tarih: '2027-01-09', zaman: 1 }, 5: { durum: 'duzenle', zaman: 1 } },
    karar: { olusturuldu: '2027-01-01', islemler: [{ baslik: 'Madde' }] }
  }, '2027-01-02');
  const b = Object.fromEntries(l.map(k => [k.anahtar, [k.alt.split(',')[0], !!k.bitti]]));
  assert.deepEqual(b['oneri:ad1'], ['Senden beklenen', false]);
  assert.deepEqual(b['ajan:1'], ['Senden beklenen', false]);
  assert.equal(b['ajan:2'], undefined, 'uygulanan satırın ekranı yok');
  assert.deepEqual(b['ajan:3'], ['Gerekmedi', true]);
  assert.deepEqual(b['ajan:4'], ['Beklettiğin', false]);
  assert.equal(b['ajan:5'], undefined, 'yeni hâli gelmiş');
  assert.deepEqual(b['karar:2027-01-01'], ['Senden beklenen', false]);
  assert.ok(l.every(k => k.hedef.tur === 'onay' && k.hedef.anahtar === k.anahtar));
});

test('içerik ve sayfalar', () => {
  const [a, b] = icerikKayitlari({ profiller: [{ id: 'p', ad: 'Örnek Hesap', kanallar: [] }], icerikler: [
    { id: '1', profil: 'p', tur: 'gonderi', kanallar: [], baslik: 'A', asama: 'hazir', tarih: '', gun: '2027-01-05' }, { id: '2', profil: 'p', tur: 'short', kanallar: [], baslik: 'B', asama: 'fikir', tarih: '' }] });
  assert.equal(a.alt, 'Gönderi, Örnek Hesap, 5 Ocak');
  assert.equal(b.alt, 'Short / Reels, Örnek Hesap, Fikir');
  assert.deepEqual(sayfaKayitlari([{ ad: 'Stüdyo', sayfalar: [{ id: 'icerik', ad: 'Stüdyo' }] }, { ad: 'Düzada', sayfalar: [{ id: 'harita', ad: 'Harita' }] }]).map(s => [s.anahtar, s.alt]), [['sayfa:icerik', ''], ['sayfa:harita', 'Düzada']]);
});
