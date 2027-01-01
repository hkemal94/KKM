// Yayın hazırlığı (40 madde): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { YAYIN_GRUPLARI, YAYIN_MADDELERI, SONRADAN_EKLENEN, kemalinSirasi, kanitBaglantisi, playDurumu, yayiniCoz, yayinSayimi } from './yayinHazirligi';

const ornek = (ad: string) => JSON.parse(readFileSync(new URL(`./testVerisi/${ad}.json`, import.meta.url), 'utf-8'));
const madde = (d: ReturnType<typeof yayiniCoz>, id: string) => d!.maddeler.find(m => m.id === id)!;

test('yayin: tanım 40 madde, 1..40 eksiksiz, kimlikler tekil, her madde bir grupta', () => {
  assert.equal(YAYIN_MADDELERI.length, 40);
  assert.deepEqual(YAYIN_MADDELERI.map(m => m.no).sort((a, b) => a - b), Array.from({ length: 40 }, (_, i) => i + 1));
  assert.equal(new Set(YAYIN_MADDELERI.map(m => m.id)).size, 40);
  const gruplar = new Set(YAYIN_GRUPLARI.map(g => g.id));
  for (const m of YAYIN_MADDELERI) assert.ok(gruplar.has(m.grup), m.id);
});

test('yayin: yeni biçim okunur; yazılmayan madde bilinmiyor, bilinmeyen kimlik atlanır', () => {
  const d = yayiniCoz(ornek('yayin-ornek'))!;
  assert.equal(d.bicim, 'yeni');
  assert.equal(d.maddeler.length, 40);
  assert.equal(madde(d, 'tacir-beyani').durum, 'yapildi');
  assert.equal(madde(d, 'tacir-beyani').kanit, 'docs/magaza/kapali-test.md');
  assert.equal(madde(d, 'tacir-beyani').tarih, '2026-12-10');
  assert.equal(madde(d, 'ikon').durum, 'yapildi'); // eski "var" yazısı da kabul
  assert.equal(madde(d, 'android-paketi').durum, 'bilinmiyor'); // tanınmayan durum
  assert.equal(madde(d, 'kapali-test').durum, 'bilinmiyor'); // dosyada yok
  // Yeni alanda olmayan madde eski gruplardan gelir
  assert.equal(madde(d, 'yas-derecelendirmesi').durum, 'taslak');
  assert.equal(madde(d, 'yas-derecelendirmesi').eskidenCevrildi, true);
  // Yeni alan eski çevirinin önüne geçer
  assert.equal(madde(d, 'oyun-ici').durum, 'taslak');
  assert.equal(madde(d, 'oyun-ici').eskidenCevrildi, false);
  const s = yayinSayimi(d.maddeler);
  assert.deepEqual([s.yapildi, s.taslak, s.yapilmadi, s.toplam], [4, 3, 1, 40]);
  assert.equal(s.bilinmiyor, 32);
  assert.deepEqual(d.veriler, ['Yerel kayıt']);
});

test('yayin: dizi biçiminde maddeler de okunur', () => {
  const d = yayiniCoz({ yayin: { maddeler: [{ id: 'ikon', durum: 'yapildi' }, { durum: 'yapildi' }] } })!;
  assert.equal(madde(d, 'ikon').durum, 'yapildi');
  assert.equal(yayinSayimi(d.maddeler).yapildi, 1);
  assert.equal(d.eski, null);
});

test('yayin: eski biçim (DK Lite, 11 Aralık) çevrilir', () => {
  const d = yayiniCoz(ornek('cikis-dk-lite-eski'))!;
  assert.equal(d.bicim, 'eski');
  assert.equal(d.oyun, 'DK Lite');
  assert.equal(madde(d, 'oyun-ici').durum, 'taslak'); // sesler yarım, renk körlüğü yok
  assert.match(madde(d, 'oyun-ici').not, /Renk körlüğü|renk/i);
  assert.equal(madde(d, 'ikon').durum, 'yapildi');
  assert.equal(madde(d, 'hukuki-sayfalar').durum, 'taslak');
  assert.equal(madde(d, 'kapali-test').durum, 'taslak');
  assert.equal(madde(d, 'play-hesabi').durum, 'bilinmiyor');
  const s = yayinSayimi(d.maddeler);
  assert.equal(s.toplam, 40);
  assert.equal(s.yapildi, 1);
  assert.equal(s.taslak, 10); // oyun içi, hukuki, lisanslar, metin, ekran görüntüleri, kategori, üç form, kapalı test
  assert.ok(d.eski && d.eski.gruplar.length === 8);
});

