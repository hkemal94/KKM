// Ajanın işindeki resim ve videoların çözümü: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hamAdres, isMedyalari } from './ajanIsiMedyasi';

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
