import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evrenRaporu, raporMarkdown, tarihliSatirlar } from './evrenRaporu';
import type { Item } from '../types';

// Uydurma maddeler
const m = (id: string, type: string, title: string, metadata: Record<string, unknown> = {}, notes = `${title} uydurma bir örnektir.`): Item =>
  ({ id, type, title, notes, metadata, area: 'duzada', status: 'Fikir', priority: 'orta', tags: [], links: [], images: [], isProposal: false, archived: false, createdAt: 1, updatedAt: 1 } as unknown as Item);
const uzun = `Uydurma uzun özet. ${'Bir cümle daha. '.repeat(20)}`.trim();
const maddeler = [
  m('y', 'yer', 'Örnek Mahalle', { adKokeni: 'x' }), m('k', 'mekân', 'Örnek Mekân', { region: 'Örnek Mahalle', faaliyet: '1950' }, uzun),
  m('a', 'yer_adi', 'Örnek Tepe', { region: 'Örnek Mahalle' }), m('p', 'kisi', 'Örnek Kişi', { profession: 'örnek meslek' })
];

test('.md çıktısı bugünkü hâliyle kalır: özetler tam, bütün bölümler ve tarihçe içinde', () => {
  const r = { ...evrenRaporu(maddeler), tarih: '1 Ocak 2027' };
  r.tarihce = [{ tarih: 'Adı antik bir sözcükten gelir', madde: 'Örnek Tepe', maddeId: 'a', alan: 'Adın kökeni' }, ...r.tarihce];
  const md = raporMarkdown(r);
  assert.equal(md, MD);
});

test('ekrandaki Tarihçe: yalnız tarihi olanlar; köken açıklaması girmez, uzun yazının tarihli parçası kalır', () => {
  const s = (tarih: string, alan = 'Faaliyette') => ({ tarih, alan, madde: 'Örnek', maddeId: 'x' });
  assert.deepEqual(tarihliSatirlar([
    s('18. yüzyıl'), s('1950–1980 arası'), s('1980 sonrası (2010\'larda taşındı)'), s('Adı antik çağdan gelir'),
    s('Adı 1902 kaydında geçer', 'Adın kökeni'), s('Ailesi 2000 sonrası geldi', 'Köken'), s('Kooperatif; fabrika işletir. Örnek markası (1994): zeytin'), s('19. yüzyılda. Sonra kapandı')
  ]).map(x => x.tarih), ['18. yüzyıl', '1950–1980 arası', '1980 sonrası (2010\'larda taşındı)', 'Örnek markası (1994): zeytin', '19. yüzyılda']);
});

/** Değişiklikten önceki kodun ürettiği çıktı */
const MD = [
  "# Düzada Evren Raporu",
  "",
  "Kems Komuta Merkezi · 1 Ocak 2027",
  "",
  "## Ada",
  "",
  "- **Konum:** 39,60° K · 25,85° D",
  "- **Yüzölçümü:** 79,4 km²",
  "- **Doğu–batı:** 13,1 km",
  "- **Kuzey–güney:** 8,9 km",
  "- **Kıyı:** 36,9 km",
  "- **Zirve:** Ada Tepesi, 742 m",
  "",
  "## Mahalleler",
  "",
  "### Örnek Mahalle",
  "",
  "",
  "Örnek Mahalle uydurma bir örnektir.",
  "",
  "_2 madde bu mahallede_",
  "",
  "## Kurumlar (0)",
  "",
  "_boş_",
  "",
  "## Mekânlar (1)",
  "",
  "- **Örnek Mekân** · Örnek Mahalle — Uydurma uzun özet. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha. Bir cümle daha.",
  "",
  "## Cadde, meydan ve yer adları (1)",
  "",
  "- **Örnek Tepe** · Örnek Mahalle — Örnek Tepe uydurma bir örnektir.",
  "",
  "## Aileler (0)",
  "",
  "_boş_",
  "",
  "## Olaylar (0)",
  "",
  "_boş_",
  "",
  "## Kişiler (1)",
  "",
  "- **Örnek Kişi**",
  "",
  "## Tarihçe",
  "",
  "_Maddelerin künyesindeki tarihler._",
  "",
  "- **Adı antik bir sözcükten gelir** · Örnek Tepe (adın kökeni)",
  "- **1950** · Örnek Mekân (faaliyette)",
  "",
  "## Durum",
  "",
  "- Viki maddesi: 4",
  "- Taslak: 3",
  ""
].join("\n");
