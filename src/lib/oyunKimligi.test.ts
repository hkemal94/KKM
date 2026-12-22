import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kisaDurum, tarihleriBul, yolHaritasiniOzetle } from './oyunKimligi';

// 8 Aralık (Kemal: minigolf sayfasının "Neredeyiz"i 1 Aralık'ta kalmıştı)
const gunluklu = `# Minigolf · Yol haritası

## Fener turu · 16 kısaldı (7 Aralık 2026; öneri, \`ajans/fener-16\`)

Ayrıntı.
**Sıradaki:** kalan Fener delikleri (2–5, 7).

## Fener turu · adım 2: 1, 16 ve 18 oynanabilir taslak (6 Aralık 2026; öneri, \`ajans/fener-2\`)

**Sıradaki:** ~~eski soru~~ Cevaplandı.

## Pul: her tur kendi serisi (5 Aralık 2026 akşam; öneri, \`ajans/pul\`)

## Kilit için 30 yıldız (1 Aralık 2026; öneri, \`ajans/kilit\`)

## Neredeyiz

- **Par işareti kalktı (1 Aralık, Kemal):** eski madde.
- 16 Kasım 2026 (PR #1): iskelet.

## Sıradaki

- Eski sıradaki.
`;

test('Neredeyiz eskiyse önceki tarihli başlıklar en yenisi önde başa girer', () => {
  const o = yolHaritasiniOzetle(gunluklu);
  assert.deepEqual(o.neredeyiz, [
    'Fener turu · 16 kısaldı (7 Aralık 2026)',
    'Fener turu · adım 2: 1, 16 ve 18 oynanabilir taslak (6 Aralık 2026)',
    'Pul: her tur kendi serisi (5 Aralık 2026 akşam)',
    'Par işareti kalktı (1 Aralık, Kemal): eski madde.',
    '16 Kasım 2026 (PR #1): iskelet.',
  ]);
  assert.deepEqual(o.siradaki, ['kalan Fener delikleri (2–5, 7).']);
  assert.equal(o.guncelleme, '7 Aralık 2026');
});

test('tarihli başlığı olmayan dosyanın özeti eskisi gibi', () => {
  const md = 'Son güncelleme: **7 Aralık 2026**.\n\n## Neredeyiz\n\n- a\n- b\n- c\n- d\n\n## Sıra\n\n- s\n\n## Sürüm 1.0 (7 Aralık 2026; belge)\n\n- x\n';
  const o = yolHaritasiniOzetle(md);
  assert.deepEqual(o.neredeyiz, ['a', 'b', 'c']);
  assert.deepEqual(o.siradaki, ['s']);
  assert.equal(o.guncelleme, '7 Aralık 2026');
});

test('Neredeyiz başlıklardan yeniyse başlıklar girmez', () => {
  const md = '## Eski iş (1 Aralık 2026; öneri)\n\n## Neredeyiz\n\n- 8 Aralık 2026: yeni\n';
  assert.deepEqual(yolHaritasiniOzetle(md).neredeyiz, ['8 Aralık 2026: yeni']);
});

test('tarihleri bulur, yılı yazmayana verilen yıl', () => {
  assert.deepEqual(tarihleriBul('7 Aralık 2026 ve 1 Aralık; Ocak 2027', 2026), [20261207, 20261201]);
});

test('kısa durum: ilk cümle, yoksa kesilmiş yazı, yoksa Sırada', () => {
  const o = (neredeyiz: string[], siradaki: string[] = []) => ({ neredeyiz, siradaki, bekleyen: [] });
  assert.equal(kisaDurum(o(['15 Aralık: Görsellerdeki beyaz artıklar temizlendi (Kemal). Bölümler ekranında…'])), '15 Aralık: Görsellerdeki beyaz artıklar temizlendi (Kemal).');
  assert.equal(kisaDurum(o(['İskele 3. Sokak taslağı'])), 'İskele 3. Sokak taslağı');
  const uzun = kisaDurum(o(['kelime '.repeat(30)]), 40);
  assert.ok(uzun.endsWith('…') && uzun.length <= 41);
  assert.equal(kisaDurum(o([], ['Sıradaki iş'])), 'Sıradaki iş');
  assert.equal(kisaDurum(null), '');
});

test('başındaki Kısaca ve Sırada satırları (22 Aralık)', () => {
  const md = '# Örnek\n\n**Kısaca:** Oyun `web`de oynanıyor.\n**Sırada:** örnek adım\n  ve devamı.\n\nSon güncelleme: **1 Ocak 2027**.\n\n## Neredeyiz\n\n- a\n';
  const o = yolHaritasiniOzetle(md);
  assert.equal(o.kisaca, 'Oyun web' + 'de oynanıyor.');
  assert.equal(o.sirada, 'örnek adım ve devamı.');
  assert.deepEqual(o.neredeyiz, ['a']);
  assert.equal(kisaDurum(o, 10), 'Oyun webde oynanıyor.');
  // Satır yoksa ya da bir bölümün içindeyse alan yok, özet bugünkü gibi
  const eski = yolHaritasiniOzetle('# Örnek\n\n## Neredeyiz\n\n**Kısaca:** başka yer\n\n- a\n');
  assert.equal('kisaca' in eski || 'sirada' in eski, false);
  assert.deepEqual(eski.neredeyiz, ['a']);
});