test('yayin: eski biçim, hepsi var olan oyun içi yapıldı; hiçbiri yoksa yapılmadı', () => {
  const g = (durum: string) => ({ gruplar: [{ id: 'menuler', ad: 'M', maddeler: [{ id: 'a', ad: 'A', durum }, { id: 'b', ad: 'B', durum }] }] });
  assert.equal(madde(yayiniCoz(g('var')), 'oyun-ici').durum, 'yapildi');
  assert.equal(madde(yayiniCoz(g('yok')), 'oyun-ici').durum, 'yapilmadi');
  assert.equal(madde(yayiniCoz(ornek('cikis-imperial')), 'oyun-ici').durum, 'taslak'); // yalnız TR yarım
});

test('yayin: bozuk dosya çökmez', () => {
  assert.equal(yayiniCoz(null), null);
  assert.equal(yayiniCoz('x'), null);
  assert.equal(yayiniCoz({ oyun: 'x' }), null);
  const d = yayiniCoz({ yayin: { maddeler: 'bozuk' } })!;
  assert.equal(yayinSayimi(d.maddeler).bilinmiyor, 40);
});

test('yayin: kanıt bağlantısı', () => {
  const depo = 'hkemal94/DK-Lite';
  assert.equal(kanitBaglantisi(depo, 'docs/magaza/kapali-test.md'), 'https://github.com/hkemal94/DK-Lite/blob/HEAD/docs/magaza/kapali-test.md');
  assert.equal(kanitBaglantisi(depo, 'https://kems.company/app-ads.txt'), 'https://kems.company/app-ads.txt');
  assert.equal(kanitBaglantisi(depo, 'docs/yukleme-anahtari.md'), 'https://github.com/hkemal94/DK-Lite/blob/HEAD/docs/yukleme-anahtari.md');
  assert.equal(kanitBaglantisi(depo, ''), null);
  assert.equal(kanitBaglantisi(depo, 'http://ornek.com'), null);
  assert.equal(kanitBaglantisi(depo, '../gizli.md'), null);
  assert.equal(kanitBaglantisi(depo, '/etc/x'), null);
  assert.equal(kanitBaglantisi(depo, 'javascript:alert(1)'), null);
  assert.equal(kanitBaglantisi(depo, 'https://ornek.com/a?token=abc'), null);
  assert.equal(kanitBaglantisi(depo, 'https://kul:sifre@ornek.com/'), null);
  assert.equal(kanitBaglantisi(depo, 'magaza ayarlari.md'), null);
});

test("yayin: Google Play'de nerede (22 Aralık)", () => {
  assert.equal(playDurumu([]), '');
  assert.equal(playDurumu([{ id: 'kapali-test', durum: 'yapilmadi' }]), 'Google Play kapalı test: henüz yok');
  assert.equal(playDurumu([{ id: 'kapali-test', durum: 'taslak' }]), 'Google Play kapalı test: hazırlanıyor');
  assert.equal(playDurumu([{ id: 'kapali-test', durum: 'yapildi' }, { id: 'acik-yayin', durum: 'yapilmadi' }]), 'Google Play kapalı test: yapıldı');
  assert.equal(playDurumu([{ id: 'acik-yayin', durum: 'yapildi' }]), "Google Play'de yayında");
});

