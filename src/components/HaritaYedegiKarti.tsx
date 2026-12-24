import React, { useCallback, useEffect, useState } from 'react';
import { DatabaseBackup } from 'lucide-react';
import type { Item, UserSettings } from '../types';
import { auth, driveIzniVarMi, sunucuyaUlas } from '../lib/firebase';
import { buluttakiHaritaKaydi } from '../lib/haritaDuzeni';
import {
  EN_COK_YEDEK, kuralHatasiMi, yedegiBulutaYaz, yedegiIndir,
  yedegiOku, yedekIcerigi, yedekleriListele, yedekMi, type YedekBasi
} from '../lib/haritaYedegi';
import {
  DRIVE_KLASORU, DriveHatasi, YEDEK_TURU_ADI, bilgisayaraIndir, boyutYaz, drivedanMetin, driveaYukle, driveYedekleri,
  klasorAdresi, klasoruBul, type DriveBaglami, type DriveYedegi, type YedekTuru
} from '../lib/driveYedek';
import { tamYedekVerisi } from '../lib/tamYedek';
import { driveSonYedegi } from '../lib/sonYedek';
import { driveBaglami, driveHataMetni } from '../lib/driveOturumu';
import { AcilirBolum } from './kabuk/AcilirBolum';

/**
 * Yedek kartı (18 Kasım harita yedeği, kompakt ada A adımı). Durum → Eksikler.
 *
 * 2 Aralık (Kemal, KKM gezisi: "Yedeği al" kapalı görünüyor): düğme eski harita
 * kaydı silindiği için kapalıydı (`kayitVar === false`). Artık her zaman açık ve
 * önce bütün kayıtların tam yedeğini (maddeler, ayarlar, galeri görselleri;
 * `lib/tamYedek.ts`, Yedekleme penceresiyle aynı) Drive'a yükler. Eski harita
 * kaydı bulutta hâlâ duruyorsa onun yedeği de eskisi gibi Drive'a ve buluta gider.
 * Drive listesi tam yedekleri ve harita yedeklerini birlikte gösterir.
 *
 * "Yedeği al": buluttaki harita kaydını ve haritaya bağlı viki alanlarını
 * Kemal'in Drive'ında "KKM Yedekleri" klasörüne yükler (19 Kasım; yalnız
 * drive.file izni, Google penceresi düğmeyle açılır) ve buluttaki yedeklere
 * yazar. Bilgisayara inmez (26 Kasım, Kemal: "direkt Drive'a kaydolmalı");
 * indirmek isteyen listeden "İndir"e basar. Bulutta en çok 3 yedek; dördüncüde en eskisini
 * silmek için Kemal'in onayı istenir. Drive'da hiçbir yedek silinmez: 3'ten
 * fazlası olursa kart yalnız söyler.
 *
 * "Geri yükle" 24 Kasım'da kalktı (tek harita 11. adım, KKM-C): eski harita
 * silindi, kaydı da "Eski harita kaydını sil" kartıyla silinir; geri yükleme
 * kodu git geçmişinde. Kart artık yedekleri gösterir: her yedek bilgisayara
 * indirilir, buluttaki yedek Drive'a da yüklenir. Eski harita kaydı yoksa
 * yalnız tam yedek alınır (2 Aralık'a kadar düğme kapalıydı).
 *
 * Sayfa açılınca yedek listesi ve kaydın var olup olmadığı okunur (Drive'ınki
 * yalnız izin bu oturumda verilmişse; pencere kendiliğinden açılmaz); kayda
 * hiçbir şey yazılmaz.
 *
 * 24 Aralık: eski harita kaydı silinmişse buluttaki harita yedekleri kapalı "Eski haritanın yedekleri"nde durur; yenisi
 * hiç alınmayacağı için "en son 24 Kasım" gecikmiş yedek gibi okunuyordu. Bugünkü harita yayının dosyalarındadır.
 *
 * Uzamasın diye (1 Aralık, Kemal: "genel olarak bunu açılır kapanır yap"): iki
 * listede de yalnız en son yedek görünür, öbürleri "Tüm yedekler (n)" ile açılır;
 * uzun açıklama "Ayrıntılar"da. Açık / kapalı kayda yazılmaz.
 */

interface Props {
  items: Item[];
  /** Tam yedeğe giren ayarlar */
  settings: UserSettings;
}

