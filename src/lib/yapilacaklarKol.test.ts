// "Kol olarak yaz": üstlenme, cevap, kapatma; Kems aynı anda yazınca hiçbir şey kaybolmaz: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bekleyenSayisi, birlestir, bosBekleyen, durumDegisikligi, geriAlDegisikligi, gonderDegisikligi, kimeGecti, kolCevabi, kolKapat, kolunSatiri, satirYeri,
  kolYenidenAc, kumeler, notOkundu, satirDegistir, satirKimligi, yazilaniCikar, YENI_ONEK, yeniSatir,
  type Bekleyen, type YapilacakSatiri, type YapilacaklarDosyasi
} from './yapilacaklar';
import { tabloKur } from './yapilacaklarDurumu';

const T = (s: string) => new Date(`2026-12-22T${s}:00Z`);
const satir = (d: Partial<YapilacakSatiri> = {}): YapilacakSatiri =>
  ({ code: 'A01', cat: 'A', title: 'Örnek iş', status: 'acik', comment: 'örnek not', sent: true, sentAt: 'g1', handled: false, takenBy: '', log: [], ...d });
const dosya = (...satirlar: YapilacakSatiri[]): YapilacaklarDosyasi => ({ surum: 1, guncellendi: '', satirlar, notlar: [] });
const uygula = (s: YapilacakSatiri, b: Bekleyen) => { const r = birlestir(dosya(s), b); return { s: r.dosya.satirlar[0], cakisan: r.cakisan }; };
const BOS = bosBekleyen();

test('üstlen: boş satır Kol\'a geçer; iki kez uygulanınca aynı', () => {
  const b = kimeGecti(BOS, satir(), 'kol');
  const { s, cakisan } = uygula(satir(), b);
  assert.deepEqual([s.takenBy, s.bucket, s.comment, cakisan.length], ['Kol', 'kol', 'örnek not', 0]);
  assert.deepEqual(uygula(s, b), { s, cakisan: [] });
});

test('üstlenme çakışması: Kems önce davrandıysa ezilmez, söylenir; Kol\'un cevabı yine girer', () => {
  const b = kolCevabi(kimeGecti(BOS, satir(), 'kol'), satir(), 'bakıyorum', T('09:00'));
  const kems = satir({ takenBy: 'Kems', bucket: 'kems', log: [{ who: 'Kems', text: 'aldım', at: '1' }] });
  const { s, cakisan } = uygula(kems, b);
  assert.deepEqual([s.takenBy, s.bucket, s.log!.map(l => l.text)], ['Kems', 'kems', ['aldım', 'bakıyorum']]);
  assert.match(cakisan[0], /^A01: bu arada Kems üstlenmiş/);
  // Üstlenip yazılmadan başka gruba verdiyse de Kems ezilmez
  const ekran = uygula(satir(), b).s;
  assert.equal(uygula(kems, kimeGecti(b, ekran, 'park')).s.takenBy, 'Kems');
});

test('kime geçtiği: Kol\'un üstlenmesi boşalır; Kems\'e verilip Kems üstlendiyse yeniden deneme silmez', () => {
  for (const grup of ['kemal', 'kems', 'park', '']) {
    const s0 = satir({ takenBy: 'Kol', bucket: 'kol' });
    const b = kimeGecti(BOS, s0, grup);
    const { s } = uygula(s0, b);
    assert.deepEqual([s.takenBy, s.bucket], ['', grup]);
    const kems = { ...s, takenBy: 'Kems' };
    assert.deepEqual(uygula(kems, b), { s: kems, cakisan: [] });
  }
  // Kems'in üstünde olduğunu görerek verdiyse geçer
  const k = satir({ takenBy: 'Kems', bucket: 'kems' });
  assert.deepEqual([uygula(k, kimeGecti(BOS, k, 'kemal')).s.takenBy, uygula(k, kimeGecti(BOS, k, 'kemal')).s.bucket], ['', 'kemal']);
});

test('konuşma yalnız sona eklenir; aynı satır iki kez gitmez, aynı metin başka zamanda gider', () => {
  let b = kolCevabi(BOS, satir(), '  ilk ', T('09:00'));
  b = kolCevabi(b, satir(), 'ilk', T('09:05'));
  assert.equal(kolCevabi(b, satir(), '   ', T('09:06')), b);
  const bir = uygula(satir({ log: [{ who: 'Kemal', text: 'eski' }] }), b).s;
  assert.deepEqual(bir.log!.map(l => [l.who, l.text]), [['Kemal', 'eski'], ['Kol', 'ilk'], ['Kol', 'ilk']]);
  assert.deepEqual([bir.log![1].at, typeof bir.log![1].when], [T('09:00').toISOString(), 'string']);
  const kems = { ...bir, log: [...bir.log!, { who: 'Kems', text: 'araya', at: '2' }] };
  assert.deepEqual(uygula(kems, b).s, kems);
  assert.equal(uygula({ ...satir(), log: undefined }, b).s.log!.length, 2);
});

