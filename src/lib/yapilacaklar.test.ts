// Yapılacaklar tablosu: KKM ve Kems aynı dosyaya yazar, hiçbiri ötekinin değişikliğini silmez: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  birlestir, bosBekleyen, durumDegisikligi, ESKI_ONEK, eskiIslerdenSatirlar, geriAlDegisikligi, gonderDegisikligi, gonderiKovasi, KOVA_ADLARI, kumeler, notlariAyir, resimEkle,
  satirDegistir, satirDurumu, satirKimligi, sayaclar, siradakiKod, sonHareketler, tabloMetni, tabloyuCoz, yazilaniCikar, yeniSatir,
  type Bekleyen, type YapilacakSatiri, type YapilacaklarDosyasi
} from './yapilacaklar';

const T = (s: string) => new Date(`2026-12-22T${s}:00Z`);
const satir = (code: string, d: Partial<YapilacakSatiri> = {}): YapilacakSatiri =>
  ({ code, cat: code[0], title: `Örnek ${code}`, desc: '', kind: 'kayitli', status: 'acik', phase: '', comment: '', order: Number(code.slice(1)), images: [], visual: false, ...d });
const dosya = (...satirlar: YapilacakSatiri[]): YapilacaklarDosyasi => ({ surum: 1, guncellendi: '', satirlar, notlar: [] });
const bul = (d: YapilacaklarDosyasi, code: string) => d.satirlar.find(s => s.code === code)!;
const bekleyen = (...d: Array<[string, Parameters<typeof satirDegistir>[2]]>) => d.reduce<Bekleyen>((b, [k, x]) => satirDegistir(b, k, x), bosBekleyen());
const SUZGEC = { ara: '', durum: '', faz: '', bolum: '' };

test('iki taraf farklı satırları değiştirir: ikisi de kalır', () => {
  const kems = dosya(satir('A01', { status: 'bitti', log: [{ who: 'Kems', text: 'oldu' }] }), satir('A02'), satir('A03'));
  const { dosya: d, eksik } = birlestir(kems, bekleyen(['A02', { status: 'yap' }]));
  assert.equal(bul(d, 'A01').status, 'bitti');
  assert.equal(bul(d, 'A02').status, 'yap');
  assert.equal(d.satirlar[0], kems.satirlar[0]);
  assert.deepEqual(eksik, []);
});

test('aynı satırda farklı alanlar: Kems\'in konuşması, grubu ve bilinmeyen alan durur', () => {
  const kems = dosya({ ...satir('A01', { sent: true, takenBy: 'Kems', bucket: 'kems', handledAt: 'x', log: [{ who: 'Kems', text: 'aldım' }] }), ileride: 1 } as YapilacakSatiri);
  const d = birlestir(kems, bekleyen(['A01', { comment: 'yeni not', phase: '2' }])).dosya;
  assert.deepEqual(d.satirlar[0], { ...kems.satirlar[0], comment: 'yeni not', phase: '2' });
});

test('aynı satırda aynı alan: Kemal\'in dokunduğu geçerli, dokunmadığı alan Kems\'in', () => {
  const kems = dosya(satir('A01', { status: 'bitti', comment: 'eski' }));
  const d = birlestir(kems, bekleyen(['A01', { status: 'degis' }])).dosya;
  assert.equal(d.satirlar[0].status, 'degis');
  assert.equal(d.satirlar[0].comment, 'eski');
});

test('tabloda artık olmayan satır yeniden yaratılmaz, bildirilir', () => {
  const s = birlestir(dosya(satir('A01')), resimEkle(bekleyen(['A09', { comment: 'x' }]), 'A09', 'r.jpg'));
  assert.equal(s.dosya.satirlar.length, 1);
  assert.deepEqual(s.eksik, ['A09']);
});

