import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kararYaz, kararlariOku, onayKaydinaCevir, ONERI_KARARLARI_YOLU } from './ajanOnerileri';
import { gorunum } from './onaylar';
import { ayarDosyasiVarMi } from './oyunAyarlari';
import { oynaAdresi } from './depoBelgesi';

/** Sahte GitHub: tek dosya; `put` yazmaya verilecek yanıt kodu */
function sahte(dosya: { metin: string }, put = 200) {
  globalThis.fetch = (async (adres: string | URL, s?: RequestInit) => {
    const yanit = (g: unknown, kod = 200) => new Response(JSON.stringify(g), { status: kod });
    const u = String(adres);
    if (s?.method === 'PUT') {
      if (put !== 200) return yanit({ message: 'izin yok' }, put);
      dosya.metin = Buffer.from(JSON.parse(String(s.body)).content, 'base64').toString('utf8');
      return yanit({ content: { html_url: 'x' } });
    }
    if (u.includes(ONERI_KARARLARI_YOLU)) return yanit({ sha: 's', encoding: 'base64', content: Buffer.from(dosya.metin).toString('base64') });
    return yanit({ private: true, default_branch: 'main' });
  }) as typeof fetch;
}

test('Beklet: ajan işinin kararı dosyaya yazılır, geri okunur, günü gelince listeye döner', async () => {
  const dosya = { metin: JSON.stringify({ kararlar: { eski: { durum: 'duzenle', not: 'n', zaman: 1 } } }) };
  sahte(dosya);
  await kararYaz('deneme', { ornek: { durum: 'bekle', tarih: '2026-12-29', zaman: 2 } });
  const k = await kararlariOku('deneme', { taze: true });
  assert.equal(k.eski.durum, 'duzenle');
  assert.deepEqual(k.ornek, { durum: 'bekle', tarih: '2026-12-29', zaman: 2 });
  assert.equal(gorunum(onayKaydinaCevir(k.ornek), '2026-12-28'), 'bekletilen');
  assert.equal(gorunum(onayKaydinaCevir(k.ornek), '2026-12-29'), 'liste');
});

test('Beklet: yazma reddedilirse sessiz kalmaz, hata ekrana gider ve dosya değişmez', async () => {
  const dosya = { metin: '{"kararlar":{}}' };
  sahte(dosya, 403);
  await assert.rejects(kararYaz('deneme', { ornek: { durum: 'bekle', tarih: '2026-12-29', zaman: 2 } }));
  assert.equal(dosya.metin, '{"kararlar":{}}');
});

test('Ayarlar sekmesi: yalnız 404 "yok" sayılır', async () => {
  // Dosyaya `n`, deponun kendisine `depo` yanıtı
  const kod = (n: number, depo = 200) => (async (u: string) => new Response(null, { status: /\/repos\/[^/]+\/[^/]+$/.test(u) ? depo : n })) as typeof fetch;
  assert.equal(await ayarDosyasiVarMi('a/yok', kod(404)), false);
  assert.equal(await ayarDosyasiVarMi('a/var', kod(200)), true);
  assert.equal(await ayarDosyasiVarMi('a/hata', (async () => { throw new Error('ağ'); }) as typeof fetch), true);
  // Depo gizli ve okunamıyor: sekme durur, içinde neden yazar
  assert.equal(await ayarDosyasiVarMi('a/gizli', kod(404, 404)), true);
});

test('Oyna: oynanacak sürümü olmayan oyunda düğme yok', () => {
  assert.equal(oynaAdresi('hkemal94/TheImperialKemskoy', 'https://ornek.test/'), null);
  assert.equal(oynaAdresi('hkemal94/DK-Lite'), 'https://hkemal94.github.io/DK-Lite/');
  assert.equal(oynaAdresi('hkemal94/minigolf', 'https://ornek.test/'), 'https://ornek.test/');
  // Oyunun deposunda yazan eski yayın yeri tablodaki satırın önüne geçmez
  assert.equal(oynaAdresi('hkemal94/minigolf', 'https://hkemal94.github.io/eski/'), 'https://hkemal94.github.io/minigolf/');
});