/** Kartın Drive listesinde görünen yedek türleri */
const KART_TURLERI: YedekTuru[] = ['tam-yedek', 'harita-yedegi'];

const tarihYaz = (ms: number) => new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const hataYaz = (e: unknown) => kuralHatasiMi(e)
  ? 'veritabanı kuralı henüz yayımlanmamış (firestore.rules)'
  : e instanceof Error && e.message === 'zaman-asimi' ? 'bağlantı yok ya da çok yavaş' : e instanceof Error ? e.message : String(e);


const dugme = 'shrink-0 min-h-9 px-3 rounded-lg text-[12px] font-semibold disabled:opacity-40 cursor-pointer';
const koyu = `${dugme} bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8]`;
const bos = `${dugme} border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA]`;
const altBaslik = 'flex-1 min-w-0 text-[12px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA]';
const ayrac = 'border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A]';
const not = 'text-[12px] leading-snug text-[#6A5E4C] dark:text-[#B8B6B2]';

export const HaritaYedegiKarti: React.FC<Props> = ({ items, settings }) => {
  const [liste, setListe] = useState<YedekBasi[] | null>(null);
  const [listeHatasi, setListeHatasi] = useState<string | null>(null);
  /** Veritabanı kuralı yayımlanmamış: bulut yedeği denenmez, yalnız indirme */
  const [kuralYok, setKuralYok] = useState(false);
  const [calisiyor, setCalisiyor] = useState<string | null>(null);
  const [rapor, setRapor] = useState<{ metin: string; hata?: boolean } | null>(null);
  /** 3 yedek varken: silinecek en eski yedek (Kemal onaylarsa) */
  const [silOnayi, setSilOnayi] = useState<YedekBasi | null>(null);
  /** Eski harita kaydı bulutta duruyor mu (null: okunuyor ya da okunamadı) */
  const [kayitVar, setKayitVar] = useState<boolean | null>(null);
  /** Drive'daki yedekler (izin bu oturumda verildiyse) */
  const [driveListe, setDriveListe] = useState<DriveYedegi[] | null>(null);
  const [driveKlasor, setDriveKlasor] = useState<string | null>(null);
  const [driveListeHatasi, setDriveListeHatasi] = useState<string | null>(null);

  const uid = auth.currentUser?.uid ?? null;

  const listele = useCallback(async () => {
    if (!uid) return;
    try {
      setListe(await yedekleriListele(uid));
      setListeHatasi(null);
      setKuralYok(false);
    } catch (e) {
      setListe(null);
      if (kuralHatasiMi(e)) { setKuralYok(true); setListeHatasi(null); } else setListeHatasi(hataYaz(e));
    }
  }, [uid]);
  useEffect(() => { void listele(); }, [listele]);
  useEffect(() => {
    if (!uid) return;
    let iptal = false;
    sunucuyaUlas(buluttakiHaritaKaydi()).then(h => { if (!iptal) setKayitVar(!!h); }).catch(() => { /* bilinmiyor: düğme açık kalır */ });
    return () => { iptal = true; };
  }, [uid]);

  /** Süresi dolan izin bellekten atılır; sonraki basışta yeniden sorulur */
  const driveHatasiniIsle = driveHataMetni;

  const driveListele = async (b: DriveBaglami) => {
    const klasor = await klasoruBul(b);
    setDriveKlasor(klasor);
    setDriveListe(klasor ? await driveYedekleri(b, klasor, KART_TURLERI) : []);
    setDriveListeHatasi(null);
  };
  /** Sayfa açılınca: yalnız izin bu oturumda verilmişse okunur */
  useEffect(() => {
    if (!driveIzniVarMi()) return;
    void (async () => {
      try { const b = await driveBaglami(false); if (b) await driveListele(b); } catch (e) { setDriveListeHatasi(driveHatasiniIsle(e)); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** "Drive'daki yedekleri göster": izin penceresi düğmeyle açılır */
  const driveGoster = async () => {
    if (calisiyor) return;
    setCalisiyor('drive');
    try { const b = await driveBaglami(true); if (b) await driveListele(b); } catch (e) { setDriveListeHatasi(driveHatasiniIsle(e)); } finally { setCalisiyor(null); }
  };

  /**
   * Yedeği al (bilgisayara inmez): önce bütün kayıtların tam yedeği Drive'a; eski
   * harita kaydı bulutta duruyorsa onun yedeği de Drive'a ve buluta. `sil` yalnız
   * Kemal onaylayınca verilir. Kayda (maddelere) hiçbir şey yazılmaz.
   */
  const yedekAl = async (sil?: YedekBasi) => {
    if (calisiyor || !uid) return;
    const haritaDa = kayitVar !== false;
    if (haritaDa && !sil && liste && liste.length >= EN_COK_YEDEK) { setSilOnayi(liste[liste.length - 1]); return; }
    setSilOnayi(null);
    setRapor(null);
    setCalisiyor('al');
    try {
      // İzin penceresi önce: tarayıcı pencereyi yalnız basışın hemen ardından açar
      let b: DriveBaglami | null = null;
      let driveHata: string | null = null;
      try { b = await driveBaglami(true); if (!b) driveHata = 'Drive izni verilmedi.'; } catch (e) { driveHata = driveHatasiniIsle(e); }

      // 1) Bütün kayıtların tam yedeği (yalnız Drive'a)
      const parcalar: string[] = [];
      let hataVar = false;
      let klasor: string | null = null;
      if (b) {
        try {
          const veri = await tamYedekVerisi(items, settings);
          const olusturma = Date.parse(veri.tarih);
          klasor = await klasoruBul(b, true);
          const y = await driveaYukle(b, klasor, { tur: 'tam-yedek', olusturma, icerik: JSON.stringify(veri) });
          driveSonYedegi(olusturma);
          parcalar.push(`Bütün kayıtlar (${items.length} madde, ayarlar, galeri görselleri) Drive'a yedeklendi: "${DRIVE_KLASORU}" klasöründe${y.boyut !== undefined ? ` (${boyutYaz(y.boyut)})` : ''}.`);
        } catch (e) {
          hataVar = true;
          parcalar.push(`Bütün kayıtların yedeği Drive'a yazılamadı: ${driveHatasiniIsle(e)}`);
        }
      } else {
        hataVar = true;
        parcalar.push(`Yedek Drive'a yazılamadı: ${driveHata ?? 'bilinmeyen hata'}`);
      }

      // 2) Eski harita kaydı duruyorsa onun yedeği (Drive + bulut), eskisi gibi
      if (haritaDa) {
        const ham = await sunucuyaUlas(buluttakiHaritaKaydi());
        if (ham) {
          const yedek = yedekIcerigi(ham, items);
          const ne = `(${tarihYaz(yedek.olusturma)})`;
          let driveTamam = false;
          let haritaDriveHata = driveHata;
          if (b) {
            try {
              klasor ??= await klasoruBul(b, true);
              await driveaYukle(b, klasor, { tur: 'harita-yedegi', olusturma: yedek.olusturma, icerik: JSON.stringify(yedek) });
              driveTamam = true;
            } catch (e) { haritaDriveHata = driveHatasiniIsle(e); }
          }
          // Kural yayımlanmamışsa buluta hiç denenmez: yarım yazma olmaz
          let bulut: 'tamam' | 'kural' | string = 'kural';
          if (!kuralYok) {
            try {
              await yedegiBulutaYaz(uid, yedek, sil);
              bulut = 'tamam';
            } catch (e) {
              if (kuralHatasiMi(e)) setKuralYok(true);
              bulut = kuralHatasiMi(e) ? 'kural' : hataYaz(e);
            }
          }
          const silindi = bulut === 'tamam' && sil ? ` Buluttaki en eski harita yedeği (${tarihYaz(sil.olusturma)}) silindi.` : '';
          const bulutNotu = bulut === 'tamam' ? '' : bulut === 'kural' ? ' Bulut yedeği kural yayımlanınca.' : ` Buluta yazılamadı: ${bulut} (bulutta yarım yedek kalmaz).`;
          if (driveTamam) {
            parcalar.push(`Harita yedeği ${ne} de Drive'a yazıldı.${bulut === 'tamam' ? ' Buluta da yazıldı.' : bulutNotu}${silindi}`);
          } else {
            hataVar = true;
            parcalar.push(`Harita yedeği ${ne} Drive'a yazılamadı: ${haritaDriveHata ?? 'bilinmeyen hata'}${bulut === 'tamam' ? ' Buluta yazıldı.' : bulutNotu}${silindi}`);
          }
        }
      }

      if (b && klasor) {
        setDriveKlasor(klasor);
        try { setDriveListe(await driveYedekleri(b, klasor, KART_TURLERI)); setDriveListeHatasi(null); } catch { /* liste sonra */ }
      }
      setRapor({ metin: parcalar.join(' '), hata: hataVar });
      await listele();
    } catch (e) {
      setRapor({ metin: `Yedek alınamadı: ${hataYaz(e)}. Kayda hiçbir şey yazılmadı.`, hata: true });
    } finally {
      setCalisiyor(null);
    }
  };

  /** Yedeği bilgisayara indirir (bulut ya da Drive) */
  const indir = async (anahtar: string, kaynak: 'bulut' | 'drive', oku: () => Promise<unknown>) => {
    if (calisiyor || !uid) return;
    setRapor(null);
    setCalisiyor(anahtar);
    try {
      const y = await oku();
      if (!yedekMi(y)) throw new DriveHatasi('diger', 'Dosya bir harita yedeği değil.');
      yedegiIndir(y);
      setRapor({ metin: `${tarihYaz(y.olusturma)} yedeği bilgisayarına indi.` });
    } catch (e) {
      setRapor({ metin: `Yedek okunamadı: ${kaynak === 'drive' ? driveHatasiniIsle(e) : `${hataYaz(e)}.`}`, hata: true });
    } finally {
      setCalisiyor(null);
    }
  };
  const buluttanIndir = (bas: YedekBasi) => indir(bas.id, 'bulut', () => yedegiOku(uid!, bas));
  /** Drive'daki yedek (tam ya da harita) olduğu gibi bilgisayara iner */
  const drivedanIndir = async (d: DriveYedegi) => {
    if (calisiyor || !uid) return;
    setRapor(null);
    setCalisiyor(`drive-${d.id}`);
    try {
      const b = await driveBaglami(true);
      if (!b) throw new DriveHatasi('izin', 'Drive izni verilmedi.');
      bilgisayaraIndir(d.ad, await drivedanMetin(b, d.id));
      setRapor({ metin: `${tarihYaz(d.olusturma)} yedeği bilgisayarına indi.` });
    } catch (e) {
      setRapor({ metin: `Yedek okunamadı: ${driveHatasiniIsle(e)}`, hata: true });
    } finally {
      setCalisiyor(null);
    }
  };

  /** Buluttaki yedeği Drive'a yükler (Drive'daki hiçbir dosya silinmez) */
  const drivea = async (bas: YedekBasi) => {
    if (calisiyor || !uid) return;
    setRapor(null);
    setCalisiyor(`yukle-${bas.id}`);
    try {
      const b = await driveBaglami(true);
      if (!b) throw new DriveHatasi('izin', 'Drive izni verilmedi.');
      const y = await yedegiOku(uid, bas);
      const klasor = await klasoruBul(b, true);
      await driveaYukle(b, klasor, { tur: 'harita-yedegi', olusturma: y.olusturma, icerik: JSON.stringify(y) });
      setDriveKlasor(klasor);
      try { setDriveListe(await driveYedekleri(b, klasor, KART_TURLERI)); setDriveListeHatasi(null); } catch { /* liste sonra */ }
      setRapor({ metin: `${tarihYaz(bas.olusturma)} yedeği Drive'a yazıldı: "${DRIVE_KLASORU}" klasöründe.` });
    } catch (e) {
      setRapor({ metin: `Drive'a yazılamadı: ${driveHatasiniIsle(e)}`, hata: true });
    } finally {
      setCalisiyor(null);
    }
  };

  if (!uid) return null;

  /** Buluttaki bir yedeğin satırı: tarih, özet; İndir · Drive'a yükle */
  const bulutSatiri = (b: YedekBasi) => (
    <li key={b.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-[12px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA]">{tarihYaz(b.olusturma)}</span>
      <span className="text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2] flex-1 min-w-0">
        {b.ozet.yapi} yapı · {b.ozet.yol} yol · {b.ozet.bag} bağ · {b.ozet.oturanEv} evde oturan · {b.ozet.vikiMadde} viki maddesi
      </span>
      <button type="button" disabled={!!calisiyor} onClick={() => void buluttanIndir(b)} className={bos}>
        {calisiyor === b.id ? 'İniyor…' : 'İndir'}
      </button>
      <button type="button" disabled={!!calisiyor} onClick={() => void drivea(b)} className={bos}>
        {calisiyor === `yukle-${b.id}` ? 'Yükleniyor…' : "Drive'a yükle"}
      </button>
    </li>
  );
  /** Drive'daki bir yedeğin satırı: tarih, dosya adı; Drive'da aç · İndir */
  const driveSatiri = (d: DriveYedegi) => (
    <li key={d.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex-1 min-w-0">
        <span className="block text-[12px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA]">{tarihYaz(d.olusturma)}</span>
        <span className="block truncate text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">{YEDEK_TURU_ADI[d.tur]}{d.boyut !== undefined ? ` · ${boyutYaz(d.boyut)}` : ''} · {d.ad}</span>
      </span>
      <a href={d.adres} target="_blank" rel="noreferrer" className="text-[12px] underline text-[#0E1C4F] dark:text-[#ECECEA]">Drive'da aç</a>
      <button type="button" disabled={!!calisiyor} onClick={() => void drivedanIndir(d)} className={bos}>
        {calisiyor === `drive-${d.id}` ? 'İniyor…' : 'İndir'}
      </button>
    </li>
  );
  const [bulutEnSon, ...bulutOnceki] = liste ?? [];
  const [driveEnSon, ...driveOnceki] = driveListe ?? [];

  return (
    <div className="mb-2.5 px-4 py-3 rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626]">
      <div className="flex items-start gap-3">
        <DatabaseBackup className="w-4 h-4 mt-0.5 shrink-0 text-[#0E1C4F] dark:text-[#ECECEA]" />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA]">Yedek</p>
          <p className="mt-0.5 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">
            KKM'deki bütün kayıtlar (maddeler, ayarlar, galeri görselleri); "Yedeği al" Drive'a yazar.
          </p>
        </div>
        <button type="button" disabled={!!calisiyor} onClick={() => void yedekAl()} className={koyu}>
          {calisiyor === 'al' ? 'Alınıyor…' : 'Yedeği al'}
        </button>
      </div>

      {silOnayi && (
        <div className="mt-2.5 ml-7 flex flex-wrap items-center gap-2 text-[12px] text-[#0E1C4F] dark:text-[#ECECEA]">
          <span className="min-w-0 flex-1">
            {EN_COK_YEDEK} yedek var. Yenisi için buluttaki en eskisi ({tarihYaz(silOnayi.olusturma)}) silinsin mi? Drive'daki yedeklere dokunulmaz.
          </span>
          <button type="button" onClick={() => setSilOnayi(null)} className={bos}>Vazgeç</button>
          <button type="button" disabled={!!calisiyor} onClick={() => void yedekAl(silOnayi)} className={`${dugme} bg-[#F26B6F] text-white`}>Eskisini sil, yedeği al</button>
        </div>
      )}

      {kuralYok && kayitVar === true && (
        <p className="mt-2 ml-7 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">
          Harita yedeğinin bulut kopyası veritabanı kuralı yayımlanınca açılır. O zamana kadar "Yedeği al" yalnız Drive'a yazar;
          buluta hiçbir şey (yarım bile) yazılmaz.
        </p>
      )}
      {listeHatasi && kayitVar === true && (
        <p className="mt-2 ml-7 text-[12px] text-[#D6484C] dark:text-[#F26B6F]">
          Buluttaki harita yedekleri okunamadı: {listeHatasi}. "Yedeği al" yine Drive'a yazar.
        </p>
      )}

      {liste && kayitVar === false && liste.length > 0 && (
        <AcilirBolum baslik={`Eski haritanın yedekleri (${liste.length})`} className={`mt-2.5 ml-7 ${ayrac} pt-1`}>
          <p className={not}>Eski harita kullanılmıyor; yeni yedeği alınmaz, gerekmez. Bunlar yalnız saklanıyor.</p>
          <ul className="divide-y divide-[#CFC5B4]/50 dark:divide-[#3A3A3A]">{liste.map(bulutSatiri)}</ul>
        </AcilirBolum>
      )}
      {/* Kaydın durup durmadığı okunurken ya da okunamadıysa: tarih gecikmiş yedek gibi öne çıkmaz */}
      {liste && kayitVar === null && liste.length > 0 && (
        <AcilirBolum baslik={`Buluttaki harita yedekleri (${liste.length})`} className={`mt-2.5 ml-7 ${ayrac} pt-1`}>
          <ul className="divide-y divide-[#CFC5B4]/50 dark:divide-[#3A3A3A]">{liste.map(bulutSatiri)}</ul>
        </AcilirBolum>
      )}
      {liste && kayitVar === true && (
        <div className={`mt-2.5 ml-7 ${ayrac} pt-2`}>
          <p className={altBaslik}>Buluttaki harita yedekleri</p>
          {liste.length === 0 && <p className="mt-1 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">Bulutta henüz harita yedeği yok.</p>}
          {bulutEnSon && <ul>{bulutSatiri(bulutEnSon)}</ul>}
          {bulutOnceki.length > 0 && (
            <AcilirBolum baslik={`Tüm yedekler (${liste.length})`} className={`${ayrac} pt-1`}>
              <ul className="divide-y divide-[#CFC5B4]/50 dark:divide-[#3A3A3A]">{bulutOnceki.map(bulutSatiri)}</ul>
            </AcilirBolum>
          )}
        </div>
      )}

      <div className={`mt-2.5 ml-7 ${ayrac} pt-2`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={altBaslik}>Drive'daki yedekler</span>
          {driveKlasor && (
            <a href={klasorAdresi(driveKlasor)} target="_blank" rel="noreferrer" className="text-[12px] underline text-[#0E1C4F] dark:text-[#ECECEA]">Klasörü aç</a>
          )}
          {!driveListe && (
            <button type="button" disabled={!!calisiyor} onClick={() => void driveGoster()} className={bos}>
              {calisiyor === 'drive' ? 'Okunuyor…' : 'Drive\'daki yedekleri göster'}
            </button>
          )}
        </div>
        {driveListeHatasi && <p className="mt-1 text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{driveListeHatasi}</p>}
        {driveListe && driveListe.length === 0 && <p className="mt-1 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">Drive'da henüz yedek yok.</p>}
        {driveEnSon && <ul>{driveSatiri(driveEnSon)}</ul>}
        {driveOnceki.length > 0 && (
          <AcilirBolum baslik={`Tüm yedekler (${driveListe!.length})`} className={`${ayrac} pt-1`}>
            <ul className="divide-y divide-[#CFC5B4]/50 dark:divide-[#3A3A3A]">{driveOnceki.map(driveSatiri)}</ul>
          </AcilirBolum>
        )}
      </div>

      {rapor && (
        <p className={`mt-2 ml-7 text-[12px] ${rapor.hata ? 'text-[#D6484C] dark:text-[#F26B6F] font-semibold' : 'text-[#336659] dark:text-[#8FC4A8]'}`}>{rapor.metin}</p>
      )}

      {/* Uzun açıklama: kapalı gelir (1 Aralık) */}
      <AcilirBolum baslik="Ayrıntılar" className="mt-1.5 ml-7" icSinifi="space-y-1.5">
        <p className={not}>
          "Yedeği al" KKM'deki bütün kayıtları (maddeler, ayarlar, galeri görselleri) Drive'ında "{DRIVE_KLASORU}" klasörüne
          yazar; Yedekleme penceresindeki "Drive'a yedekle" ile aynı yedektir, oradan geri yüklenebilir. Bilgisayarına bir şey
          inmez; istersen listeden tek tek indirirsin. Drive için ilk basışta Google izin sorar (yalnız KKM'nin açtığı dosyalar).
        </p>
        <p className={not}>
          {kayitVar === false
            ? 'Eski harita kaydı silindi: ayrıca harita yedeği alınmaz; eski harita yedekleri listede durur.'
            : kayitVar === null ? 'Eski harita kaydının bulutta durup durmadığı okunamadı ya da okunuyor; duruyorsa onun yedeği de alınır.'
            : `Eski harita kaydı bulutta duruyor: onun yedeği de alınır (bulutta en çok ${EN_COK_YEDEK}). Geri yükleme yok: eski harita silindi (kodu git geçmişinde).`}
        </p>
        <p className={not}>KKM Drive'da hiçbir yedeği silmez; eskileri sen silebilirsin ("Klasörü aç").</p>
      </AcilirBolum>
    </div>
  );
};

export default HaritaYedegiKarti;
