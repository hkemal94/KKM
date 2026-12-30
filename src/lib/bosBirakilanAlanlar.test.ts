// Kemal'in bilerek boş bıraktığı alanlar yeniden sorulmaz (30 Aralık): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bosBirakilanlar } from './bosBirakilanAlanlar';
import { semaAlanlari } from './alanSablonu';
import { bosAlanlar } from './taslakIstegi';
import { bosluklariCikar } from '../components/Bosluklar';
import type { Item } from '../types';

const TURLER: Record<string, string> = {
  madde_1795530051262_pbay7: 'aile', madde_1796737207926: 'aile', kems_company: 'marka', madde_1795501914241_aw8g0: 'yer_adi'
};
const madde = (id: string, type: string): Item => ({
  id, title: 'Deneme', area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [], notes: '', images: [],
  isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '', metadata: { profile: {} }
} as unknown as Item);
const turu = (id: string) => TURLER[id] || 'kisi';
const sorulanlar = (i: Item, secenek = {}) => bosluklariCikar([i], secenek).map(b => b.alanId);

test('yirmi alan: hepsi şablonda var, başka maddede sorulur, bu maddede sorulmaz', () => {
  const liste = bosBirakilanlar();
  assert.equal(liste.length, 20);
  for (const [id, alan] of liste) {
    const tur = turu(id);
    assert.ok(semaAlanlari(tur as never).some(f => f.id === alan), `${tur}.${alan} şablonda yok`);
    assert.ok(sorulanlar(madde('baska', tur)).includes(alan), `${tur}.${alan} zaten sorulmuyor`);
    assert.ok(!sorulanlar(madde(id, tur)).includes(alan), `${id}.${alan} hâlâ soruluyor`);
    // Kemal sonradan bir öneriyi onaylarsa yine yazılabilir
    assert.ok(sorulanlar(madde(id, tur), { yazilabilirler: true }).includes(alan), `${id}.${alan} yazılamıyor`);
  }
});

test('bilerek boş alan ajana giden taslak isteğinde "boş" diye geçmez', () => {
  assert.doesNotMatch(bosAlanlar(madde('madde_1795501914241_aw8g0', 'yer_adi')), /adın kökeni/);
  assert.match(bosAlanlar(madde('baska', 'yer_adi')), /adın kökeni/);
});
