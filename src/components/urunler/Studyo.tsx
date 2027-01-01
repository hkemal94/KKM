import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { asamaAdi, asamaDegistir, icerikDegistir, icerikOku, yeniIcerikKimligi, type Asama, type Icerik, type IcerikDosyasi, type IcerikTuru } from '../../lib/icerikProfilleri';
import { ajaninSiradakiTuru, turGecesiYazisi, zamanlayiciOku } from '../../lib/ajanlar';
import { ajanAdi, yazilarHazir } from '../../lib/geceTuru';
import { gunDegistir } from '../../lib/icerikMasasi';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { istekEkle } from '../../lib/kemalIstekleri';
import { gorunenKanallar } from '../../lib/nereyeGidecek';
import { kisaTarih, yerelGun } from '../../lib/ozelGunler';
import { DUGME_SADE, IC_KUTU, IKINCIL, KUTU, KUTU_BASLIK, YAZI } from '../anasayfa/stil';
import { GomuluSayfa } from '../kabuk/SayfaBasi';
import { OnizlemeBuyuk } from './IcerikOnizleme';
import { IcerikVideo } from './IcerikVideo';
import { SosyalKilavuzBaglantisi } from './SosyalKilavuzBaglantisi';
import { FikirMasasi, UretimMasasi } from './StudyoMasalar';
import { GunSecimi, IcerikAyrintisi, YanPanel } from './StudyoPaneli';
import { StudyoSayilar } from './StudyoSayilar';
import { StudyoTakvim, useOzelGunler } from './StudyoTakvim';

/**
 * Stüdyo (1 Ocak 2027, Kemal'in onayladığı örnek ekran; eski Profiller, Paylaşıma hazır, Sosyal medya, Video ve Yazı işleri
 * sekmelerinin yerine): hesap seçici ve beş sekme. Veri ajansın `kkm/icerik.json`'u (`lib/icerikProfilleri.ts`); her yazma
 * bir düğmeye basınca. KKM kayıtlarına hiçbir şey yazılmaz, hiçbir şey paylaşılmaz.
 * Alt sayfalar: 'video' ve 'sosyal' Üretim masası'ndan, 'blog' | 'fanzin' | 'kitap' Yazı işleri'nden açılır.
 */
export type StudyoSekmesi = 'takvim' | 'masa' | 'fikir' | 'sayi' | 'yazi' | 'video' | 'sosyal' | 'blog' | 'fanzin' | 'kitap';

