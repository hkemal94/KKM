import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aracHakkiSatirlari, uyariSatirlari } from './aracHaklari';

test('gece özetindeki araç hakları " · " ile satırlara bölünür', () => {
  assert.deepEqual(
    aracHakkiSatirlari('Cloudflare görsel hakkı doldu (02.12 17:52); yarın yenilenir. · Canva hakkı doldu (02.12 18:10)'),
    ['Cloudflare görsel hakkı doldu (02.12 17:52); yarın yenilenir.', 'Canva hakkı doldu (02.12 18:10)'],
  );
});

test('alan yoksa ya da yazı değilse boş liste (eski kayıtlar bozulmaz)', () => {
  assert.deepEqual(aracHakkiSatirlari(undefined), []);
  assert.deepEqual(aracHakkiSatirlari(null), []);
  assert.deepEqual(aracHakkiSatirlari(3), []);
  assert.deepEqual(aracHakkiSatirlari('   '), []);
});

test('tek satırlık araç hakkı tek satır kalır; noktalı tarih bölünmez', () => {
  assert.deepEqual(aracHakkiSatirlari('Canva hakkı doldu (02.12 18:10)'), ['Canva hakkı doldu (02.12 18:10)']);
});

test('limit uyarısı satır sonlarından bölünür, boş satır atlanır', () => {
  assert.deepEqual(
    uyariSatirlari('Kullanım sınırı yaklaştı.\n\nCloudflare görsel hakkı doldu (02.12 17:52); yarın yenilenir.\r\n'),
    ['Kullanım sınırı yaklaştı.', 'Cloudflare görsel hakkı doldu (02.12 17:52); yarın yenilenir.'],
  );
});

test('tek satırlık eski limit uyarısı aynen kalır', () => {
  assert.deepEqual(uyariSatirlari('Bu hafta sınıra yakınız'), ['Bu hafta sınıra yakınız']);
  assert.deepEqual(uyariSatirlari(undefined), []);
});
