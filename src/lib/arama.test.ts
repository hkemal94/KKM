// Tek aramanın motoru: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ara, dizinKur, katla, kesit, sadeYazi, sonaEkle, sonBaktiklarin, sozcukler, vurgula, type AramaKaydi, type AramaTuru } from './arama';

const k = (tur: AramaTuru, baslik: string, x: Partial<AramaKaydi> = {}): AramaKaydi => ({ anahtar: `${tur}:${baslik}`, tur, baslik, alt: '', hedef: { tur: 'madde', id: baslik }, ...x });
const bul = (l: AramaKaydi[], q: string, s = {}) => ara(dizinKur(l), q, s).gruplar.flatMap(g => g.satirlar.map(x => x.baslik));

test('katlama: Türkçe harf ve aksan fark etmez, uzunluk değişmez', () => {
  assert.equal(katla('Kemsköy'), 'kemskoy');
  assert.equal(katla('İSKELE'), 'iskele');
  assert.equal(katla('IĞDIR ışık'), 'igdir isik');
  assert.equal(katla('Eylül Hâlâ Çınar Şölen'), 'eylul hala cinar solen');
  for (const s of ['İmren’in 3. çayı', 'a😀b', 'x-y/z', 'I\u0307skele']) assert.equal(katla(s).length, s.normalize('NFC').length, s);
  assert.equal(katla('I\u0307skele'), 'iskele', 'ayrık yazılmış İ');
});

test('sözcükler: boşluk, noktalama ve kesme eki', () => {
  assert.deepEqual(sozcukler('  DK-Lite  test '), ['dk', 'lite', 'test']);
  assert.deepEqual(sozcukler("Kemsköy'ün oteli"), ['kemskoy', 'oteli']);
  assert.deepEqual(sozcukler(' .. '), []);
});

test('sade yazılan sorgu Türkçe başlığı, Türkçe yazılan sade başlığı bulur', () => {
  const l = [k('viki', 'The Imperial Kemsköy'), k('viki', 'İskele Mahallesi'), k('icerik', 'Eylül vlog'), k('oyun', 'The Imperial Kemskoy')];
  assert.deepEqual(bul(l, 'kemskoy').sort(), ['The Imperial Kemskoy', 'The Imperial Kemsköy'].sort());
  assert.equal(bul(l, 'KEMSKÖY').length, 2);
  assert.deepEqual(bul(l, 'iskele'), ['İskele Mahallesi']);
  assert.deepEqual(bul(l, 'ISKELE'), ['İskele Mahallesi']);
  assert.deepEqual(bul(l, 'eylul'), ['Eylül vlog']);
});

test('çok sözcükte hepsi geçmeli; başlık, alt yazı ve uzun yazı birlikte sayılır', () => {
  const l = [k('viki', 'Deniz Feneri', { alt: 'Mekân, Liman', govde: 'Beyaz kule' }), k('viki', 'Fener Sokağı')];
  assert.deepEqual(bul(l, 'fener liman kule'), ['Deniz Feneri']);
  assert.deepEqual(bul(l, 'fener otel'), []);
});

test('sıra: başlıkta geçen önde, sözcük başı önde, tam ad en önde', () => {
  const l = [
    k('viki', 'Ada Tepesi', { govde: 'fener görünür' }), k('viki', 'Büyükfener'), k('viki', 'Deniz Feneri'), k('viki', 'Fener Sokağı'), k('viki', 'Fener')
  ];
  assert.deepEqual(ara(dizinKur(l), 'fener', { tur: 'viki' }).gruplar[0].satirlar.map(x => x.baslik), ['Fener', 'Fener Sokağı', 'Deniz Feneri', 'Büyükfener', 'Ada Tepesi']);
});

test('türler: ilk dört, tür seçilince hepsi; en iyi sonucun türü üstte', () => {
  const l = [...Array.from({ length: 7 }, (_, i) => k('viki', `Köşk fener ${i}`)), k('oyun', 'Fener')];
  const s = ara(dizinKur(l), 'fener');
  assert.deepEqual(s.gruplar.map(g => [g.tur, g.satirlar.length, g.toplam]), [['oyun', 1, 1], ['viki', 4, 7]]);
  assert.deepEqual(s.turler, [{ tur: 'viki', sayi: 7 }, { tur: 'oyun', sayi: 1 }]);
  assert.equal(s.toplam, 8);
  assert.equal(ara(dizinKur(l), 'fener', { tur: 'viki' }).gruplar[0].satirlar.length, 7);
  assert.equal(ara(dizinKur(l), 'kosk', { tur: 'oyun' }).tur, '', 'seçili türde sonuç yoksa Hepsi');
});

