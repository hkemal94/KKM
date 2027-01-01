import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  anahtarDurumu, anahtarUyarisi, instagramGonderisi, instagramHesabi, metaHatasi, metinBasi, olcuDegeri,
  sayiAl, sayiYaz, threadsGonderisi, threadsHesabi
} from './sosyalIstatistik';
import { instagramOku, threadsOku, type Getirici } from './sosyalCekici';

test('anahtar: alındığı gün + 60 gün, kalan gün', () => {
  assert.deepEqual(anahtarDurumu('2026-12-01', '2026-12-06'), { bitis: '2027-01-30', kalanGun: 55 });
  assert.deepEqual(anahtarDurumu('2026-10-07', '2026-12-06'), { bitis: '2026-12-06', kalanGun: 0 });
  assert.deepEqual(anahtarDurumu('2026-10-01', '2026-12-06'), { bitis: '2026-11-30', kalanGun: -6 });
});

test('anahtar: tarih yoksa ya da bozuksa bitiş bilinmiyor', () => {
  assert.deepEqual(anahtarDurumu(undefined, '2026-12-06'), {});
  assert.deepEqual(anahtarDurumu('06.12.2026', '2026-12-06'), {});
  assert.deepEqual(anahtarDurumu('2026-02-31', '2026-12-06'), {});
});

test('anahtar uyarısı: 10 gün kala, bitince, tarih yokken; bağlı değilken yok', () => {
  const c = (kalanGun?: number) => ({ bagli: true, anahtar: kalanGun === undefined ? {} : { bitis: 'x', kalanGun } });
  assert.equal(anahtarUyarisi('instagram', c(30)), null);
  assert.equal(anahtarUyarisi('instagram', c(10)), 'Instagram anahtarı 10 gün sonra bitiyor; yenile');
  assert.equal(anahtarUyarisi('threads', c(1)), 'Threads anahtarı 1 gün sonra bitiyor; yenile');
  assert.equal(anahtarUyarisi('instagram', c(0)), 'Instagram anahtarının süresi doldu; yenile');
  assert.equal(anahtarUyarisi('threads', c()), 'Threads anahtarının bitiş tarihi bilinmiyor');
  assert.equal(anahtarUyarisi('instagram', { bagli: false, anahtar: {} }), null);
});

test('sayı: yalnız gerçek sayı, yoksa boş; ekranda "veri yok"', () => {
  assert.equal(sayiAl(12), 12);
  assert.equal(sayiAl('7'), 7);
  assert.equal(sayiAl(undefined), undefined);
  assert.equal(sayiAl('abc'), undefined);
  assert.equal(sayiAl(-1), undefined);
  assert.equal(sayiYaz(undefined), 'veri yok');
  assert.equal(sayiYaz(1234), (1234).toLocaleString('tr-TR'));
});

test('yazının başı tek satır, uzunsa sözcükte kesilir', () => {
  assert.equal(metinBasi('  Merhaba\n\ndünya '), 'Merhaba dünya');
  assert.equal(metinBasi(''), undefined);
  const uzun = metinBasi('bir iki üç dört beş altı yedi sekiz dokuz on', 20)!;
  assert.ok(uzun.endsWith('…') && uzun.length <= 21, uzun);
});

test('insights: iki biçim de okunur, olmayan ölçü boş', () => {
  const ham = { data: [{ name: 'reach', values: [{ value: 40 }] }, { name: 'followers_count', total_value: { value: 9 } }] };
  assert.equal(olcuDegeri(ham, 'reach'), 40);
  assert.equal(olcuDegeri(ham, 'followers_count'), 9);
  assert.equal(olcuDegeri(ham, 'saved'), undefined);
  assert.equal(olcuDegeri(null, 'reach'), undefined);
});

test('Instagram: hesap ve gönderi biçimi', () => {
  assert.deepEqual(instagramHesabi({ user_id: '1', username: 'kemscompany', followers_count: 10, media_count: 3 }),
    { kullaniciAdi: 'kemscompany', takipci: 10, gonderiSayisi: 3 });
  const g = instagramGonderisi(
    { id: '5', caption: 'Ada', media_type: 'VIDEO', media_product_type: 'REELS', timestamp: '2026-12-01T10:00:00+0000', permalink: 'https://instagram.com/p/x', like_count: 4 },
    { data: [{ name: 'reach', values: [{ value: 50 }] }] });
  assert.deepEqual(g, { id: '5', tarih: '2026-12-01T10:00:00+0000', metinBasi: 'Ada', tur: 'Reels', baglanti: 'https://instagram.com/p/x', begeni: 4, yorum: undefined, erisim: 50, kaydetme: undefined });
});

test('Threads: hesap ve gönderi biçimi', () => {
  assert.deepEqual(threadsHesabi({ id: '1', username: 'kemscompany' }, { data: [{ name: 'followers_count', total_value: { value: 3 } }] }),
    { kullaniciAdi: 'kemscompany', takipci: 3 });
  assert.deepEqual(threadsHesabi({ username: 'k' }), { kullaniciAdi: 'k', takipci: undefined });
  const g = threadsGonderisi({ id: '9', text: 'Selam', permalink: 'https://threads.net/x' },
    { data: [{ name: 'views', values: [{ value: 100 }] }, { name: 'likes', values: [{ value: 2 }] }] });
  assert.equal(g.goruntulenme, 100);
  assert.equal(g.begeni, 2);
  assert.equal(g.yanit, undefined);
  assert.equal(g.baglanti, 'https://threads.net/x');
});

