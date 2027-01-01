// Yapılacaklar tablosu: KKM ve Kems aynı dosyaya yazar, hiçbiri ötekinin değişikliğini silmez: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  birlestir, bosBekleyen, DURUM_ADLARI, durumDegisikligi, enYeniUstte, ESKI_ONEK, eskiIslerdenSatirlar, fazAdi, FAZLAR, geriAlDegisikligi, gonderDegisikligi, gonderiKovasi, KOVA_ADLARI, kumeler, listeyeAlDegisikligi, notlariAyir, resimEkle,
  bekletiliyorMu, haftayaHatirlat, satirDegistir, satirDurumu, satirKimligi, satirYeri, sayaclar, sendenBekliyorMu, sendenOku, siradakiKod, siradakiler, sonHareketler, tabloMetni, tabloyuCoz, tersi, yazilaniCikar, yeniSatir, yerleriAl, yerleriTut,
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
  assert.deepEqual(kalan.alanlar.A01, { sent: false, handled: false, takenBy: '', bucket: '' });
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

const kodlar = (k: { satirlar: YapilacakSatiri[] }) => k.satirlar.map(s => s.code);
test('sekmeler, gruplar, süzgeçler ve sayılar', () => {
  const l = [
    satir('B01', { status: 'yap', phase: '1', order: 2 }), satir('A01', { comment: 'İSKELE' }), satir('C01', { sent: true, bucket: 'kol', takenBy: 'Kol' }), satir('C02', { sent: true }),
    satir('C03', { sent: true, handled: true, handledAt: '1' }), satir('C04', { sent: true, handled: true, handledAt: '2' }), satir('C05', { sent: true, bucket: 'bilinmeyen' })
  ];
  assert.deepEqual(kumeler(l, 'liste', SUZGEC).map(k => [k.anahtar, kodlar(k)]), [['taslak', ['A01', 'B01']]]);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, faz: '-' }).map(kodlar), [['A01']]);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, durum: 'yap' }).map(kodlar), [['B01']]);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, ara: 'iskele' }).map(kodlar), [['A01']]);
  assert.deepEqual(kumeler(l, 'gonder', SUZGEC).map(k => [k.anahtar, k.satirlar.length]), [['ajansta', 1], ['sirada', 2]]);
  assert.deepEqual(kumeler(l, 'kapandi', SUZGEC)[0].satirlar.map(s => s.code), ['C04', 'C03']);
  assert.deepEqual([sayaclar(l).toplam, sayaclar(l).yer], [7, { liste: 2, gonder: 3, kapandi: 2 }]);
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

test('şerit tutar: Senin listen + Ajansta + Sırada + Park + Kapandı = Toplam', () => {
  const s = sayaclar(BILESIMLER);
  assert.equal(s.toplam, 11 * 7 * 5 * 3 * 3);
  assert.deepEqual([s.yer.liste + topla(s.kova) + s.yer.kapandi, topla(s.yer), topla(s.kova)], [s.toplam, s.toplam, s.yer.gonder]);
  assert.deepEqual(Object.values(KOVA_ADLARI), ['Ajansta', 'Sırada', 'Park']);
  assert.equal(BILESIMLER.filter(x => sendenBekliyorMu(x)).length + s.taslak, s.yer.liste);
  assert.ok([...Object.values(s.yer), ...Object.values(s.kova)].every(n => n > 0));
  // Şeritten bir gruba basınca yalnız o grubun satırları gelir
  for (const [kova, n] of Object.entries(s.kova) as Array<[keyof typeof s.kova, number]>)
    assert.deepEqual(kumeler(BILESIMLER, 'gonder', { ...SUZGEC, kova }).map(k => [k.anahtar, k.satirlar.length]), [[kova, n]]);
});

