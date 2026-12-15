// Ajanın işindeki resim ve videoların çözümü: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hamAdres, isMedyalari, soruMedyalari } from './ajanIsiMedyasi';

const A = 'https://github.com/hkemal94/Kems-Ajans/blob';

test('bağlantıdaki tek resim', () => {
  const l = isMedyalari({ baglanti: `${A}/gece-turu-gorseller/gorseller/2026-12-11/x-1.jpg` });
  assert.equal(l.length, 1);
  assert.equal(l[0].tur, 'resim');
  assert.equal(l[0].ad, 'x-1.jpg');
});

test('video bağlantısı', () => {
  const l = isMedyalari({ baglanti: `${A}/mesai-05-12-2026/mesai/oyun/v.mp4` });
  assert.deepEqual(l.map(m => m.tur), ['video']);
});

test('klasörlü yol ve "-2.jpg" kısaltması; bağlantının kendisi tekrar etmez', () => {
  const l = isMedyalari({
    baglanti: `${A}/gece-turu-gorseller/gorseller/2026-12-11/antigravity-merkez-tas-cesme-1.jpg`,
    metin: 'Görseller: `gorseller/2026-12-11/antigravity-merkez-tas-cesme-1.jpg` ve `-2.jpg`.'
  });
  assert.equal(l.length, 2);
  assert.equal(l[1].adaylar[0], `${A}/gece-turu-gorseller/gorseller/2026-12-11/antigravity-merkez-tas-cesme-2.jpg`);
});

test('çıplak dosya adı bağlantının klasöründe, ön ekli hâli yedek', () => {
  const l = isMedyalari({
    baglanti: `${A}/gece-turu-gorseller/gorseller/2026-12-11/antigravity-is2-fabrika-2.jpg`,
    metin: '- **Merkez:** `is2-merkez-1.jpg` ve `-2.jpg`\n- **Fabrika:** `is2-fabrika-1.jpg` ve `-2.jpg`'
  });
  assert.deepEqual(l.map(m => m.ad), ['antigravity-is2-fabrika-2.jpg', 'is2-merkez-1.jpg', 'is2-merkez-2.jpg', 'is2-fabrika-1.jpg']);
  assert.equal(l[1].adaylar[1], `${A}/gece-turu-gorseller/gorseller/2026-12-11/antigravity-is2-merkez-1.jpg`);
});

test('bilgisayardaki yol ve tabansız çıplak ad atlanır; başka deponun adresi ham adrese döner', () => {
  assert.deepEqual(isMedyalari({ baglanti: 'https://github.com/hkemal94/KKM/pull/402', metin: 'logo-seffaf.png ve /tmp/a/b.mp4' }), []);
  assert.equal(hamAdres('https://github.com/hkemal94/KKM/blob/main/public/a.png'), 'https://raw.githubusercontent.com/hkemal94/KKM/main/public/a.png');
});

test('PDF ve Google belgesi "belge" olarak gelir; açılacak adres ve önizleme', () => {
  const pdf = isMedyalari({ baglanti: `${A}/main/oneriler/kitap.pdf` });
  assert.deepEqual(pdf.map(m => m.tur), ['belge']);
  assert.equal(pdf[0].ac, `${A}/main/oneriler/kitap.pdf`);
  const kkm = isMedyalari({ baglanti: 'https://github.com/hkemal94/KKM/blob/main/public/marka/markalar-kitabi.pdf' });
  assert.equal(kkm[0].adaylar[0], 'https://raw.githubusercontent.com/hkemal94/KKM/main/public/marka/markalar-kitabi.pdf');
  assert.equal(kkm[0].ac, 'https://github.com/hkemal94/KKM/blob/main/public/marka/markalar-kitabi.pdf');
  const drive = isMedyalari({ baglanti: 'https://drive.google.com/file/d/abc_12-x/view?usp=sharing' });
  assert.equal(drive[0].tur, 'belge');
  assert.equal(drive[0].onizleme, 'https://drive.google.com/file/d/abc_12-x/preview');
  assert.equal(isMedyalari({ baglanti: 'https://docs.google.com/document/d/XY/edit' })[0].onizleme, 'https://docs.google.com/document/d/XY/preview');
  assert.deepEqual(isMedyalari({ baglanti: 'https://drive.google.com/drive/folders/F1' }), []);
});

// 15 Aralık: her sorunun kendi görselleri (`sorular[].gorseller`)
const B = `${A}/gece-turu-gorseller/gorseller/2026-12-15/x-1.jpg`;
const soru = (id: string, gorseller?: unknown, soruMetni = 'Hangisi?') => ({ id, soru: soruMetni, adaylar: ['a', 'b'], ...(gorseller !== undefined ? { gorseller } : {}) });

test('soru görselleri: klasörlü yol, dosya adı, kısaltma, tam adres, belge', () => {
  const s = soruMedyalari({
    baglanti: B,
    sorular: [
      soru('s1', ['gorseller/2026-12-15/tek.jpg']),
      soru('s2', ['kapi-1.jpg', '-2.jpg', 'https://github.com/hkemal94/KKM/blob/main/public/a.png', 'oneriler/k.pdf']),
      soru('s3'),
    ],
  });
  assert.deepEqual(Object.keys(s), ['s1', 's2']);
  assert.equal(s.s1.length, 1);
  assert.equal(s.s1[0].adaylar[0], `${A}/gece-turu-gorseller/gorseller/2026-12-15/tek.jpg`);
  assert.deepEqual(s.s2.map(m => m.ad), ['kapi-1.jpg', 'kapi-2.jpg', 'a.png', 'k.pdf']);
  assert.equal(s.s2[0].adaylar[1], `${A}/gece-turu-gorseller/gorseller/2026-12-15/x-kapi-1.jpg`);
  assert.equal(s.s2[2].adaylar[0], 'https://raw.githubusercontent.com/hkemal94/KKM/main/public/a.png');
  assert.equal(s.s2[3].tur, 'belge');
});

test('soru görselleri: bozuk alan ve bilgisayardaki yol atlanır', () => {
  assert.deepEqual(soruMedyalari({ baglanti: B, sorular: [soru('s1', 'x.jpg'), soru('s2', [3, null, '', '/tmp/a.jpg'])] }), {});
});

test('soruda gösterilen görsel genel şeritte tekrar görünmez', () => {
  const o = {
    baglanti: B,
    metin: 'Görseller: `gorseller/2026-12-15/tek.jpg`, `gorseller/2026-12-15/genel.jpg`',
    sorular: [soru('s1', ['gorseller/2026-12-15/tek.jpg', 'x-1.jpg'], 'Hangisi? `tek.jpg`')],
  };
  // bağlantının kendisi (x-1.jpg) ve tek.jpg soruda; genelde yalnız genel.jpg kalır
  assert.deepEqual(isMedyalari(o).map(m => m.ad), ['genel.jpg']);
});

test('gorseller olmayan eski satır öncekiyle aynı', () => {
  const o = {
    baglanti: `${A}/gece-turu-gorseller/gorseller/2026-12-11/antigravity-is2-fabrika-2.jpg`,
    metin: '- **Merkez:** `is2-merkez-1.jpg` ve `-2.jpg`',
    sorular: [soru('s1'), soru('s2')],
  };
  assert.deepEqual(isMedyalari(o).map(m => m.ad), ['antigravity-is2-fabrika-2.jpg', 'is2-merkez-1.jpg', 'is2-merkez-2.jpg']);
  assert.deepEqual(soruMedyalari(o), {});
});