test('Meta hatası Türkçe cümle olur, anahtar yazıda geçmez', () => {
  assert.equal(metaHatasi('instagram', { error: { code: 190, message: 'expired' } }), 'Instagram anahtarı geçersiz ya da süresi dolmuş; yenile');
  assert.equal(metaHatasi('threads', { error: { code: 4 } }), 'Threads okuma sınırı doldu; biraz sonra yeniden dene');
  const m = metaHatasi('threads', { error: { code: 1, message: 'bad GIZLI123 token' } }, 'GIZLI123');
  assert.ok(!m.includes('GIZLI123') && m.startsWith("Threads'ten okunamadı"), m);
});

// ---------------------------------------------------------------- okuyucular (sahte ağla)

const cevap = (veri: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(veri) });

test('anahtar yoksa ağa çıkılmaz: "bağlı değil"', async () => {
  let cagri = 0;
  const getir: Getirici = () => { cagri++; return cevap({}); };
  assert.deepEqual(await instagramOku({ getir }), { bagli: false, gonderiler: [], anahtar: {} });
  assert.deepEqual(await threadsOku({ anahtar: '  ', getir }), { bagli: false, gonderiler: [], anahtar: {} });
  assert.equal(cagri, 0);
});

test('Instagram: bir ölçü hata verirse yalnız o alan boş, kart çökmez', async () => {
  const getir: Getirici = adres => {
    const u = new URL(adres);
    if (u.pathname === '/me') return cevap({ username: 'kemscompany', followers_count: 20, media_count: 1 });
    if (u.pathname === '/me/media') return cevap({ data: [{ id: '7', caption: 'İlk', media_type: 'IMAGE', like_count: 3, comments_count: 1, permalink: 'p' }] });
    const m = u.searchParams.get('metric');
    if (m === 'reach') return cevap({ data: [{ name: 'reach', values: [{ value: 33 }] }] });
    return cevap({ error: { code: 100, message: 'desteklenmiyor' } }, false);
  };
  const c = await instagramOku({ anahtar: 'A', tarih: '2026-12-01', bugun: '2026-12-06', getir });
  assert.equal(c.bagli, true);
  assert.equal(c.hata, undefined);
  assert.deepEqual(c.hesap, { kullaniciAdi: 'kemscompany', takipci: 20, gonderiSayisi: 1 });
  assert.equal(c.gonderiler[0].erisim, 33);
  assert.equal(c.gonderiler[0].kaydetme, undefined);
  assert.equal(c.gonderiler[0].tur, 'Görsel');
  assert.deepEqual(c.anahtar, { bitis: '2027-01-30', kalanGun: 55 });
});

test('Instagram: hesabın son 28 günlük görüntülenmesi okunur; gelmezse alan hiç yok', async () => {
  const istek: string[] = [];
  const getir: Getirici = adres => {
    const u = new URL(adres);
    if (u.pathname === '/me') return cevap({ username: 'kemscompany', followers_count: 20 });
    if (u.pathname !== '/me/insights') return cevap({ data: [] });
    istek.push(['metric', 'period', 'metric_type', 'since', 'until'].map(k => u.searchParams.get(k)).join(' '));
    return cevap({ data: [{ name: 'views', total_value: { value: 412 } }] });
  };
  assert.equal((await instagramOku({ anahtar: 'A', getir, simdi: 28 * 86_400_000 })).hesap?.goruntulenme, 412);
  assert.deepEqual(istek, ['views day total_value 0 2419200']);
});

test('Threads: anahtar geçersizse hata yazısı, anahtar sızmaz', async () => {
  const getir: Getirici = () => cevap({ error: { code: 190, message: 'Invalid OAuth access token GIZLI' } }, false);
  const c = await threadsOku({ anahtar: 'GIZLI', getir });
  assert.equal(c.bagli, true);
  assert.equal(c.hata, 'Threads anahtarı geçersiz ya da süresi dolmuş; yenile');
  assert.ok(!JSON.stringify(c).includes('GIZLI'));
});

test('Threads: takipçi okunamazsa yalnız takipçi boş, gönderiler gelir', async () => {
  const getir: Getirici = adres => {
    const u = new URL(adres);
    if (u.pathname.endsWith('/me')) return cevap({ id: '1', username: 'kemscompany' });
    if (u.pathname.endsWith('/me/threads_insights')) return cevap({ error: { code: 10 } }, false);
    if (u.pathname.endsWith('/me/threads')) return cevap({ data: [{ id: '2', text: 'Yazı', permalink: 'q' }] });
    return cevap({ data: [{ name: 'views', values: [{ value: 5 }] }, { name: 'likes', values: [{ value: 1 }] }, { name: 'replies', values: [{ value: 0 }] }, { name: 'reposts', values: [{ value: 0 }] }] });
  };
  const c = await threadsOku({ anahtar: 'A', getir });
  assert.equal(c.hesap?.takipci, undefined);
  assert.equal(c.gonderiler.length, 1);
  assert.equal(c.gonderiler[0].goruntulenme, 5);
  assert.equal(c.gonderiler[0].yanit, 0);
  assert.deepEqual(c.anahtar, {});
});