test('yeni satır: bölümün sıradaki kodu; Kems aynı kodu aldıysa bir sonraki; iki kez uygulanınca tek satır', () => {
  const y = yeniSatir('P', '  Örnek iş ', 'not', T('09:00'), 'aaaa');
  let b: Bekleyen = { ...bosBekleyen(), yeniler: [y] };
  assert.equal(birlestir(dosya(satir('P07'), satir('P08')), b).dosya.satirlar[2].code, 'P09');
  b = satirDegistir(b, satirKimligi(y), { status: 'yap' }); // yazılmadan düzenlendi
  const kems = dosya(satir('P08'), satir('P09', { title: "Kems'in satırı", order: 40 }));
  const bir = birlestir(kems, b).dosya;
  assert.equal(bir.satirlar.length, 3);
  assert.deepEqual([bir.satirlar[2].code, bir.satirlar[2].status, bir.satirlar[2].order, bir.satirlar[2].title], ['P10', 'yap', 41, 'Örnek iş']);
  assert.deepEqual(birlestir(bir, b).dosya, bir);
});

test('sıradaki kod: boş bölüm 01, aradaki silinmiş numara yeniden verilmez, 99\'dan sonra 100', () => {
  assert.equal(siradakiKod([], 'S'), 'S01');
  assert.equal(siradakiKod([satir('A01'), satir('A05'), satir('B09')], 'A'), 'A06');
  assert.equal(siradakiKod([satir('A99')], 'A'), 'A100');
});

test('görsel: Kems\'in eklediği görselle birleşir, tekrar girmez', () => {
  const b = resimEkle(resimEkle(bosBekleyen(), 'A01', 'k.jpg'), 'A01', 'k.jpg');
  const d = birlestir(dosya(satir('A01', { images: ['kems.jpg'] })), b).dosya;
  assert.deepEqual(d.satirlar[0].images, ['kems.jpg', 'k.jpg']);
  assert.deepEqual(birlestir(d, b).dosya.satirlar[0].images, ['kems.jpg', 'k.jpg']);
});

test('Gönder: cevabı kaybolan yazma yeniden denenince Kems\'in üstlenmesi silinmez', () => {
  const b = bekleyen(['A01', { ...gonderDegisikligi(T('09:00')), comment: 'not' }]);
  const yazilan = birlestir(dosya(satir('A01')), b).dosya;
  assert.deepEqual([yazilan.satirlar[0].sent, yazilan.satirlar[0].handled, yazilan.satirlar[0].takenBy], [true, false, '']);
  const kems = dosya({ ...yazilan.satirlar[0], takenBy: 'Kems', handled: true, bucket: 'kems' });
  assert.deepEqual(birlestir(kems, b).dosya.satirlar[0], kems.satirlar[0]);
});

test('Geri al: satır listeye döner, konuşma durur; sonra yeniden Gönder yeni gönderimdir', () => {
  const s = satir('A01', { sent: true, sentAt: T('08:00').toISOString(), handled: true, handledBy: 'Kol', takenBy: 'Kol', log: [{ who: 'Kol', text: 'bitti' }] });
  const d = birlestir(dosya(s), bekleyen(['A01', geriAlDegisikligi()])).dosya;
  assert.deepEqual([d.satirlar[0].sent, d.satirlar[0].handled, d.satirlar[0].takenBy, d.satirlar[0].log!.length], [false, false, '', 1]);
  assert.equal(kumeler(d.satirlar, 'liste', SUZGEC).length, 1);
  assert.equal(birlestir(d, bekleyen(['A01', gonderDegisikligi(T('10:00'))])).dosya.satirlar[0].sent, true);
});

test('Gönder yazılırken Geri al: yazma bitince geri alma eksiksiz bekler', () => {
  const g = bekleyen(['A01', gonderDegisikligi(T('09:00'))]);
  const sonra = satirDegistir(g, 'A01', geriAlDegisikligi());
  const kalan = yazilaniCikar(sonra, g);
  assert.deepEqual(kalan.alanlar.A01, { sent: false, handled: false, takenBy: '' });
  const kems = dosya(satir('A01', { sent: true, sentAt: T('09:00').toISOString(), takenBy: 'Kol' }));
  assert.deepEqual([birlestir(kems, sonra).dosya.satirlar[0].sent, birlestir(kems, kalan).dosya.satirlar[0].takenBy], [false, '']);
});