test('kapat: durum, sonuç satırı, Kapandı; yeniden denenince Kems\'in sonradan açması geri alınmaz', () => {
  const b = kolKapat(BOS, satir(), 'bitti', 'tamamlandı', T('10:00'));
  const { s } = uygula(satir(), b);
  assert.deepEqual([s.handled, s.handledBy, s.handledAt, s.status, s.log!.at(-1)!.text], [true, 'Kol', T('10:00').toISOString(), 'bitti', 'tamamlandı']);
  assert.equal(kumeler([s], 'kapandi', { ara: '', durum: '', faz: '', bolum: '' }).length, 1);
  const acilan = { ...s, handled: false, status: 'suruyor' as const };
  assert.deepEqual(uygula(acilan, b), { s: acilan, cakisan: [] });
  assert.equal(uygula(satir(), kolKapat(BOS, satir(), 'bitti', ' ', T('10:00'))).s.log!.length, 0);
});

test('kapatma çakışması: Kems üstlendi, Kems kapattı ya da Kemal yeniden gönderdi', () => {
  const b = kolKapat(BOS, satir(), 'bitti', 'sonuç', T('10:00'));
  for (const [d, ne] of [
    [{ takenBy: 'Kems' }, /Kems üstlenmiş/], [{ handled: true, handledBy: 'Kems', handledAt: 'k' }, /Kems kapatmış/], [{ sentAt: 'g2' }, /yeniden göndermiş/]
  ] as Array<[Partial<YapilacakSatiri>, RegExp]>) {
    const r = uygula(satir(d), b);
    assert.match(r.cakisan[0], ne);
    assert.deepEqual({ ...r.s, log: [] }, satir(d));
    assert.equal(r.s.log!.length, 1); // sonuç cümlesi kaybolmaz
  }
});

test('yeniden aç: gördüğü kapanışı açar; Kems bu arada yeniden kapattıysa açmaz; yazılmamış kapanışı da geri alır', () => {
  const kapali = satir({ handled: true, handledBy: 'Kems', handledAt: 'k1' });
  const b = kolYenidenAc(BOS, kapali);
  assert.deepEqual(uygula(kapali, b).s, { ...kapali, handled: false });
  const yine = { ...kapali, handledAt: 'k2' };
  assert.equal(uygula(yine, b).s.handled, true);
  assert.equal(uygula(yine, b).cakisan.length, 1);
  const kap = kolKapat(BOS, satir(), 'bitti', '', T('10:00'));
  const ac = kolYenidenAc(kap, uygula(satir(), kap).s);
  assert.equal(uygula(satir(), ac).s.handled, false);
  // Kapanış yazılırken açtı: kalan iş yazılanı açar
  assert.equal(uygula(uygula(satir(), kap).s, yazilaniCikar(ac, kap)).s.handled, false);
});

test('son basılan geçerli: kapanıştan sonraki durum; Gönder ve Geri al Kol\'un işini düşürür, cevabı düşürmez', () => {
  const kap = kolKapat(kimeGecti(BOS, satir(), 'kol'), satir(), 'bitti', 'x', T('10:00'));
  assert.deepEqual([uygula(satir(), satirDegistir(kap, 'A01', durumDegisikligi(satir(), 'degis', T('10:01')))).s].map(s => [s.status, s.handled]), [['degis', true]]);
  for (const d of [geriAlDegisikligi(), gonderDegisikligi(T('11:00'))]) {
    const { s } = uygula(satir(), satirDegistir(kap, 'A01', d));
    assert.deepEqual([s.takenBy, s.handled, s.log!.length], ['', false, 1]);
  }
});

test('yazılan Kol işi bekleyenden düşer, yazma sürerken yapılan kalır', () => {
  const g = notOkundu(kolCevabi(kimeGecti(BOS, satir(), 'kol'), satir(), 'bir', T('09:00')), 'n1');
  assert.equal(bekleyenSayisi(g), 2);
  assert.deepEqual(yazilaniCikar(g, g), BOS);
  const yazilan = uygula(satir(), g).s;
  const kalan = yazilaniCikar(notOkundu(kolCevabi(kimeGecti(g, yazilan, 'kems'), yazilan, 'iki', T('09:01')), 'n2'), g);
  assert.deepEqual([kalan.konusma.A01.map(l => l.text), kalan.okunan], [['iki'], ['n2']]);
  assert.deepEqual([uygula(yazilan, kalan).s.bucket, uygula(yazilan, kalan).s.log!.length], ['kems', 2]);
});