test('biten işler ayrı sayılır, istenince en altta kendi grubunda', () => {
  const l = [k('is', 'Fener işi'), k('is', 'Fener bitti', { bitti: true }), k('is', 'Eski fener', { bitti: true }), k('viki', 'Fener')];
  const s = ara(dizinKur(l), 'fener');
  assert.equal(s.biten, 2);
  assert.equal(s.toplam, 2);
  assert.ok(!s.gruplar.some(g => g.satirlar.some(x => x.bitti)));
  const acik = ara(dizinKur(l), 'fener', { bitenler: true });
  assert.deepEqual([acik.gruplar.at(-1)!.baslik, acik.gruplar.at(-1)!.satirlar.length], ['Biten işler', 2]);
  assert.equal(ara(dizinKur(l), 'fener', { tur: 'viki' }).biten, 0, 'başka tür seçiliyken sorulmaz');
  assert.deepEqual([ara(dizinKur(l), 'eski').toplam, ara(dizinKur(l), 'eski').biten], [0, 1]);
});

test('vurgu: eşleşen parça özgün yazısıyla', () => {
  const v = (m: string, q: string) => vurgula(m, sozcukler(q)).map(p => (p.vurgu ? `[${p.yazi}]` : p.yazi)).join('');
  assert.equal(v('The Imperial Kemsköy', 'imp kemskoy'), 'The [Imp]erial [Kemsköy]');
  assert.equal(v('Büyükfener', 'fener'), 'Büyük[fener]');
  assert.equal(v('İskele, iskele', 'ISKELE'), '[İskele], [iskele]');
  assert.equal(v('Ada', 'x'), 'Ada');
  assert.equal(vurgula('', ['a']).length, 0);
});

test('kesit: yalnız uzun yazıda geçen sözcüğün çevresi', () => {
  const [a] = dizinKur([k('viki', 'Otel', { govde: `${'giriş cümlesi '.repeat(20)}1954 yılında açıldı ${'son söz '.repeat(20)}` })]);
  const s = kesit(a, ['1954']);
  assert.ok(s.startsWith('… ') && s.endsWith(' …') && s.includes('1954 yılında açıldı') && s.length < 120, s);
  assert.equal(kesit(a, ['otel']), '', 'başlıkta geçiyorsa gerekmez');
  const [b] = dizinKur([k('viki', 'Otel', { govde: 'Kısa' })]);
  assert.equal(kesit(b, ['kisa']), 'Kısa');
});

test('gömülü görsel ve biçim işaretleri aranmaz', () => {
  assert.equal(sadeYazi('**Ad:** x ![](data:image/png;base64,AAAA1234==) son'), 'Ad: x ![]( ) son'.replace(/\s+/g, ' '));
  assert.deepEqual(bul([k('not', 'Not', { govde: 'data:image/png;base64,fener' })], 'fener'), []);
});

test('son baktıkların: en çok dört, yenisi başta, silinen görünmez', () => {
  let l: string[] = [];
  for (const a of ['viki:A', 'viki:B', 'viki:C', 'viki:D', 'viki:E', 'viki:B']) l = sonaEkle(l, a);
  assert.deepEqual(l, ['viki:B', 'viki:E', 'viki:D', 'viki:C', 'viki:A']);
  const dizin = dizinKur(['A', 'B', 'C', 'D'].map(x => k('viki', x)));
  assert.deepEqual(sonBaktiklarin(l, dizin).map(x => x.baslik), ['B', 'D', 'C', 'A']);
  assert.deepEqual(sonBaktiklarin([], dizin), []);
});

test('büyük kayıtta akıcı: 5000 kayıtta bir tuş', () => {
  const dizin = dizinKur(Array.from({ length: 5000 }, (_, i) => k('viki', `Kayıt ${i}`, { govde: 'uzun yazı '.repeat(150) })));
  const t = performance.now();
  for (const q of ['k', 'ka', 'kayit 12', 'yazi uzun']) ara(dizin, q);
  assert.ok((performance.now() - t) / 4 < 250, `${performance.now() - t} ms`);
});