test('yazılan bekleyenden düşer, yazma sürerken yapılan değişiklik kalır', () => {
  const y = yeniSatir('P', 'a', '', T('09:00'), 'b');
  const g: Bekleyen = { ...resimEkle(bekleyen(['A01', { status: 'yap', comment: 'bir' }]), 'A01', '1.jpg'), yeniler: [y], notlar: [{ id: 'n1', text: 'x' }] };
  let b = satirDegistir(g, 'A01', { comment: 'iki' });
  b = resimEkle({ ...b, notlar: [...b.notlar, { id: 'n2', text: 'y' }] }, 'A01', '2.jpg');
  assert.deepEqual(yazilaniCikar(b, g), { ...bosBekleyen(), alanlar: { A01: { comment: 'iki' } }, resimler: { A01: ['2.jpg'] }, notlar: [{ id: 'n2', text: 'y' }] });
  assert.deepEqual(yazilaniCikar(g, g), bosBekleyen());
});

test('genel not eklenir; Kol\'un "okudu"su durur', () => {
  const d: YapilacaklarDosyasi = { ...dosya(), notlar: [{ id: 'a', text: 'eski', done: true }] };
  const b: Bekleyen = { ...bosBekleyen(), notlar: [{ id: 'a', text: 'eski', done: false }, { id: 'b', text: 'yeni', done: false }] };
  assert.deepEqual(birlestir(d, b).dosya.notlar, [{ id: 'a', text: 'eski', done: true }, { id: 'b', text: 'yeni', done: false }]);
});

test('aynı düğmeye ikinci basış Açık\'a döner; Sil yalnız işaretler', () => {
  assert.equal(durumDegisikligi(satir('A01'), 'yap', T('09:00')).status, 'yap');
  assert.equal(durumDegisikligi(satir('A01', { status: 'yap' }), 'yap', T('09:00')).status, 'acik');
  const d = birlestir(dosya(satir('A01')), bekleyen(['A01', durumDegisikligi(satir('A01'), 'sil', T('09:00'))])).dosya;
  assert.equal(d.satirlar.length, 1);
});

test('eski yol haritası işleri bir kez alınır; aynı başlık atlanır', () => {
  const isler = [{ id: 'x1', ad: 'Örnek  A01', paket: 'H' }, { id: 'x2', ad: 'Yeni iş', paket: 'W', not: 'ayrıntı' }, { id: 'x3', ad: 'yeni iş', paket: 'K' }];
  const ilk = eskiIslerdenSatirlar(isler, [satir('A01')]);
  assert.deepEqual(ilk.map(s => [s.from, s.cat, s.desc]), [[`${ESKI_ONEK}x2`, 'K', 'ayrıntı']]);
  const d = birlestir(dosya(satir('A01')), { ...bosBekleyen(), yeniler: ilk }).dosya;
  assert.equal(d.satirlar[1].code, 'K01');
  assert.deepEqual(eskiIslerdenSatirlar(isler, d.satirlar), []);
});

test('sekmeler, gruplar, süzgeçler ve sayılar', () => {
  const l = [
    satir('B01', { status: 'yap', phase: '1' }), satir('A01', { comment: 'İSKELE' }), satir('C01', { sent: true, bucket: 'kol', takenBy: 'Kol' }), satir('C02', { sent: true }),
    satir('C03', { sent: true, handled: true, handledAt: '1' }), satir('C04', { sent: true, handled: true, handledAt: '2' }), satir('C05', { sent: true, bucket: 'bilinmeyen' })
  ];
  assert.deepEqual(kumeler(l, 'liste', SUZGEC).map(k => k.anahtar), ['A', 'B']);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, faz: '-' }).map(k => k.anahtar), ['A']);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, durum: 'yap' }).map(k => k.anahtar), ['B']);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, ara: 'iskele' }).map(k => k.anahtar), ['A']);
  assert.deepEqual(kumeler(l, 'gonder', SUZGEC).map(k => [k.anahtar, k.satirlar.length]), [['ustlenildi', 1], ['sirada', 2]]);
  assert.deepEqual(kumeler(l, 'kapandi', SUZGEC)[0].satirlar.map(s => s.code), ['C04', 'C03']);
  assert.deepEqual([sayaclar(l).satir, sayaclar(l).bekleyen, sayaclar(l).kova.kapandi], [7, 3, 2]);
});

