// Oyun sayfasındaki Bağlantılar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_ADS_ADRESI, BAGLANTI_TURLERI, GENEL_GIRIS, acikBaglantilar, baglantiDenetle, baglantiSatirlari,
  kaydaYazilacak, kayittakiBaglantilar
} from './oyunBaglantilari';
import { yayiniCoz } from './yayinHazirligi';

const kabul = (a: string) => { const d = baglantiDenetle(a); assert.ok(d.tamam, `kabul edilmeliydi: ${a}`); };
const ret = (a: string) => { const d = baglantiDenetle(a); assert.equal(d.tamam, false, `reddedilmeliydi: ${a}`); };

test('baglanti: dokuz tür, kimlikler tekil', () => {
  assert.equal(BAGLANTI_TURLERI.length, 9);
  assert.equal(new Set(BAGLANTI_TURLERI.map(t => t.id)).size, 9);
});

test('baglanti: olağan https adresleri kabul', () => {
  kabul('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz012345');
  kabul('https://drive.google.com/drive/folders/1AbCdEfGh?usp=sharing');
  kabul('https://www.canva.com/design/DAGabcdEFG/view?utm_content=DAG&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton');
  kabul('https://play.google.com/store/apps/details?id=company.kems.dklite');
  kabul('https://play.google.com/console/');
  kabul('https://apps.admob.com/');
  kabul('  https://kems.company/app-ads.txt  ');
  assert.deepEqual(baglantiDenetle('  https://kems.company/app-ads.txt '), { tamam: true, adres: 'https://kems.company/app-ads.txt' });
  assert.deepEqual(baglantiDenetle('   '), { tamam: true, adres: '' });
});

test('baglanti: https dışı ve bozuk adres reddedilir', () => {
  ret('http://kems.company/');
  ret('kems.company/app-ads.txt');
  ret('javascript:alert(1)');
  ret('https://');
  ret('https://localhost/');
  ret('https://kems.company/a b');
  ret('https://kems.company/' + 'a'.repeat(600));
});

test('baglanti: şifre, anahtar, kod ve hesap numarası reddedilir', () => {
  ret('https://example.com/x?key=AIzaSyA1b2c3');
  ret('https://example.com/x?api_key=abc');
  ret('https://example.com/x?access_token=abc');
  ret('https://example.com/x?a=1&password=gizli');
  ret('https://example.com/x?sifre=gizli');
  ret('https://example.com/x#token=abc');
  ret('https://example.com/x?code=4/0Ab');
  ret('https://example.com/x?X-Amz-Signature=abc');
  ret('https://drive.google.com/drive/folders/1Ab?resourcekey=0-abc');
  ret('https://kullanici:sifre@example.com/');
  ret('https://play.google.com/console/u/0/developers/1234567890123456789/app/4975123456789012345/app-dashboard');
  ret('https://apps.admob.com/v2/apps/1234567890/overview');
  ret('https://apps.admob.com/v2/apps?pub=ca-app-pub-123');
});

test('baglanti: açık bağlantılar depodan; konsollar genel giriş', () => {
  const a = acikBaglantilar('hkemal94/DK-Lite');
  assert.equal(a.oyun, 'https://hkemal94.github.io/DK-Lite/');
  assert.equal(a.github, 'https://github.com/hkemal94/DK-Lite');
  assert.equal(a.playConsole, GENEL_GIRIS.playConsole);
  assert.equal(a.admob, GENEL_GIRIS.admob);
  assert.equal(a.gizlilik, 'https://kems.company/dk-lite/gizlilik/');
  assert.equal(a.appAds, APP_ADS_ADRESI);
  assert.equal(a.magaza, undefined);
  assert.equal(a.drive, undefined);
  assert.equal(a.tuval, undefined);
  // Gizlilik sayfası bilinmeyen oyunda boş kalır
  assert.equal(acikBaglantilar('hkemal94/minigolf').gizlilik, undefined);
  // Depo yoksa yalnız genel girişler
  assert.deepEqual(Object.keys(acikBaglantilar('')).sort(), ['admob', 'playConsole']);
});