test('her satır tek sekmede, tek grupta; kural sırayla; sekme ve grup sayıları şeritle birebir', () => {
  const s = sayaclar(BILESIMLER);
  const kod = (g: 'liste' | 'gonder' | 'kapandi') => kumeler(BILESIMLER, g, SUZGEC).flatMap(k => k.satirlar.map(x => x.code));
  const yerler = { liste: kod('liste'), gonder: kod('gonder'), kapandi: kod('kapandi') };
  assert.deepEqual([yerler.liste.length, yerler.gonder.length, yerler.kapandi.length], [s.yer.liste, s.yer.gonder, s.yer.kapandi]);
  assert.equal(new Set(Object.values(yerler).flat()).size, s.toplam);
  for (const x of BILESIMLER) {
    const bitmis = x.status === 'bitti' || x.status === 'sil';
    assert.equal(satirYeri(x), x.handled || (!x.sent && bitmis) ? 'kapandi' : x.bucket === 'kemal' || (!x.sent && !x.bucket && !x.takenBy) ? 'liste' : 'gonder');
    assert.equal(gonderiKovasi(x) !== null, satirYeri(x) === 'gonder');
  }
  const gonder = kumeler(BILESIMLER, 'gonder', SUZGEC);
  for (const k of gonder) {
    const kova = k.anahtar as keyof typeof s.kova;
    assert.deepEqual([k.baslik, k.satirlar.length, k.toplam], [KOVA_ADLARI[kova], s.kova[kova], s.kova[kova]]);
  }
  const alt = gonder.find(k => k.anahtar === 'ajansta')!.alt!;
  assert.deepEqual(alt.map(k => k.anahtar), ['kol', 'kems', 'baska']);
  assert.equal(alt.reduce((n, k) => n + k.satirlar.length, 0), s.kova.ajansta);
  // Durum süzgeci: ikisi birlikte bütün satırları verir
  const suz = (g: 'liste' | 'kapandi', durum: string) => kumeler(BILESIMLER, g, { ...SUZGEC, durum }).reduce((n, k) => n + k.satirlar.length, 0);
  assert.equal(Object.keys(DURUM_ADLARI).reduce((n, d) => n + suz('liste', d) + suz('kapandi', d), 0), s.yer.liste + s.yer.kapandi);
  // Arama açıkken `toplam` şeritteki sayı kalır
  assert.deepEqual(kumeler([satir('A01', { sent: true }), satir('A02', { sent: true })], 'gonder', { ...SUZGEC, ara: 'a01' }).map(k => [k.satirlar.length, k.toplam]), [[1, 2]]);
});

const uygula = (s: YapilacakSatiri, ...d: Array<Parameters<typeof satirDegistir>[2]>) => birlestir(dosya(s), bekleyen(...d.map(x => [s.code, x] as [string, typeof x]))).dosya.satirlar[0];

test('Gönder her yerden Sırada\'ya; "Geri al" satırı tam eski yerine koyar', () => {
  for (const x of BILESIMLER) {
    const g = gonderDegisikligi(T('10:00')), y = uygula(x, g);
    assert.deepEqual([satirYeri(y), gonderiKovasi(y), y.takenBy, y.bucket, y.status], ['gonder', 'sirada', '', '', x.status]);
    const geri = uygula(y, JSON.parse(JSON.stringify(tersi(x, g)))); // taslakta saklanıp okunsa da
    assert.deepEqual([satirYeri(geri), gonderiKovasi(geri), geri.takenBy || ''], [satirYeri(x), gonderiKovasi(x), x.takenBy || '']);
    // Kapandı'dan "Listeye al" her zaman Liste'ye
    assert.equal(satirYeri(uygula(x, listeyeAlDegisikligi(x, T('10:00')))), 'liste');
  }
});

// 23 Aralık, Kemal: "Benden beklenmiyorsa listemde durmasın"
test('Senin listen: ajansın açtığı satır `sent` yazmasa da girmez; Kemal\'i bekleyen `sent` yazmasa da sayılır', () => {
  for (const bucket of ['kems', 'kol', 'park']) for (const sent of [undefined, false, true])
    assert.deepEqual([satirYeri(satir('A01', { bucket, sent })), sendenBekliyorMu(satir('A01', { bucket, sent }))], ['gonder', false], `${bucket} ${sent}`);
  assert.equal(satirYeri(satir('A01', { takenBy: 'illustrator' })), 'gonder');
  for (const sent of [undefined, false, true]) {
    const s = satir('A01', { bucket: 'kemal', sent });
    assert.deepEqual([satirYeri(s), sendenBekliyorMu(s)], ['liste', true], String(sent));
    // Not yazmak yerinden oynatmaz, Gönder listeden çıkarır; Bitti beklemeyi bitirir, ikinci basış geri getirir
    assert.equal(sendenBekliyorMu(uygula(s, { comment: 'not' })), true);
    assert.deepEqual([satirYeri(uygula(s, gonderDegisikligi(T('10:00')))), sendenBekliyorMu(uygula(s, gonderDegisikligi(T('10:00'))))], ['gonder', false]);
    const b = uygula(s, durumDegisikligi(s, 'bitti', T('10:00')));
    assert.deepEqual([satirYeri(b), sendenBekliyorMu(uygula(b, durumDegisikligi(b, 'bitti', T('10:01'))))], ['kapandi', true]);
  }
  // Kemal'in taslağı listede ayrı grupta durur, "senden bekleyen"e girmez
  const l = [satir('A01'), satir('A02', { bucket: 'kemal' }), satir('A03', { bucket: 'kems' })];
  assert.deepEqual(kumeler(l, 'liste', SUZGEC).map(k => [k.anahtar, kodlar(k)]), [['bekliyor', ['A02']], ['taslak', ['A01']]]);
  assert.deepEqual([sayaclar(l).yer.liste, sayaclar(l).taslak], [2, 1]);
});

