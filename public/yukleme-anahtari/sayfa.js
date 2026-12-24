/*
 * Oyunun yükleme anahtarı (23 Aralık, Kemal'in kendi tarayıcısında; 24 Aralık: oyun adresten, izinli listeden).
 * Anahtar ve parola yalnız bu sayfanın belleğinde durur: ağa gönderilmez,
 * tarayıcıya kaydedilmez, konsola yazılmaz. Sayfa kapanınca gider.
 * Özel anahtarı tarayıcının kendi şifreleme aracı (Web Crypto) üretir;
 * node-forge yalnız sertifikayı ve PKCS12 dosyasını yazar.
 */
import { ANAHTAR_OYUNLARI, adrestekiOyun, sayfaAdresi, sirSayfasi } from './oyunlar.js';

(function () {
  const GUN = 10000;
  const TUR_SAYISI = 10000; // parola türetme tekrarı; Java'nın kendi PKCS12 varsayılanı
  const $ = id => document.getElementById(id);

  // Oyun belli değilse sayfa burada durur: üretme düğmesi görünmez, bağlanmaz. Kendiliğinden bir oyun seçilmez.
  const OYUN = adrestekiOyun(location.search);
  if (!OYUN) {
    if (new URLSearchParams(location.search).get('oyun')) {
      $('secimBaslik').textContent = 'Bu oyun listede yok';
      $('secimNeden').textContent = 'Adresteki oyun kodu tanınmadı.';
    }
    for (const o of ANAHTAR_OYUNLARI) {
      const a = document.createElement('a');
      a.className = 'oyun'; a.href = sayfaAdresi(o);
      const ad = document.createElement('strong'); ad.textContent = o.ad;
      const depo = document.createElement('span'); depo.textContent = o.depo;
      a.append(ad, depo);
      $('secenekler').append(a);
    }
    return;
  }
  const { ad: OYUN_ADI, depo: DEPO, takmaAd: TAKMA_AD, dosya: DOSYA } = OYUN;
  document.title = `${OYUN_ADI} · Yükleme anahtarı`;
  for (const [sinif, yazi] of [['oyunAdi', OYUN_ADI], ['depoAdi', DEPO], ['dosyaAdi', DOSYA]]) {
    for (const e of document.querySelectorAll(`.${sinif}`)) e.textContent = yazi;
  }
  $('github').href = sirSayfasi(OYUN);
  $('secim').hidden = true;
  for (const id of ['hedef', 'uyari', 'adim1']) $(id).hidden = false;

  let p12 = null; // dosyanın ham baytları
  let parola = '';
  let indirildi = false;
  let bitti = false;

  function parolaHatasi(a, b) {
    if (a.length < 12) return 'Parola en az 12 karakter olmalı.';
    // Java PKCS12 parolada yalnız düz ASCII harf kabul eder
    if (!/^[\x21-\x7e]+$/.test(a)) return 'Parolada Türkçe harf, boşluk ya da özel işaret var. Yalnız a-z, A-Z, rakam ve !?-_ gibi işaretler kullan.';
    if (a !== b) return 'İki parola aynı değil.';
    return '';
  }

  async function uret(sifre) {
    const cift = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', cift.privateKey));
    const ozel = forge.pki.privateKeyFromAsn1(forge.asn1.fromDer(forge.util.createBuffer(der)));
    der.fill(0);

    const s = forge.pki.createCertificate();
    s.publicKey = forge.pki.setRsaPublicKey(ozel.n, ozel.e);
    const no = crypto.getRandomValues(new Uint8Array(16));
    no[0] = (no[0] & 0x7f) | 0x40; // seri numarası artı değerli
    s.serialNumber = Array.from(no, x => x.toString(16).padStart(2, '0')).join('');
    s.validity.notBefore = new Date();
    s.validity.notAfter = new Date(s.validity.notBefore.getTime() + GUN * 86400000);
    // Türkçe harfli ad UTF-8 yazılır; düz adda eskisi gibi
    const kim = [{ name: 'commonName', value: OYUN_ADI, ...(/^[\x20-\x7e]+$/.test(OYUN_ADI) ? {} : { valueTagClass: forge.asn1.Type.UTF8 }) }];
    s.setSubject(kim);
    s.setIssuer(kim);
    s.sign(ozel, forge.md.sha256.create());

    const asn = forge.pkcs12.toPkcs12Asn1(ozel, [s], sifre, { algorithm: 'aes256', count: TUR_SAYISI, saltSize: 16, friendlyName: TAKMA_AD });
    const ikili = forge.asn1.toDer(asn).getBytes();

    // Kemal'e vermeden önce dosya aynı parolayla yeniden açılır
    const geri = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(ikili), sifre);
    const canta = geri.getBags({ friendlyName: TAKMA_AD, bagType: forge.pki.oids.pkcs8ShroudedKeyBag }).friendlyName;
    if (!canta || canta.length !== 1 || canta[0].key.n.compareTo(ozel.n) !== 0) throw new Error('denetim');
    return Uint8Array.from(ikili, c => c.charCodeAt(0));
  }

  const base64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
  const duyur = m => { $('durum').textContent = m; };

  async function kopyala(dugme, metin) {
    const eski = dugme.dataset.yazi || (dugme.dataset.yazi = dugme.textContent);
    try {
      await navigator.clipboard.writeText(metin);
      dugme.textContent = 'Kopyalandı';
    } catch {
      dugme.textContent = 'Kopyalanamadı, yeniden bas';
    }
    duyur(dugme.textContent);
    setTimeout(() => { dugme.textContent = eski; }, 1800);
  }

  // Değerler sayfaya yazılmaz; yalnız kopyalanınca okunur
  const SATIRLAR = [
    ['UPLOAD_KEYSTORE_BASE64', () => base64(p12)],
    ['UPLOAD_KEYSTORE_PASSWORD', () => parola],
    ['UPLOAD_KEY_ALIAS', () => TAKMA_AD],
    ['UPLOAD_KEY_PASSWORD', () => parola]
  ];

  function isaretlendi() {
    const n = document.querySelectorAll('#satirlar input:checked').length;
    $('bitir').disabled = n < SATIRLAR.length;
    $('kalan').textContent = n < SATIRLAR.length ? `${SATIRLAR.length - n} satır kaldı.` : 'Dördü de girildi.';
  }

  for (const [ad, deger] of SATIRLAR) {
    const li = document.createElement('li');
    const ekle = (kap, etiket, sinif, yazi) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; kap.append(e); return e; };
    ekle(li, 'div', 'ad', ad);
    ekle(li, 'div', 'deger', '••••••••••••').setAttribute('aria-label', 'değer gizli');
    const d = ekle(li, 'div', 'dugmeler');
    const a = ekle(d, 'button', '', 'Adı kopyala');
    const b = ekle(d, 'button', '', 'Değeri kopyala');
    a.type = b.type = 'button';
    a.setAttribute('aria-describedby', ad); b.setAttribute('aria-describedby', ad);
    li.firstChild.id = ad;
    a.addEventListener('click', () => kopyala(a, ad));
    b.addEventListener('click', () => { if (p12) kopyala(b, deger()); });
    const k = ekle(d, 'label', 'kutu');
    const kutu = ekle(k, 'input');
    kutu.type = 'checkbox'; kutu.autocomplete = 'off';
    kutu.setAttribute('aria-label', `${ad} girdim`);
    k.append('girdim');
    kutu.addEventListener('change', isaretlendi);
    $('satirlar').append(li);
  }

  $('goster').addEventListener('change', e => { $('parola').type = $('parola2').type = e.target.checked ? 'text' : 'password'; });

  $('olustur').addEventListener('click', async () => {
    if (p12) return;
    const a = $('parola').value;
    const h = parolaHatasi(a, $('parola2').value);
    $('hata').textContent = h;
    if (h) return;
    if (!window.crypto || !crypto.subtle || !window.forge) { $('hata').textContent = 'Bu tarayıcı anahtar oluşturamıyor. Güncel Chrome ile dene.'; return; }
    const d = $('olustur');
    d.disabled = true; d.textContent = 'Oluşturuluyor…';
    await new Promise(r => setTimeout(r, 50));
    try {
      p12 = await uret(a);
      parola = a;
      $('parola').value = $('parola2').value = '';
      $('parolaAlani').hidden = true;
      $('olustu').hidden = false;
      $('adim2').hidden = false;
      duyur('Anahtar oluştu. Şimdi yedeğini indir.');
      $('indir').focus();
    } catch {
      p12 = null;
      d.disabled = false; d.textContent = 'Anahtarı oluştur';
      $('hata').textContent = 'Anahtar oluşturulamadı. Sayfayı yenileyip yeniden dene; olmazsa bu cümleyi ajansa yaz (parolayı değil).';
    }
  });

  $('indir').addEventListener('click', () => {
    if (!p12) return;
    const adres = URL.createObjectURL(new Blob([p12], { type: 'application/x-pkcs12' }));
    const a = document.createElement('a');
    a.href = adres; a.download = DOSYA;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(adres), 10000);
    indirildi = true;
    $('indi').hidden = $('adim3').hidden = $('adim4').hidden = false;
    isaretlendi();
  });

  function sil() {
    if (p12) p12.fill(0);
    p12 = null; parola = '';
    $('parola').value = $('parola2').value = '';
  }

  $('bitir').addEventListener('click', async () => {
    if (!indirildi) return;
    bitti = true;
    sil();
    for (const id of ['adim1', 'adim2', 'adim3', 'adim4']) $(id).hidden = true;
    $('son').hidden = false;
    try { await navigator.clipboard.writeText(' '); $('pano').textContent = 'Kopyalanan son değer de panodan silindi.'; }
    catch { $('pano').textContent = 'Kopyalanan son değer panoda kalmış olabilir; başka bir şey kopyala.'; }
  });

  window.addEventListener('beforeunload', e => { if (p12 && !bitti) e.preventDefault(); });
  window.addEventListener('pagehide', sil);
  // Geri tuşuyla dönülürse yarım kalmış sayfa değil, temiz sayfa açılır
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