test('Kemal\'in düğmeleri Kol\'un alanlarına yazmaz; genel not okundu olur', () => {
  const b = satirDegistir(satirDegistir(BOS, 'A01', { comment: 'a' }), 'A01', durumDegisikligi(satir(), 'yap', T('09:00')));
  assert.deepEqual([b.kol, b.konusma, b.okunan], [{}, {}, []]);
  const d = { ...dosya(), notlar: [{ id: 'n1', text: 'x', done: false }, { id: 'n2', text: 'y' }] };
  assert.deepEqual(birlestir(d, notOkundu(notOkundu(BOS, 'n1'), 'n1')).dosya.notlar.map(n => !!n.done), [true, false]);
});

test('Kol\'un yeni satırı: tanıma öneki durur, yazısı açıklamaya girer, iki kez yazılmaz', () => {
  const y = kolunSatiri(yeniSatir('A', 'Yeni', 'ayrıntı', T('22:30'), 'zz'), T('22:30'));
  assert.ok(y.from!.startsWith(YENI_ONEK));
  assert.ok(y.from!.endsWith(' · Kol · 23 Aralık')); // İstanbul saatiyle
  assert.equal(satirYeri(y), 'gonder'); // Kemal'in listesine düşmez
  assert.deepEqual([y.desc, y.comment, satirKimligi(y)], ['ayrıntı', '', y.from]);
  const b = { ...BOS, yeniler: [y] };
  const bir = birlestir(dosya(satir()), b).dosya;
  assert.deepEqual([bir.satirlar[1].code, birlestir(bir, b).dosya.satirlar.length], ['A02', 2]);
});

test('eski taslak (Kol bölümleri olmadan) okunur ve gider; Kol\'un cevabı kaybolan yazmadan sonra tek kalır', async () => {
  const yer = new Map([['kkm-yapilacaklar-taslak', JSON.stringify({ alanlar: { A01: { comment: 'eski taslak' } }, resimler: {}, yeniler: [], notlar: [] })]]);
  let depo = dosya(satir());
  let kopuk = false;
  const kur = () => tabloKur({
    anahtar: () => 'x', oku: async () => ({ tur: 'dosya', dosya: depo, sha: 's' }), gorselYaz: async () => undefined,
    yaz: async (_, b) => {
      const r = birlestir(depo, b); depo = r.dosya;
      if (kopuk) throw new TypeError('kopuk'); // yazıldı ama cevabı gelmedi
      return { ...r, sha: 's2', eskiSha: 's1' };
    },
    sakla: { al: k => yer.get(k) ?? null, koy: (k, d) => { if (d === null) yer.delete(k); else yer.set(k, d); } }
  });
  const t = kur();
  await t.oku(); await t.yaz();
  assert.equal(depo.satirlar[0].comment, 'eski taslak');
  kopuk = true;
  t.cevapYaz(t.durum().tablo!.satirlar[0], 'cevap'); t.kimeGecti(t.durum().tablo!.satirlar[0], 'kol');
  await t.yaz();
  assert.equal(t.durum().kayit, 'hata');
  depo = { ...depo, satirlar: [{ ...depo.satirlar[0], log: [...depo.satirlar[0].log!, { who: 'Kems', text: 'araya', at: '9' }] }] };
  kopuk = false;
  const t2 = kur(); // sayfa yeniden açıldı
  await t2.oku(); await t2.yaz();
  assert.deepEqual([depo.satirlar[0].log!.map(l => l.text), depo.satirlar[0].takenBy, yer.has('kkm-yapilacaklar-taslak')], [['cevap', 'araya'], 'Kol', false]);
  // Çakışma ekranda söylenir
  depo = dosya(satir({ takenBy: '' })); await t2.oku();
  const s = t2.durum().tablo!.satirlar[0];
  depo = dosya(satir({ takenBy: 'Kems' }));
  t2.kimeGecti(s, 'kol'); await t2.yaz();
  assert.match(t2.durum().uyari!, /Kems üstlenmiş/);
  assert.equal(t2.durum().tablo!.satirlar[0].takenBy, 'Kems');
});