// 24 Aralık: iş Kol'un üstündeyken Kemal'in yapacağı adım sessizce 0 görünmesin
test('Kemal\'in adımı: yazılıysa satır listede ve sayıda, yazılı değilse hiçbir satır fazladan görünmez', () => {
  for (const bos of [undefined, '', '  ', null, true]) for (const x of BILESIMLER) {
    const y = { ...x, kemalAdimi: bos } as YapilacakSatiri;
    assert.deepEqual([satirYeri(y), sendenBekliyorMu(y), gonderiKovasi(y)], [satirYeri(x), sendenBekliyorMu(x), gonderiKovasi(x)]);
  }
  const adimli = BILESIMLER.map(x => ({ ...x, kemalAdimi: 'örnek adım' }));
  for (const [i, y] of adimli.entries()) assert.equal(sendenBekliyorMu(y), satirYeri(BILESIMLER[i]) !== 'kapandi');
  const s = sayaclar(adimli);
  assert.deepEqual([s.yer.liste + topla(s.kova) + s.yer.kapandi, s.taslak], [s.toplam, 0]);
  const l = [satir('A01'), satir('A02', { bucket: 'kemal' }), satir('A03', { bucket: 'kol', takenBy: 'Kol', sent: true, kemalAdimi: 'örnek adım' }), satir('A04', { bucket: 'kol', takenBy: 'Kol', sent: true })];
  assert.deepEqual(kumeler(l, 'liste', SUZGEC).map(k => [k.anahtar, kodlar(k)]), [['bekliyor', ['A02']], ['adim', ['A03']], ['taslak', ['A01']]]);
  assert.deepEqual(kumeler(l, 'liste', { ...SUZGEC, ara: 'örnek adım' }).map(kodlar), [['A03']]);
});

test('Kemal\'in adımı: Gönder ve Bitti işi kapatmadan ajansa döndürür; "Geri al" adımı geri getirir; Kems\'in sonra yazdığı adım silinmez', () => {
  for (const sent of [true, false, undefined]) {
    const s = satir('A01', { bucket: 'kol', takenBy: 'Kol', sent, sentAt: 'g1', kemalAdimi: 'örnek adım' });
    for (const d of [gonderDegisikligi(T('10:00'), s), durumDegisikligi(s, 'bitti', T('10:00'))]) {
      const y = uygula(s, d);
      assert.deepEqual([satirYeri(y), gonderiKovasi(y), sendenBekliyorMu(y), y.kemalAdimi, y.sent, !!y.handled], ['gonder', 'sirada', false, '', true, false]);
      const geri = uygula(y, JSON.parse(JSON.stringify(tersi(s, d))));
      assert.deepEqual([satirYeri(geri), sendenBekliyorMu(geri), geri.takenBy, geri.kemalAdimi], ['liste', true, 'Kol', 'örnek adım']);
      const b = bekleyen(['A01', d]), kems = dosya({ ...y, bucket: 'kol', takenBy: 'Kol', kemalAdimi: 'yeni adım' });
      assert.deepEqual(birlestir(kems, b).dosya.satirlar[0].kemalAdimi, 'yeni adım');
    }
    assert.equal(satirYeri(uygula(s, durumDegisikligi(s, 'suruyor', T('10:00')))), 'liste');
  }
  // Adımı olmayan satıra alan eklenmez; kapanmış satır listeye alınınca eski adım dönmez
  assert.equal('kemalAdimi' in gonderDegisikligi(T('10:00'), satir('A01')), false);
  const biten = satir('A01', { sent: true, handled: true, status: 'bitti', kemalAdimi: 'örnek adım' });
  for (const d of [listeyeAlDegisikligi(biten, T('10:00')), durumDegisikligi(biten, 'yap', T('10:00'))])
    assert.deepEqual([satirYeri(uygula(biten, d)), sendenBekliyorMu(uygula(biten, d))], ['liste', false]);
});

