// Gönderi yazısının bölünmesi (İçerik → Paylaşıma hazır): `npm test`. Örnekler uydurma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gonderiYazisiCoz, kopyaMetni, onceIngilizce } from './gonderiYazisi';

const TAM = 'her zaman. TR: Örnek yazı. Saat 10:30\'da — belki. — EN: Sample text — maybe. — #Örnek #sample';

test('gonderiYazisi: tam biçim bölünür', () => {
  assert.deepEqual(gonderiYazisiCoz(TAM), {
    neZaman: 'her zaman', not: '', tr: 'Örnek yazı. Saat 10:30\'da — belki.', en: 'Sample text — maybe.', etiketler: '#Örnek #sample', duz: '',
  });
});

test('gonderiYazisi: baş yazı zaman notu ve başka not diye ayrılır', () => {
  assert.equal(gonderiYazisiCoz('özel gün: 5 Mayıs 2030 ve sonrası. TR: Örnek.').neZaman, 'özel gün: 5 Mayıs 2030 ve sonrası');
  const t = gonderiYazisiCoz('TASLAK · yayından sonra. TR: Örnek. — #bir');
  assert.deepEqual([t.not, t.neZaman, t.tr, t.en, t.etiketler], ['TASLAK', 'yayından sonra', 'Örnek.', '', '#bir']);
  assert.deepEqual([gonderiYazisiCoz('Sesi dinle. TR: Örnek.').not, gonderiYazisiCoz('Sesi dinle. TR: Örnek.').neZaman], ['Sesi dinle', '']);
  assert.equal(gonderiYazisiCoz('TR: Örnek.').neZaman, '');
});

test('gonderiYazisi: biçime uymayan yazı olduğu gibi kalır', () => {
  for (const s of ['Yalnız bir açıklama.', 'TR: bir TR: iki', 'EN: once. TR: sonra', 'TR: bir EN: two', 'TR: — EN: only', 'ASTR: yıldız']) {
    const y = gonderiYazisiCoz(s);
    assert.equal(y.duz, s);
    assert.equal(y.tr, '');
    assert.equal(kopyaMetni(y), s);
  }
  assert.equal(gonderiYazisiCoz(undefined).duz, '');
});

test('gonderiYazisi: hiçbir harf kaybolmaz', () => {
  const harf = (s: string) => s.replace(/(^|\s)(TR|EN):/g, ' ').replace(/[\s—–·.]/g, '');
  for (const s of [TAM, 'TASLAK · her zaman. TR: Örnek? — EN: Sample? — #bir', 'TR: Satır bir\nSatır iki — #a#b #c', 'TR: Örnek #ortada kalan. — EN: Text — #a. Son not']) {
    const y = gonderiYazisiCoz(s);
    assert.equal(y.duz, '');
    assert.equal(harf([y.not, y.neZaman, y.tr, y.en, y.etiketler].join(' ')), harf(s));
  }
});

test('gonderiYazisi: kopyalanan yazı', () => {
  const y = gonderiYazisiCoz('TASLAK · her zaman. TR: Örnek. — EN: Sample. — #bir #iki');
  assert.equal(kopyaMetni(y), 'Örnek.\n\nSample.\n\n#bir #iki');
  assert.equal(kopyaMetni(y, 'tr'), 'Örnek.\n\n#bir #iki');
  assert.equal(kopyaMetni(y, 'en'), 'Sample.\n\n#bir #iki');
});

test('"Önce İngilizce": İngilizce önce kopyalanır, tek dil değişmez', () => {
  const y = gonderiYazisiCoz('Önce İngilizce · YouTube başlığı: Sample · Örnek. TR: Örnek yazı. — EN: Sample text. — #bir #iki');
  assert.equal(onceIngilizce(y), true);
  assert.equal(kopyaMetni(y), 'Sample text.\n\nÖrnek yazı.\n\n#bir #iki');
  assert.equal(kopyaMetni(y, 'tr'), 'Örnek yazı.\n\n#bir #iki');
  assert.equal(onceIngilizce(gonderiYazisiCoz('YouTube başlığı: Örnek. TR: Örnek yazı. — EN: Sample text.')), false);
});
