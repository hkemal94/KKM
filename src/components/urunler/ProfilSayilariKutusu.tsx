import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { PLATFORM_ADI, type Kanal, type Platform, type Profil } from '../../lib/icerikProfilleri';
import { bugunGunu, farkYazisi, olcumGunuYazisi, sayiOku, sayiYazisi, type Olcum } from '../../lib/profilSayilari';
import { kanalSatiri, kaydedilecekler, kisaSayi, type CanliSayi } from '../../lib/kanalSatiri';
import { profilPlatformlari, sosyalProfilMi, type SosyalPlatform } from '../../lib/sosyalIstatistik';
import { SosyalGonderiler, sosyalSatiri, useSosyalIstatistik } from './SosyalIstatistik';
import { youtubeSatiri, type YoutubeDurumu } from './youtubeSayisi';
import { DUGME_ANA, DUGME_SADE, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Profil kartının tek sayı tablosu (27 Aralık, Kemal: "iki kere YouTube falan yazmasın"): kanal başına bir satır; takipçi,
 * görüntülenme, son 7 günün değişimi. YouTube, Instagram ve Threads canlı okunur (yalnız okuma); öbürlerini Kemal ya da Kol
 * "Sayı gir" ile yazar. Yazma yalnız "Kaydet"e ya da "Bugünkü sayıları kaydet"e basınca (`lib/profilSayilariDeposu.ts`).
 */

export type SayiDurumu = 'okunuyor' | 'hata' | 'hazir';

const HUCRE = 'px-1 text-right text-[15px] tabular-nums whitespace-nowrap align-top';
/** '2026-12-26' → "26 Ara" */
const kisaGun = (gun: string) => new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const SUTUNLAR: Array<[string, string]> = [['Takipçi', 'w-[19%]'], ['Görüntülenme', 'w-[27%]'], ['7 gün', 'w-[17%]']];
const SOSYAL: SosyalPlatform[] = ['instagram', 'threads'];

/** Sayı ya da "–" (tablonun altında "– veri yok" yazar) */
const Hucre: React.FC<{ n?: number; yazi?: string; altYazi?: string; kalin?: boolean }> = ({ n, yazi, altYazi, kalin }) => (
  <td className={`${HUCRE} py-2`}>
    {n === undefined && !yazi ? <span aria-label="veri yok" className={IKINCIL}>–</span>
      : <span title={n !== undefined && n >= 10_000 ? sayiYazisi(n) : undefined} className={`${kalin ? 'text-[22px] leading-none font-semibold' : ''} ${YAZI}`}>{yazi ?? kisaSayi(n!)}</span>}
    {altYazi && <span className={`block text-[13px] ${IKINCIL}`}>{altYazi}</span>}
  </td>
);

const KanalAdi: React.FC<{ k: Kanal }> = ({ k }) => {
  const ic = <><span className={`block text-[14px] font-medium ${YAZI}`}>{PLATFORM_ADI[k.platform]}</span><span className={`block text-[13px] font-normal truncate ${IKINCIL}`}>{k.hesap}</span></>;
  return k.adres && k.acik ? <a href={k.adres} target="_blank" rel="noreferrer" title={`${PLATFORM_ADI[k.platform]} sayfasını aç`} className="block min-w-0 hover:underline">{ic}</a> : <span className="block min-w-0">{ic}</span>;
};

export const ProfilSayilariKutusu: React.FC<{
  profil: Profil;
  olcumler?: Record<string, Olcum[]>;
  durum: SayiDurumu;
  youtube: YoutubeDurumu;
  onKaydet?: (kanal: Platform, o: Olcum) => Promise<string | null>;
}> = ({ profil, olcumler, durum, youtube, onKaydet }) => {
  const sosyalProfil = sosyalProfilMi(profil.id) ? profil.id : null;
  const sosyal = useSosyalIstatistik(sosyalProfil);
  const [form, setForm] = useState<{ kanal: Platform; takipci: string; erisim: string } | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);

  // Açık kanallar; kapalı kanalın sayısı girildiyse o da görünür
  const kanallar = profil.kanallar.filter(k => k.acik || olcumler?.[k.platform]?.length);
  if (!kanallar.length) return null;
  const acilacaklar = profil.kanallar.filter(k => !kanallar.includes(k));
  const okunan = SOSYAL.filter(p => sosyalProfil && profilPlatformlari(sosyalProfil).includes(p) && kanallar.some(k => k.platform === p));
  const canli = (p: Platform): CanliSayi | undefined => (p === 'youtube' ? youtubeSatiri(youtube, profil.id) : okunan.includes(p as SosyalPlatform) ? sosyalSatiri(p as SosyalPlatform, sosyal[p as SosyalPlatform]) : undefined);
  const satirlar = kanallar.map(k => ({ k, s: kanalSatiri(olcumler?.[k.platform], canli(k.platform), bugunGunu()) }));

  const yeniler = kaydedilecekler(kanallar.map(k => ({ kanal: k.platform, canli: canli(k.platform), olcumler: olcumler?.[k.platform] })), bugunGunu());
  const haftasiEksik = satirlar.some(({ s }) => s.takipci !== undefined && !s.olcumGunu && s.hafta === undefined);

  const takipci = form ? sayiOku(form.takipci) : undefined;
  const erisim = form ? sayiOku(form.erisim) : undefined;
  const gecersiz = takipci === null || erisim === null;
  const bos = takipci === undefined && erisim === undefined;

  const kaydet = async () => {
    if (!form || !onKaydet || gecersiz || bos) return;
    setMesgul(true); setMesaj(null);
    const hata = await onKaydet(form.kanal, { tarih: bugunGunu(), ...(takipci != null ? { takipci } : {}), ...(erisim != null ? { erisim } : {}) });
    setMesgul(false);
    if (hata) setMesaj(`Yazılamadı: ${hata}`); else { setForm(null); setMesaj('Kaydedildi.'); }
  };

  /** Canlı okunan takipçileri bugünün ölçümü olarak yazar; biri yazılamazsa durur */
  const bugunuKaydet = async () => {
    if (!onKaydet) return;
    setMesgul(true); setMesaj(null);
    let hata: string | null = null;
    for (const y of yeniler) { hata = await onKaydet(y.kanal, { tarih: bugunGunu(), takipci: y.takipci }); if (hata) break; }
    setMesgul(false);
    setMesaj(hata ? `Yazılamadı: ${hata}` : 'Bugünkü sayılar kaydedildi.');
  };

  const kutu = `min-w-0 w-full min-h-11 px-2.5 rounded-lg text-[13px] tabular-nums bg-[#F3EFE8] dark:bg-[#1C1C1C] ${YAZI} focus:outline-hidden`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        {durum === 'hazir' && onKaydet && !form && (
          <button type="button" onClick={() => { setForm({ kanal: kanallar[0].platform, takipci: '', erisim: '' }); setMesaj(null); }} className={`${DUGME_SADE} gap-1.5`}>
            <Plus className="w-3 h-3" /> Sayı gir
          </button>
        )}
        {durum === 'hazir' && onKaydet && !form && yeniler.length > 0 && <button type="button" disabled={mesgul} onClick={() => void bugunuKaydet()} className={DUGME_SADE}>{mesgul ? 'Kaydediliyor…' : 'Bugünkü sayıları kaydet'}</button>}
      </div>
      {durum === 'okunuyor' && <p className={`text-[13px] ${IKINCIL}`}>Elle girilen sayılar okunuyor…</p>}
      {durum === 'hata' && <p className={`text-[13px] ${IKINCIL}`}>Elle girilen sayılar okunamadı; bir şey yazılmaz. Sayfayı yenileyip yeniden dene.</p>}
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            <th scope="col" className="w-[37%]"><span className="sr-only">Kanal</span></th>
            {SUTUNLAR.map(([x, en]) => <th key={x} scope="col" className={`${en} px-1 text-right text-[13px] font-normal ${IKINCIL}`}>{x}</th>)}
          </tr>
        </thead>
        <tbody>
          {satirlar.map(({ k, s }) => (
            <React.Fragment key={k.platform}>
              <tr className="border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A]">
                <th scope="row" className="py-2 pr-1 text-left align-top"><KanalAdi k={k} /></th>
                <Hucre n={s.takipci} yazi={s.takipciGizli ? 'gizli' : undefined} altYazi={s.olcumGunu && kisaGun(s.olcumGunu)} kalin />
                <Hucre n={s.goruntulenme ?? s.erisim} altYazi={s.erisim !== undefined ? 'erişim' : s.goruntulenmeGunu ? `son ${s.goruntulenmeGunu} gün` : undefined} />
                <Hucre n={s.hafta} yazi={s.hafta !== undefined ? farkYazisi(s.hafta) : undefined} />
              </tr>
              {s.not && <tr><td colSpan={4} className={`pb-2 text-[13px] leading-snug break-words ${s.uyari ? 'font-semibold text-[#D6484C] dark:text-[#F26B6F]' : IKINCIL}`}>{s.not}</td></tr>}
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <p className={`text-[13px] leading-snug ${IKINCIL}`}>– veri yok{acilacaklar.length > 0 && ` · Açılacak: ${acilacaklar.map(k => PLATFORM_ADI[k.platform]).join(', ')}`}{haftasiEksik && ' · "7 gün" geçen haftanın kaydıyla hesaplanır: haftada bir "Bugünkü sayıları kaydet"e bas.'}</p>
      {okunan.map(p => <SosyalGonderiler key={p} p={p} d={sosyal[p]} />)}
      {form && (
        <form className="rounded-xl bg-[#F3EFE8]/60 dark:bg-[#1C1C1C]/60 p-2 space-y-1.5" onSubmit={e => { e.preventDefault(); void kaydet(); }}>
          <div className="flex items-center gap-1.5">
            <select value={form.kanal} onChange={e => setForm({ ...form, kanal: e.target.value as Platform })} aria-label="Kanal" className={`${kutu} flex-1`}>
              {kanallar.map(k => <option key={k.platform} value={k.platform}>{PLATFORM_ADI[k.platform]}</option>)}
            </select>
            <span className={`shrink-0 text-[13px] ${IKINCIL}`}>{olcumGunuYazisi(bugunGunu())}</span>
            <button type="button" onClick={() => setForm(null)} aria-label="Vazgeç" className={`w-11 h-11 shrink-0 flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input inputMode="numeric" value={form.takipci} onChange={e => setForm({ ...form, takipci: e.target.value })} placeholder="Takipçi" aria-label="Takipçi" className={kutu} />
            <input inputMode="numeric" value={form.erisim} onChange={e => setForm({ ...form, erisim: e.target.value })} placeholder="Erişim" aria-label="Erişim" className={kutu} />
          </div>
          {gecersiz && <p className="text-[13px] text-[#D6484C]">Yalnız tam sayı (ör. 1.250).</p>}
          <div className="flex items-center gap-2">
            <button type="submit" disabled={mesgul || gecersiz || bos} className={DUGME_ANA}>{mesgul ? 'Kaydediliyor…' : 'Kaydet'}</button>
            <span className={`text-[13px] leading-snug ${IKINCIL}`}>Boş bıraktığın sayı yazılmaz; aynı gün yeniden girersen üstüne yazar.</span>
          </div>
        </form>
      )}
      {mesaj && <p className={`text-[13px] ${YAZI}`}>{mesaj}</p>}
    </div>
  );
};

export default ProfilSayilariKutusu;