test('yayin: başlamış kapalı test "sürüyor", başlamamışı "hazırlanıyor" (24 Aralık)', () => {
  const coz = (test: object, uygulama = 'yapildi') => yayiniCoz({ yayin: { maddeler: { 'play-uygulama': { durum: uygulama }, 'kapali-test': { durum: 'taslak', ...test } } } })!;
  const yazi = (...a: Parameters<typeof coz>) => playDurumu(coz(...a).maddeler).replace('Google Play kapalı test: ', '');
  assert.equal(yazi({}), 'sürüyor');
  assert.equal(yazi({}, 'yapilmadi'), 'hazırlanıyor');
  // Dosyada aşama yazıyorsa o geçerli
  assert.equal(yazi({ asama: 'suruyor' }, 'yapilmadi'), 'sürüyor');
  assert.equal(yazi({ asama: 'hazirlaniyor' }), 'hazırlanıyor');
  assert.equal(yazi({ durum: 'yapildi' }), 'yapıldı');
  // Sayı değişmez: süren iş yapıldı sayılmaz; uygulama maddesi kendiliğinden "sürüyor" olmaz
  assert.deepEqual([yayinSayimi(coz({}).maddeler).yapildi, yayinSayimi(coz({}).maddeler).taslak], [1, 1]);
  assert.equal(coz({}, 'taslak').maddeler.filter(m => m.suruyor).length, 0);
});

test('yayin: gerekmeyen madde toplama girmez; "Senin payın" yalnız sırası Kemal\'de olanlar (24 Aralık)', () => {
  const d = yayiniCoz({ yayin: { maddeler: {
    'play-hesabi': { durum: 'yapildi', sira: 'Kemal' },
    'reklam-hesabi': { durum: 'gerekmiyor', sira: 'Kemal' },
    'hukuki-sayfalar': { durum: 'taslak', sira: 'sonra' },
    'magaza-metni': { durum: 'taslak', sira: 'Kol' },
    'android-paketi': { durum: 'taslak', sira: 'Kemal' }, // sahibi ajans ama sıra Kemal'de
    'yukleme-anahtari': { durum: 'yapilmadi', sira: 'Kemal' },
    'play-uygulama': { durum: 'yapilmadi', sira: 'başka' }, // tanınmayan sıra: sahibine bakılır
    'ikon': { durum: 'yapilmadi' } // sıra yok, sahibi ajans
  } } })!;
  const s = yayinSayimi(d.maddeler);
  assert.deepEqual([s.gerekmiyor, s.toplam], [1, 39]);
  const pay = d.maddeler.filter(m => m.durum !== 'bilinmiyor' && kemalinSirasi(m)).map(m => m.id);
  assert.deepEqual(pay, ['android-paketi', 'yukleme-anahtari', 'play-uygulama']);
  assert.equal(madde(d, 'play-uygulama').sira, undefined);
});

test('yayin: kapalı testten önce dört hazırlık; dosyada yoksa "bilinmiyor", Kemal\'in payına düşmez (24 Aralık)', () => {
  const sira = YAYIN_MADDELERI.map(m => m.id);
  const dort = ['admob-test-modu', 'testci-listesi', 'testci-siparisi', 'kemal-telefonu'];
  assert.deepEqual(sira.slice(sira.indexOf('kapali-test') - 5, sira.indexOf('kapali-test')), [...dort, 'inceleme-onayi']);
  assert.deepEqual(YAYIN_MADDELERI.filter(m => SONRADAN_EKLENEN.has(m.id)).map(m => m.no).sort((a, b) => a - b), Array.from({ length: 14 }, (_, i) => i + 27));
  assert.deepEqual(dort.map(id => YAYIN_MADDELERI.find(m => m.id === id)!.no), [27, 28, 29, 30]);
  // Eski kimlik ve numaralar yerinde
  assert.deepEqual(['play-hesabi', 'play-uygulama', 'kapali-test', 'magaza-baglantisi', 'acilis-denemesi'].map(id => YAYIN_MADDELERI.find(m => m.id === id)!.no), [1, 22, 23, 25, 26]);
  const bos = yayiniCoz({ yayin: { maddeler: { 'kapali-test': { durum: 'taslak' } } } })!;
  for (const id of dort) { assert.equal(madde(bos, id).durum, 'bilinmiyor'); assert.equal(kemalinSirasi(madde(bos, id)), false); }
  const dolu = yayiniCoz({ yayin: { maddeler: { 'testci-siparisi': { durum: 'yapilmadi', sira: 'Kemal' }, 'testci-listesi': { durum: 'yapilmadi' }, 'kemal-telefonu': { durum: 'yapilmadi', sira: 'sonra' } } } })!;
  assert.deepEqual(dolu.maddeler.filter(m => SONRADAN_EKLENEN.has(m.id) && kemalinSirasi(m)).map(m => m.id), ['testci-listesi', 'testci-siparisi']);
});