test('baglanti: depodaki dosyadan mağaza ve gizlilik; gizli ya da yanlış adres atlanır', () => {
  const d = yayiniCoz({
    yayin: {
      maddeler: { 'magaza-baglantisi': { durum: 'yapildi', kanit: 'https://play.google.com/store/apps/details?id=a.b' } },
      baglantilar: { gizlilik: 'https://kems.company/minigolf/gizlilik/', appAds: 'https://x.com/a?token=1', oyun: 7 }
    }
  })!;
  assert.equal(d.baglantilar.gizlilik, 'https://kems.company/minigolf/gizlilik/');
  assert.equal(d.baglantilar.oyun, undefined);
  const kanit = (id: string) => d.maddeler.find(m => m.id === id)!.kanit;
  const a = acikBaglantilar('hkemal94/minigolf', { baglantilar: d.baglantilar, magazaKaniti: kanit('magaza-baglantisi') });
  assert.equal(a.magaza, 'https://play.google.com/store/apps/details?id=a.b');
  assert.equal(a.gizlilik, 'https://kems.company/minigolf/gizlilik/');
  assert.equal(a.appAds, APP_ADS_ADRESI); // gizli değer taşıyan atlandı, ortak adres kaldı
  // Mağaza kanıtı Play mağazası değilse mağaza satırına girmez
  assert.equal(acikBaglantilar('hkemal94/minigolf', { magazaKaniti: 'https://kems.company/' }).magaza, undefined);
});

test('baglanti: kayıttaki bağlantılar yalnız tanınan tür ve geçerli adres', () => {
  const k = kayittakiBaglantilar({ depo: 'x/y', baglantilar: { drive: 'https://drive.google.com/drive/folders/1Ab', tuval: 'http://eski', bilinmeyen: 'https://a.com', admob: 'https://apps.admob.com/v2/apps/1234567890' } });
  assert.deepEqual(k, { drive: 'https://drive.google.com/drive/folders/1Ab' });
  assert.deepEqual(kayittakiBaglantilar({ baglantilar: ['https://a.com'] }), {});
  assert.deepEqual(kayittakiBaglantilar(undefined), {});
});

test('baglanti: satırlar; Kemal\'in yazdığı önce, boş olan boş', () => {
  const s = baglantiSatirlari(acikBaglantilar('hkemal94/DK-Lite'), { drive: 'https://drive.google.com/x', gizlilik: 'https://kems.company/g/' });
  assert.equal(s.length, 9);
  const satir = (id: string) => s.find(x => x.id === id)!;
  assert.equal(satir('drive').kaynak, 'senin');
  assert.equal(satir('gizlilik').adres, 'https://kems.company/g/');
  assert.equal(satir('gizlilik').kaynak, 'senin');
  assert.equal(satir('oyun').kaynak, 'depodan');
  assert.equal(satir('playConsole').kaynak, 'genel');
  assert.equal(satir('tuval').kaynak, null);
  assert.equal(satir('tuval').adres, '');
});

test('baglanti: kayda yazılan düz nesne; boşsa anahtar çıkar, geçersizse yazılmaz', () => {
  const meta = { depo: 'hkemal94/DK-Lite', baglantilar: { drive: 'https://eski' } };
  const y = kaydaYazilacak(meta, { drive: ' https://drive.google.com/x ', tuval: '' })!;
  assert.deepEqual(y, { depo: 'hkemal94/DK-Lite', baglantilar: { drive: 'https://drive.google.com/x' } });
  for (const v of Object.values(y.baglantilar as Record<string, unknown>)) assert.equal(typeof v, 'string');
  const bos = kaydaYazilacak(meta, { drive: '' })!;
  assert.deepEqual(bos, { depo: 'hkemal94/DK-Lite' });
  assert.ok(!('baglantilar' in bos));
  assert.equal(kaydaYazilacak(meta, { drive: 'https://x.com/?key=1' }), null);
  assert.deepEqual(kaydaYazilacak(undefined, {}), {});
  // Hiçbir değer undefined değil
  assert.ok(!JSON.stringify(y).includes('undefined'));
});