const SEKMELER: Array<{ id: StudyoSekmesi; ad: string }> = [
  { id: 'takvim', ad: 'Akış ve takvim' }, { id: 'masa', ad: 'Üretim masası' }, { id: 'fikir', ad: 'Fikir masası' }, { id: 'sayi', ad: 'Sayılar' }, { id: 'yazi', ad: 'Yazı işleri' },
];
/** Alt sayfanın ait olduğu sekme */
const USTU: Partial<Record<StudyoSekmesi, StudyoSekmesi>> = { video: 'masa', sosyal: 'masa', blog: 'yazi', fanzin: 'yazi', kitap: 'yazi' };
const YAZILAR: Array<{ id: StudyoSekmesi; ad: string; ne: string; dugme: string }> = [
  { id: 'blog', ad: 'Blog', ne: 'Sitedeki yazılar ve taslakları.', dugme: 'Yazıları aç' },
  { id: 'fanzin', ad: 'Fanzin', ne: 'Sayfa düzeni ve baskıya hazır dosya.', dugme: 'Fanzini aç' },
  { id: 'kitap', ad: 'Kitap', ne: 'Bölümler, sözlük ve indirilen kitap.', dugme: 'Kitabı aç' },
];
const VERILI: StudyoSekmesi[] = ['takvim', 'masa', 'fikir', 'sayi'];
const KAYDIR = '-mx-4 px-4 lg:mx-0 lg:px-0 flex overflow-x-auto [scrollbar-width:none]';
const hata = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Studyo({ sekme, onSekme, sosyal, blog, fanzin, kitap, onAjans, istek, onIstekAcildi }: {
  sekme: StudyoSekmesi;
  onSekme: (s: StudyoSekmesi) => void;
  sosyal: React.ReactNode; blog: React.ReactNode; fanzin: React.ReactNode; kitap: React.ReactNode;
  /** Ajans bağlantısı (GitHub anahtarı orada girilir) */
  onAjans: () => void;
  /** Ayrıntısı açılacak içerik (Takvim'den, ana sayfadan); açılınca `onIstekAcildi` */
  istek?: string | null;
  onIstekAcildi?: () => void;
}) {
  const anahtar = anahtariOku();
  const ozel = useOzelGunler();
  const bugun = yerelGun(new Date());
  const [veri, setVeri] = useState<IcerikDosyasi | null>(null);
  const [okumaHatasi, setOkumaHatasi] = useState<string | null>(null);
  /** Seçili hesap; boş: Hepsi */
  const [hesap, setHesap] = useState('');
  const [acik, setAcik] = useState<string | null>(null);
  const [secGun, setSecGun] = useState<string | null>(null);
  const [buyuk, setBuyuk] = useState<number | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    // Yazılar okununca önizleme resimleri inmeye başlar (gece turu görselleriyle aynı kuyruk)
    icerikOku(anahtar).then(d => { if (!iptal) setVeri(d); }).catch(e => { if (!iptal) setOkumaHatasi(hata(e)); }).finally(yazilarHazir);
    return () => { iptal = true; };
  }, [anahtar]);

  useEffect(() => {
    if (!istek || !veri) return;
    if (veri.icerikler.some(x => x.id === istek)) { setSecGun(null); setAcik(istek); }
    onIstekAcildi?.();
  }, [istek, veri]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Yazar, sonucu ekrana koyar; olmazsa nedeni yazar. Başarıda true */
  const calistir = async (ad: string, f: () => Promise<IcerikDosyasi | void>, tamam: string | (() => Promise<string>)): Promise<boolean> => {
    setMesgul(ad); setMesaj(null);
    try { const d = await f(); if (d) setVeri(d); setMesaj(typeof tamam === 'string' ? tamam : await tamam()); return true; }
    catch (e) { setMesaj(`Yazılamadı: ${hata(e)}`); return false; }
    finally { setMesgul(null); }
  };
  const ajani = (i: Icerik) => (i.tur === 'video' || i.tur === 'short' ? 'video-yapimcisi' : 'sosyal-medya-yapimcisi');
  const profilAdi = (id: string) => veri?.profiller.find(p => p.id === id)?.ad || id;

  /** Fikir taslağa alınınca: hangi ajan, hangi gece (13 Kasım, Kemal) */
  const taslakMesaji = async (i: Icerik): Promise<string> => {
    const ajan = ajanAdi(ajani(i));
    try {
      const z = await zamanlayiciOku(anahtar), tur = ajaninSiradakiTuru(z, ajani(i));
      return tur === 'kapali' ? `Taslağa alındı. ${ajan} yakında çalışmıyor, istek sırada bekler. Ajanlar ve otomasyonlar, Zamanlayıcı'dan "Bu gece de" diyebilirsin.`
        : `Taslağa alındı. ${ajan} ${turGecesiYazisi(tur, z.turSaati)} hazırlar.`;
    } catch { return `Taslağa alındı. ${ajan} sırası gelince hazırlar (zamanlayıcı okunamadı).`; }
  };
  const asamaYap = (i: Icerik, a: Asama) => void calistir(i.id, () => asamaDegistir(anahtar, i, a, profilAdi(i.profil)), a === 'taslak' && i.asama === 'fikir' ? () => taslakMesaji(i) : `"${i.baslik}": ${asamaAdi(a)}.`);
  const tasi = (i: Icerik, gun: string) => calistir(i.id, () => icerikDegistir(anahtar, `KKM içerik: "${i.baslik}" ${gun ? `→ ${gun}` : 'takvimden kalktı'}`, d => ({ ...d, icerikler: gunDegistir(d.icerikler, i.id, gun, new Date().toISOString()) })),
    gun ? `"${i.baslik}" ${kisaTarih(gun)} gününe alındı.` : `"${i.baslik}" takvimden kalktı; içerik duruyor.`);
  const sil = (i: Icerik) => calistir(i.id, () => icerikDegistir(anahtar, `KKM içerik: "${i.baslik}" silindi`, d => ({ ...d, icerikler: d.icerikler.filter(x => x.id !== i.id) })), `"${i.baslik}" silindi.`);
  const ekle = (baslik: string, profil: string, tur: IcerikTuru, gun = '') => {
    const p = veri!.profiller.find(x => x.id === profil), k = gorunenKanallar({ profil, tur, kanallar: [], asama: 'fikir' }, veri!.profiller);
    const ic: Icerik = { id: yeniIcerikKimligi(), profil, tur, kanallar: k.length ? k : (p?.kanallar || []).slice(0, 1).map(x => x.platform), baslik, asama: 'fikir', kaynak: 'kemal', tarih: new Date().toISOString() };
    return calistir('yeni', () => icerikDegistir(anahtar, `KKM içerik: yeni fikir "${baslik}"`, d => ({ ...d, icerikler: [...d.icerikler, ...(gun ? gunDegistir([ic], ic.id, gun, ic.tarih) : [ic])] })), `Fikir eklendi (${profilAdi(profil)}).`);
  };
  const notGonder = (i: Icerik, not: string) => calistir('not', async () => {
    await istekEkle(anahtar, { tur: 'istek', ekran: 'Stüdyo', ajan: ajani(i), metin: `${profilAdi(i.profil)} · "${i.baslik}" için düzeltme: ${not} (İçerik kimliği: ${i.id})` });
  }, 'Notun ajansa gitti.');

  const ust = USTU[sekme] ?? sekme, veriliMi = VERILI.includes(sekme);
  const ac = (i: Icerik) => { setMesaj(null); setSecGun(null); setAcik(i.id); };
  const gunAc = (g: string) => { setMesaj(null); setAcik(null); setSecGun(g); };
  const kapat = () => { setAcik(null); setSecGun(null); setBuyuk(null); };
  const liste = (veri?.icerikler || []).filter(i => !hesap || i.profil === hesap);
  const acikIcerik = veri?.icerikler.find(i => i.id === acik);

  const govde = () => {
    if (!anahtar) return <section className={`${KUTU} text-[14px] ${YAZI}`}>İçerikler ajansın deposundan okunur; bu tarayıcıda Ajans bağlantısı yok. <button type="button" onClick={onAjans} className="min-h-11 underline cursor-pointer">Ajans bağlantısı</button></section>;
    if (okumaHatasi) return <p className={`${KUTU} text-[14px] ${YAZI}`}>İçerikler okunamadı: {okumaHatasi}. Bir şey yazılmadı; sayfayı yenileyip yeniden dene.</p>;
    if (!veri) return <p className={`text-[14px] ${IKINCIL}`}>İçerikler okunuyor…</p>;
    if (sekme === 'takvim') return <StudyoTakvim {...{ anahtar, liste, ozel, bugun, mesgul }} hesapAdi={hesap ? profilAdi(hesap) : 'Bütün hesaplar'} onAc={ac} onGun={gunAc} onTasi={(i, g) => void tasi(i, g)} onPaylasildi={i => asamaYap(i, 'paylasildi')} />;
    if (sekme === 'masa') return <UretimMasasi {...{ anahtar, liste, bugun }} onAc={ac} onFikirler={() => onSekme('fikir')} onVideo={() => onSekme('video')} onSosyal={() => onSekme('sosyal')} />;
    if (sekme === 'fikir') return <FikirMasasi {...{ anahtar, liste, hesap, mesgul }} profiller={veri.profiller} onAc={ac} onEkle={ekle} />;
    return <StudyoSayilar anahtar={anahtar} profiller={veri.profiller.filter(p => !hesap || p.id === hesap)} />;
  };

  return (
    <div className="space-y-4">
      {veriliMi && veri && (
        <div role="group" aria-label="Hesap" className={`${KAYDIR} gap-1.5`}>
          {[{ id: '', ad: 'Hepsi' }, ...veri.profiller].map(p => (
            <button key={p.id} type="button" aria-pressed={hesap === p.id} onClick={() => setHesap(p.id)}
              className={`shrink-0 min-h-11 px-4 rounded-full text-[14px] font-medium whitespace-nowrap cursor-pointer ${hesap === p.id ? 'bg-[#0E1C4F] text-[#F3EFE8] dark:bg-[#ECECEA] dark:text-[#1C1C1C]' : `bg-[#FAF8F5] dark:bg-[#262626] ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white`}`}>{p.ad}</button>
          ))}
        </div>
      )}
      <div role="tablist" aria-label="Stüdyo" className={`${KAYDIR} gap-6 lg:gap-7 border-b border-[#CFC5B4] dark:border-[#3A3A3A]`}>
        {SEKMELER.map(s => (
          <button key={s.id} type="button" role="tab" aria-selected={ust === s.id} onClick={() => { setMesaj(null); onSekme(s.id); }}
            className={`shrink-0 min-h-12 text-[15px] font-medium whitespace-nowrap border-b-[3px] cursor-pointer ${ust === s.id ? `border-[#F26B6F] ${YAZI}` : `border-transparent ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white`}`}>{s.ad}</button>
        ))}
      </div>
      {ust !== sekme && <button type="button" onClick={() => onSekme(ust)} className={`${DUGME_SADE} gap-1.5`}><ArrowLeft className="w-4 h-4" aria-hidden /> {SEKMELER.find(s => s.id === ust)!.ad}</button>}
      {veriliMi && mesaj && !acikIcerik && !secGun && <p role="status" className={`flex items-center gap-3 rounded-[13px] px-4 py-2 text-[14px] ${IC_KUTU} ${YAZI}`}><span className="flex-1">{mesaj}</span><button type="button" onClick={() => setMesaj(null)} className="min-h-11 underline cursor-pointer">Tamam</button></p>}

      {veriliMi && govde()}
      {sekme === 'yazi' && (
        <div className="grid gap-4 md:grid-cols-3">
          {YAZILAR.map(y => (
            <section key={y.id} aria-label={y.ad} className={`${KUTU} flex flex-col items-start gap-2 md:min-h-44`}>
              <h2 className={`${KUTU_BASLIK} grow-0`}>{y.ad}</h2>
              <p className={`text-[14px] leading-relaxed ${IKINCIL}`}>{y.ne}</p>
              <button type="button" onClick={() => onSekme(y.id)} className={`${DUGME_SADE} mt-auto`}>{y.dugme}</button>
            </section>
          ))}
        </div>
      )}
      {sekme === 'video' && <IcerikVideo onAjans={onAjans} />}
      {sekme === 'sosyal' && <><SosyalKilavuzBaglantisi />{sosyal}</>}
      {sekme === 'blog' && blog}
      {sekme === 'fanzin' && <GomuluSayfa.Provider value={true}>{fanzin}</GomuluSayfa.Provider>}
      {sekme === 'kitap' && <GomuluSayfa.Provider value={true}>{kitap}</GomuluSayfa.Provider>}

      {veri && acikIcerik && (
        <YanPanel key={acikIcerik.id} baslik={acikIcerik.baslik} ustuAcik={buyuk !== null} onKapat={kapat}>
          <IcerikAyrintisi {...{ anahtar, bugun, mesgul, mesaj }} i={acikIcerik} profiller={veri.profiller} onBuyut={setBuyuk} onAsama={a => asamaYap(acikIcerik, a)}
            onGun={g => void tasi(acikIcerik, g)} onSil={() => void sil(acikIcerik)} onNot={n => notGonder(acikIcerik, n)} />
        </YanPanel>
      )}
      {veri && secGun && (
        <YanPanel baslik={`${kisaTarih(secGun)} için içerik`} onKapat={kapat}>
          <GunSecimi {...{ anahtar, liste, ozel, bugun, mesgul, mesaj, hesap }} gun={secGun} profiller={veri.profiller} onAc={ac} onKoy={i => void tasi(i, secGun)} onFikir={(b, p) => ekle(b, p, 'gonderi', secGun)} />
        </YanPanel>
      )}
      {veri && acikIcerik && buyuk !== null && <OnizlemeBuyuk anahtar={anahtar} yollar={onizlemeYollari(acikIcerik)} baslik={acikIcerik.baslik} icerik={acikIcerik} kanallar={gorunenKanallar(acikIcerik, veri.profiller)} ilk={buyuk} onKapat={() => setBuyuk(null)} />}
    </div>
  );
}