test('son hareketler `at`\'e göre, Kemal\'in satırları olmadan', () => {
  const l = [satir('A01', { log: [{ who: 'Kol', text: '1', at: '2026-12-21' }, { who: 'Kemal', text: 'k', at: '2026-12-25' }] }), satir('A02', { log: [{ who: 'Kems', text: '2', at: '2026-12-22' }, { who: 'Kol', text: '0' }] })];
  assert.deepEqual(sonHareketler(l).map(h => h.text), ['2', '1', '0']);
  assert.equal(sonHareketler(l, 1).length, 1);
});

// Bütün durum × kova × üstlenen × gönderildi × kapandı bileşimleri; boş ve tanınmayan değerler de
const BILESIMLER = (() => {
  const l: YapilacakSatiri[] = [];
  for (const status of ['acik', 'yap', 'suruyor', 'kontrol', 'degis', 'bitti', 'sil', undefined, '', 'yeni-durum', 'constructor'])
    for (const bucket of ['kol', 'kems', 'kemal', 'park', undefined, '', 'yeni-kova'])
      for (const takenBy of ['Kol', 'Kems', 'Başka', undefined, ''])
        for (const sent of [true, false, undefined])
          for (const handled of [true, false, undefined])
            l.push(satir(`A${l.length + 1}`, { status, bucket, takenBy, sent, handled } as Partial<YapilacakSatiri>));
  return l;
})();
const topla = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

test('sayaç tutar: Satır = durumların, Gönderdim = kovaların toplamı; hiçbir satır dışarıda ya da iki yerde değil', () => {
  const s = sayaclar(BILESIMLER);
  assert.equal(s.satir, 11 * 7 * 5 * 3 * 3);
  assert.equal(topla(s.durum), s.satir);
  assert.equal(s.durum.kontrol, s.satir / 11);
  assert.equal(s.durum.acik, (s.satir / 11) * 5); // açık, boş, yok ve tanınmayan iki durum
  assert.equal(s.gonderdim, BILESIMLER.filter(x => x.sent).length);
  assert.equal(topla(s.kova), s.gonderdim);
  assert.ok([...Object.values(s.durum), ...Object.values(s.kova)].every(n => n > 0));
  assert.equal(topla(sayaclar([]).durum) + topla(sayaclar([]).kova), 0);
});

test('sekme ve grup sayıları sayaçla birebir; her satır tek sekmede, tek grupta', () => {
  const s = sayaclar(BILESIMLER);
  const gonder = kumeler(BILESIMLER, 'gonder', SUZGEC), kapandi = kumeler(BILESIMLER, 'kapandi', SUZGEC), liste = kumeler(BILESIMLER, 'liste', SUZGEC);
  for (const k of [...gonder, ...kapandi]) {
    const kova = k.anahtar as keyof typeof s.kova;
    assert.deepEqual([k.baslik, k.satirlar.length, k.toplam], [KOVA_ADLARI[kova], s.kova[kova], s.kova[kova]]);
  }
  assert.equal(gonder.reduce((n, k) => n + k.satirlar.length, 0), s.bekleyen);
  const alt = gonder.find(k => k.anahtar === 'ustlenildi')!.alt!;
  assert.deepEqual(alt.map(k => k.anahtar), ['kol', 'kems', 'baska']);
  assert.equal(alt.reduce((n, k) => n + k.satirlar.length, 0), s.kova.ustlenildi);
  const kodlar = [...liste, ...gonder, ...kapandi].flatMap(k => k.satirlar.map(x => x.code));
  assert.deepEqual([kodlar.length, new Set(kodlar).size], [s.satir, s.satir]);
  // Durum süzgeci de aynı kuralı kullanır
  assert.equal(topla(Object.fromEntries(Object.keys(s.durum).map(durum => [durum, kumeler(BILESIMLER, 'liste', { ...SUZGEC, durum }).reduce((n, k) => n + k.satirlar.length, 0)]))), s.satir - s.gonderdim);
  // Arama açıkken `toplam` sayaçtaki sayı kalır
  assert.deepEqual(kumeler([satir('A01', { sent: true }), satir('A02', { sent: true })], 'gonder', { ...SUZGEC, ara: 'a01' }).map(k => [k.satirlar.length, k.toplam]), [[1, 2]]);
});

