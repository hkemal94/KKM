// Cards Club kozmetikleri ve ödülleri: `npm test` (8 Aralık)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ETKINLIK_SAYISI, acilisYazisi, kartDeposuBul, kopyala, kozmetikDegisiklikleri, kozmetikDenetle, kozmetikMetin,
  odulTablosu, oyundaSayaci, renkEkle, renkKimligi, varsayilanYap, type KozmetikDosyasi
} from './kartKozmetikleri';

const hep = { tur: 'hep' as const };
const ornek = (): KozmetikDosyasi => ({
  _aciklama: 'deneme',
  gruplar: {
    masaRengi: { ad: 'Masa rengi', ogeler: {
      lacivert: { ad: 'Lacivert', oyunda: true, acilis: hep, varsayilan: true, renk: '#0e1c4f' },
      cuha: { ad: 'Çuha yeşili', oyunda: true, acilis: hep, renk: '#1d4b2f' }
    } },
    masaDokusu: { ad: 'Masa dokusu', ogeler: {
      cuha: { ad: 'Çuha', oyunda: true, acilis: hep, varsayilan: true },
      ahsap: { ad: 'Ahşap', oyunda: true, acilis: { tur: 'buyukPul', sira: 1 } },
      tas: { ad: 'Taş', oyunda: true, acilis: { tur: 'etkinlik', sira: 3 } }
    } },
    kartOnu: { ad: 'Kartın önü', ogeler: { sade: { ad: 'Sade', oyunda: true, acilis: hep, varsayilan: true } } },
    kartArkasi: { ad: 'Kartın arkası', ogeler: {
      'gecis-lacivert': { ad: 'Lacivert', oyunda: true, acilis: hep, varsayilan: true },
      'etkinlik-2': { ad: 'Etkinlik 2 arkası', oyunda: true, acilis: { tur: 'etkinlik', sira: 2 } }
    } },
    kazanma: { ad: 'Kazanma hareketi', ogeler: {
      yelpaze: { ad: 'Yelpaze', oyunda: true, acilis: hep, varsayilan: true },
      damga: { ad: 'Damga', oyunda: false, acilis: { tur: 'buyukPul', sira: 3 } }
    } }
  }
});

test('örnek dosya kurallara uyar', () => {
  assert.deepEqual(kozmetikDenetle(ornek(), ornek()), []);
});

test('varsayılan oyunda ve baştan açık olmalı; tek varsayılan', () => {
  const d = ornek();
  d.gruplar.kartOnu.ogeler.sade.oyunda = false;
  const h = kozmetikDenetle(d, ornek());
  assert.ok(h.some(s => s.includes('varsayılan öğe oyunda olmalı')));
  assert.ok(h.some(s => s.includes('en az bir öğe oyunda')));
  const d2 = ornek();
  d2.gruplar.masaDokusu.ogeler.ahsap.varsayilan = true;
  assert.ok(kozmetikDenetle(d2, ornek()).some(s => s.includes('tam bir varsayılan öğe olmalı (2 var)')));
});

test('etkinlik sırası 1–19, büyük pul ≥ 1 tam sayı', () => {
  const d = ornek();
  d.gruplar.masaDokusu.ogeler.tas.acilis = { tur: 'etkinlik', sira: ETKINLIK_SAYISI + 1 };
  d.gruplar.masaDokusu.ogeler.ahsap.acilis = { tur: 'buyukPul', sira: 1.5 };
  const h = kozmetikDenetle(d, ornek());
  assert.equal(h.length, 2);
});

test('etkinlik-N arkası yalnız N. etkinlikle açılır', () => {
  const d = ornek();
  d.gruplar.kartArkasi.ogeler['etkinlik-2'].acilis = { tur: 'etkinlik', sira: 4 };
  assert.ok(kozmetikDenetle(d, ornek()).some(s => s.includes('yalnız 2. etkinlikle')));
});

test('masa rengi dışında yeni öğe eklenemez; masa rengine renk eklenir', () => {
  const d = ornek();
  d.gruplar.kartOnu.ogeler.yeni = { ad: 'Yeni', oyunda: true, acilis: hep };
  assert.ok(kozmetikDenetle(d, ornek()).some(s => s.includes('öğe eklenemez')));
  const r = renkEkle(ornek(), 'Gece mavisi', '#22335A');
  assert.deepEqual(r.gruplar.masaRengi.ogeler['gece-mavisi'], { ad: 'Gece mavisi', oyunda: true, acilis: hep, renk: '#22335a' });
  assert.deepEqual(kozmetikDenetle(r, ornek()), []);
  assert.equal(Object.keys(ornek().gruplar.masaRengi.ogeler).length, 2, 'asıl dosya değişmez');
});

test('renk kimliği addan; Türkçe harfler sadeleşir, çakışırsa sayı alır', () => {
  assert.equal(renkKimligi('Çuha Yeşili', []), 'cuha-yesili');
  assert.equal(renkKimligi('Çuha', ['cuha']), 'cuha-2');
  assert.equal(renkKimligi('!!', []), 'renk');
});

test('varsayılan yap: tek işaret kalır', () => {
  const d = varsayilanYap(ornek(), 'masaRengi', 'cuha');
  assert.equal(d.gruplar.masaRengi.ogeler.cuha.varsayilan, true);
  assert.equal('varsayilan' in d.gruplar.masaRengi.ogeler.lacivert, false);
});

test('değişiklik listesi: eski → yeni', () => {
  const d = kopyala(ornek());
  d.gruplar.kazanma.ogeler.damga.oyunda = true;
  d.gruplar.masaDokusu.ogeler.tas.acilis = { tur: 'buyukPul', sira: 2 };
  const l = kozmetikDegisiklikleri(ornek(), renkEkle(d, 'Bordo', '#5a2328'));
  assert.deepEqual(l.map(s => `${s.oge} ${s.alan}: ${s.eski} → ${s.yeni}`), [
    'Bordo Yeni öğe: yok → #5a2328 · oyunda · Baştan açık',
    'Taş Açılış: 3. etkinlik → 2. büyük pul',
    'Damga Oyunda: hayır → evet'
  ]);
  assert.deepEqual(kozmetikDegisiklikleri(ornek(), ornek()), []);
});

test('ödül tablosu açılıştan türetilir', () => {
  const t = odulTablosu(ornek());
  assert.equal(t.etkinlik.length, ETKINLIK_SAYISI);
  assert.deepEqual(t.etkinlik[1].map(o => o.id), ['etkinlik-2']);
  assert.deepEqual(t.etkinlik[2].map(o => o.id), ['tas']);
  assert.equal(t.buyukPul.length, 3);
  assert.deepEqual(t.buyukPul[0].map(o => o.id), ['ahsap']);
  assert.deepEqual(t.buyukPul[1], []);
  assert.deepEqual(t.buyukPul[2].map(o => `${o.id}:${o.oyunda}`), ['damga:false']);
});

test('sayaç, açılış yazısı, depo, metin biçimi', () => {
  assert.deepEqual(oyundaSayaci(ornek(), 'kazanma'), { oyunda: 1, toplam: 2 });
  assert.equal(acilisYazisi({ tur: 'etkinlik', sira: 7 }), '7. etkinlik');
  assert.equal(kartDeposuBul('hkemal94/kart-oyunu', ''), 'hkemal94/kart-oyunu');
  assert.equal(kartDeposuBul('', 'Düzada Cards Club'), 'hkemal94/kart-oyunu');
  assert.equal(kartDeposuBul('hkemal94/minigolf', 'x'), '');
  assert.ok(kozmetikMetin(ornek()).endsWith('}\n'));
});
