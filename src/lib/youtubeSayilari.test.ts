import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VARSAYILAN } from './icerikProfilleri';
import { kanalHesabi, kanallariCoz, youtubeHatasi, youtubeOku, type YoutubeGetirici } from './youtubeSayilari';

const ANAHTAR = 'uydurma-anahtar';
const cevap = (veri: unknown, ok = true): YoutubeGetirici => async () => ({ ok, json: async () => veri });

test('anahtar yokken bağlı değil ve hiç istek gitmez', async () => {
  const getir: YoutubeGetirici = async () => { throw new Error('istek gitmemeliydi'); };
  assert.deepEqual(await youtubeOku({ getir }), { bagli: false, kanallar: [] });
  assert.deepEqual(await youtubeOku({ anahtar: '  ', getir }), { bagli: false, kanallar: [] });
});

test('kanal ayarı: ad, kimlik ya da adres; tanınmayan atlanır; ayar yoksa varsayılan', () => {
  assert.equal(kanalHesabi('https://www.youtube.com/@ornek.kanal/videos'), '@ornek.kanal');
  assert.equal(kanalHesabi(`https://youtube.com/channel/UC${'a'.repeat(22)}`), `UC${'a'.repeat(22)}`);
  assert.equal(kanalHesabi('ornek'), null);
  assert.deepEqual(kanallariCoz('a=@ornek, b = https://www.youtube.com/@ikinci ,bozuk, c=?, a=@ucuncu'), [{ profil: 'a', hesap: '@ornek' }, { profil: 'b', hesap: '@ikinci' }]);
  const varsayilan = [{ profil: 'eylul-altunkaya', hesap: '@eylulaltunkaya' }, { profil: 'kems-company', hesap: '@kemscompany' }];
  assert.deepEqual([kanallariCoz(undefined), kanallariCoz('  ')], [varsayilan, varsayilan]);
  // Varsayılanların her biri İçerik'te YouTube'u açık bir profildir, adresi de tutar
  for (const k of varsayilan) assert.ok(VARSAYILAN.profiller.find(p => p.id === k.profil)?.kanallar.some(x => x.platform === 'youtube' && x.acik && (!x.adres || kanalHesabi(x.adres) === k.hesap)));
});

test('sayılar okunur; anahtar yalnız başlıkta, adreste ve cevapta yok', async () => {
  const giden: Array<[string, Record<string, string>]> = [];
  const c = await youtubeOku({
    anahtar: ANAHTAR, kanallar: 'a=@ornek', simdi: new Date('2027-01-01T10:00:00Z'),
    getir: async (adres, basliklar) => { giden.push([adres, basliklar]); return { ok: true, json: async () => ({ items: [{ statistics: { subscriberCount: '12300', viewCount: '456789', videoCount: '12', hiddenSubscriberCount: false } }] }) }; }
  });
  assert.deepEqual(c, { bagli: true, okundu: '2027-01-01T10:00:00.000Z', kanallar: [{ profil: 'a', hesap: '@ornek', abone: 12300, izlenme: 456789, video: 12 }] });
  assert.equal(giden.length, 1);
  assert.ok(giden[0][0].includes('forHandle=%40ornek') && !giden[0][0].includes(ANAHTAR));
  assert.equal(giden[0][1]['X-Goog-Api-Key'], ANAHTAR);
  assert.ok(!JSON.stringify(c).includes(ANAHTAR));
});

test('gizli abone sayısı gizli yazılır; gelmeyen sayı boş; bulunamayan kanal söylenir', async () => {
  const oku = async (g: YoutubeGetirici) => (await youtubeOku({ anahtar: ANAHTAR, kanallar: 'a=@ornek', getir: g })).kanallar[0];
  assert.deepEqual(await oku(cevap({ items: [{ statistics: { hiddenSubscriberCount: true, subscriberCount: '0', videoCount: 'x' } }] })), { profil: 'a', hesap: '@ornek', aboneGizli: true, izlenme: undefined, video: undefined });
  assert.equal((await oku(cevap({}))).hata, 'kanal bulunamadı');
});

test('hatada Google\'ın yazısı ve anahtar aktarılmaz', async () => {
  const hatali = { error: { message: `API key ${ANAHTAR} not valid`, errors: [{ reason: 'badRequest' }], details: [{ reason: 'API_KEY_INVALID' }] } };
  const c = await youtubeOku({ anahtar: ANAHTAR, kanallar: 'a=@ornek', getir: cevap(hatali, false) });
  assert.equal(c.kanallar[0].hata, 'anahtar geçersiz ya da kısıtlı');
  assert.ok(!JSON.stringify(c).includes(ANAHTAR));
  assert.equal(youtubeHatasi({ error: { errors: [{ reason: 'quotaExceeded' }] } }), 'günlük okuma hakkı doldu, yarın yeniden okunur');
  const ag = await youtubeOku({ anahtar: ANAHTAR, kanallar: 'a=@ornek', getir: async () => { throw new Error(ANAHTAR); } });
  assert.equal(ag.kanallar[0].hata, 'bağlantı kurulamadı');
  assert.ok(!JSON.stringify(ag).includes(ANAHTAR));
});