test('W (Onaydan) bölümü listede en sonda, adıyla; satırları sayaca öbürleri gibi girer', () => {
  const l = [satir('W01', { kind: 'soru', desc: 'Örnek soru\n1) Bir\n2) İki' }), satir('V01', { kind: 'soru' }), satir('A01'), satir('W02', { kind: 'soru', sent: true })];
  assert.deepEqual(kumeler(l, 'liste', SUZGEC).map(k => k.baslik).slice(-2), ['V · Ajanlardan gelen sorular', 'W · Onaydan (geçici)']);
  const s = sayaclar(l);
  assert.deepEqual([s.satir, topla(s.durum), s.gonderdim, s.kova.sirada], [4, 4, 1, 1]);
  assert.equal(siradakiKod(l, 'W'), 'W03');
});

test('satırın kovası: Park ayrı, Üstlenildi yalnız üstlenen varsa, kapanan her zaman Kapandı', () => {
  const k = (d: Partial<YapilacakSatiri>) => gonderiKovasi(satir('A01', { sent: true, ...d }));
  assert.deepEqual([k({}), k({ bucket: 'kol', takenBy: 'Kol' }), k({ takenBy: 'Kems' }), k({ bucket: 'kemal', takenBy: 'Kol' }), k({ bucket: 'park' }), k({ bucket: 'park', handled: true }), k({ sent: false, handled: true })],
    ['sirada', 'ustlenildi', 'ustlenildi', 'bekliyor', 'park', 'kapandi', null]);
  // Kapanmış satır yeniden gönderilince eski grubu dosyada durur ama üstlenen boşalır: Sırada
  const yeniden = birlestir(dosya(satir('A01', { sent: true, handled: true, takenBy: 'Kems', bucket: 'kems' })), bekleyen(['A01', gonderDegisikligi(T('10:00'))])).dosya.satirlar[0];
  assert.deepEqual([yeniden.bucket, gonderiKovasi(yeniden)], ['kems', 'sirada']);
  assert.equal(satirDurumu(satir('A01', { status: undefined })), 'acik');
});

test('genel notlar: okunan ayrılır, ikisi de yeniden eskiye, verilen liste değişmez', () => {
  const l = [{ id: 'a', text: 'örnek', at: '2026-12-20' }, { id: 'b', text: 'örnek', at: '2026-12-21', done: true }, { id: 'c', text: 'örnek', at: '2026-12-22', done: false }, { id: 'd', text: 'örnek', at: '2026-12-22', done: true }];
  const { okunmayan, okunan } = notlariAyir(l);
  assert.deepEqual([okunmayan.map(n => n.id), okunan.map(n => n.id)], [['c', 'a'], ['d', 'b']]);
  assert.deepEqual(l.map(n => n.id), ['a', 'b', 'c', 'd']);
});

test('tanınmayan dosya hata verir, okunup yazılan dosya aynı kalır', () => {
  assert.throws(() => tabloyuCoz('{}'), /tanınmadı/);
  assert.throws(() => tabloyuCoz('bozuk'), /tanınmadı/);
  const d = { ...dosya(satir('A01')), baska: 1 };
  assert.deepEqual(tabloyuCoz(tabloMetni(d)), d);
});