test('okunamayan tablo 0 değildir; eski hâldeki 0 "yok" sayılmaz, satır varsa son bilinen', () => {
  const bir = [satir('A01', { bucket: 'kemal' })];
  const n = (o: Parameters<typeof sendenOku>[0]) => { const s = sendenOku(o); return [s.satirlar ? s.satirlar.length : null, s.eski, s.okunuyor]; };
  assert.deepEqual([n({ satirlar: null, neden: 'Yapılacaklar okunuyor…' }), n({ satirlar: null, neden: 'x' }), n({ satirlar: [] }), n({ satirlar: [], eski: 'x' }), n({ satirlar: bir, eski: 'x' }), n({ satirlar: bir })],
    [[null, false, true], [null, false, false], [0, false, false], [null, false, false], [1, true, false], [1, false, false]]);
});

test('Bitti ve Sil Liste\'den Kapandı\'ya; aynı düğme, başka durum ya da "Geri al" Liste\'ye döndürür', () => {
  const s = satir('A01', { status: 'suruyor' });
  for (const d of ['bitti', 'sil'] as const) {
    const g = durumDegisikligi(s, d, T('10:00')), y = uygula(s, g);
    assert.equal(satirYeri(y), 'kapandi');
    assert.deepEqual([uygula(y, tersi(s, g)).status, satirYeri(uygula(y, durumDegisikligi(y, d, T('10:01')))), satirYeri(uygula(y, durumDegisikligi(y, 'yap', T('10:01'))))], ['suruyor', 'liste', 'liste']);
  }
  const islenen = satir('A01', { status: 'bitti', sent: true, handled: true, takenBy: 'Kems' });
  assert.equal(satirYeri(uygula(islenen, durumDegisikligi(islenen, 'degis', T('10:00')))), 'liste');
  assert.equal(satirYeri(uygula(islenen, durumDegisikligi(islenen, 'sil', T('10:00')))), 'kapandi');
  // Bitti deyip not yazarak gönderdi: işlenene kadar Ajansın işleri'nde
  assert.equal(satirYeri(uygula(satir('A01'), { status: 'bitti', comment: 'not' }, gonderDegisikligi(T('10:00')))), 'gonder');
});

test('yeniden gönderme yazılırken "Geri al": yazılanın üstüne eski yer eksiksiz gelir; Kems\'in üstlenmesi yeniden denemede silinmez', () => {
  const s = satir('A01', { status: 'bitti', sent: true, sentAt: 'g1', handled: true, handledBy: 'Kems', takenBy: 'Kems', bucket: 'kems' });
  const g = gonderDegisikligi(T('10:00')), b = bekleyen(['A01', g]);
  const yazilan = birlestir(dosya(s), b).dosya;
  const kalan = yazilaniCikar(satirDegistir(b, 'A01', tersi(s, g)), b);
  const son = birlestir(yazilan, kalan).dosya.satirlar[0];
  assert.deepEqual([satirYeri(son), son.sentAt, son.takenBy, son.bucket], ['kapandi', 'g1', 'Kems', 'kems']);
  const kems = dosya({ ...yazilan.satirlar[0], takenBy: 'Kems', bucket: 'kems' });
  assert.deepEqual(birlestir(kems, b).dosya.satirlar[0], kems.satirlar[0]);
});

test('not yazılırken satır yerinde durur; yazısı ve konuşması güncel kalır, sayılar tutar', () => {
  const once = [satir('A01'), satir('A02', { sent: true, bucket: 'kemal' })];
  const yeni = [once[0], { ...once[1], handled: true, handledBy: 'Kems', log: [{ who: 'Kems', text: 'oldu' }] }, satir('A03')];
  const t = yerleriTut(yeni, yerleriAl(once));
  assert.deepEqual([t[0] === yeni[0], satirYeri(t[1]), t[1].log!.length, t.length], [true, 'liste', 1, 3]);
  assert.equal(topla(sayaclar(t).yer), 3);
  assert.equal(yerleriTut(yeni, new Map()), yeni);
});

test('W (Onaydan) satırları sayaca öbürleri gibi girer', () => {
  const l = [satir('W01', { kind: 'soru', desc: 'Örnek soru\n1) Bir\n2) İki' }), satir('V01', { kind: 'soru' }), satir('A01'), satir('W02', { kind: 'soru', sent: true })];
  const s = sayaclar(l);
  assert.deepEqual([s.toplam, s.yer.gonder, s.kova.sirada], [4, 1, 1]);
  assert.equal(siradakiKod(l, 'W'), 'W03');
});

test('satırın kovası: Park ayrı, Ajansta yalnız üstlenen varsa', () => {
  const k = (d: Partial<YapilacakSatiri>) => gonderiKovasi(satir('A01', { sent: true, ...d }));
  assert.deepEqual([k({}), k({ bucket: 'kol', takenBy: 'Kol' }), k({ takenBy: 'Kems' }), k({ bucket: 'kemal', takenBy: 'Kol' }), k({ bucket: 'park' }), k({ bucket: 'park', handled: true }), k({ sent: false })],
    ['sirada', 'ajansta', 'ajansta', null, 'park', null, null]);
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

test('konuşmada en yeni üstte: saatine göre, saatsiz satır yerini korur, kayıt değişmez', () => {
  const log = [
    { who: 'Kems', text: 'ilk', at: '2026-12-22T12:53:36Z' }, { who: 'Kol', text: 'saatsiz' },
    { who: 'Kems', text: 'son', at: '2026-12-22T14:34:00Z' }, { who: 'Kemal', text: 'orta', at: '2026-12-22T13:19:43Z' },
  ];
  assert.deepEqual(enYeniUstte(log).map(l => l.text), ['son', 'orta', 'saatsiz', 'ilk']);
  assert.equal(log[0].text, 'ilk');
  assert.deepEqual(enYeniUstte(undefined), []);
});

test('Sırada tek anlam: henüz üstlenen yok; şeritteki sayıyla aynı, fazı küçük olan önde', () => {
  const s = (code: string, d: Partial<YapilacakSatiri>): YapilacakSatiri => ({ code, cat: 'D', title: `Uydurma ${code}`, status: 'acik', sent: true, ...d });
  const l = [s('D01', { phase: '3' }), s('D02', { phase: '1' }), s('D03', { status: 'suruyor', takenBy: 'Kol', bucket: 'kol' }), s('D04', { bucket: 'park' }),
    s('D05', { bucket: 'kemal' }), s('D06', { sent: false }), s('D07', {}), s('D08', { handled: true })];
  assert.deepEqual(siradakiler(l).map(x => x.code), ['D02', 'D01', 'D07']);
  assert.equal(siradakiler(l).length, sayaclar(l).kova.sirada);
});

test('faz adında ay ya da hafta yazmaz; satırdaki değerler değişmedi', () => {
  assert.deepEqual(FAZLAR.map(f => f[0]), ['1', '2', '3', 'park']);
  assert.deepEqual(FAZLAR.map(f => fazAdi(f[0])), ['1 · Şimdi', '2 · Temel', '3 · Büyüme', 'Park']);
});

test('Haftaya hatırlat: satır yedi gün senden beklenenlerde sayılmaz, günü gelince döner, cevaplanınca bekletme boşalır', () => {
  const s = satir('A01', { bucket: 'kemal' }), d = haftayaHatirlat(new Date(2027, 0, 28)), b = uygula(s, d);
  assert.deepEqual(d, { hatirlat: '2027-02-04' });
  assert.deepEqual([sendenBekliyorMu(b, new Date(2027, 1, 3, 23)), bekletiliyorMu(b, new Date(2027, 1, 3, 23))], [false, true]);
  assert.deepEqual([sendenBekliyorMu(b, new Date(2027, 1, 4)), bekletiliyorMu(b, new Date(2027, 1, 4))], [true, false]);
  assert.equal(sendenBekliyorMu(uygula(b, tersi(s, d)), new Date(2027, 0, 28)), true);
  assert.equal(uygula(b, gonderDegisikligi(T('10:00'), b)).hatirlat, '');
  // Bekletilen satır "göndermedin" sayılmaz; şerit yine tutar
  const ileri = uygula(s, { hatirlat: '2999-01-01' }), n = sayaclar([ileri, satir('A02')]);
  assert.deepEqual([n.yer.liste, n.taslak, n.bekletilen], [2, 1, 1]);
});
