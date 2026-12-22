import React, { useState } from 'react';
import { Check, PenLine, RotateCcw, X } from 'lucide-react';
import {
  baskasi, DURUM_ADLARI, KOL, listeyeAlDegisikligi, NOT_SINIRI, satirKimligi, ustlenenAdi, type YapilacakDurumu, type YapilacakSatiri
} from '../../../lib/yapilacaklar';
import { DUGME_BOS, DUGME_LAC, DUGME_VURGU, IKINCIL, YAZI } from '../../anasayfa/stil';
import { tablo } from './tablo';
import { ALAN, SECIM } from './stil';

/**
 * "Kol olarak yaz" (22 Aralık): Ajan Kolu, Kemal'in açık tarayıcısından satırlara kendi adıyla yazar.
 * Varsayılan kapalı; yalnız açıldığı sekmede açık kalır.
 */
const KOL_YERI = 'kkm-kol-olarak-yaz';
export function useKolModu(): [boolean, (acik: boolean) => void] {
  const [acik, setAcik] = useState(() => { try { return sessionStorage.getItem(KOL_YERI) === '1'; } catch { return false; } });
  return [acik, a => {
    setAcik(a);
    try { if (a) sessionStorage.setItem(KOL_YERI, '1'); else sessionStorage.removeItem(KOL_YERI); } catch { /* yalnız bu açılışta */ }
  }];
}

/** Üst çubuğun hemen altında asılı durur; yazılamayan iş de burada söylenir (Kol listenin ortasındayken görsün) */
export const KolSeridi: React.FC<{ uyari: string | null; onKapat: () => void }> = ({ uyari, onKapat }) => (
  <div className="sticky top-[calc(max(0.5rem,env(safe-area-inset-top))+3.5rem)] z-20 px-3.5 py-1 rounded-xl bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] shadow-md">
    <div className="flex items-center gap-2 text-[13px] font-semibold">
      <PenLine className="w-4 h-4 shrink-0" aria-hidden /><span className="flex-1 min-w-0">Kol olarak yazıyorsun</span>
      <button type="button" onClick={onKapat} className="shrink-0 min-h-11 lg:min-h-9 px-3 -mr-2 underline underline-offset-2 cursor-pointer">Kapat</button>
    </div>
    {uyari && (
      <p role="alert" className="flex items-start gap-2 pb-2 text-[12.5px] leading-snug">
        <span className="flex-1 min-w-0 break-words"><b>Yazılmadı.</b> {uyari}</span>
        <button type="button" onClick={tablo.uyariyiKapat} aria-label="Uyarıyı kapat" className="w-11 h-11 lg:w-8 lg:h-8 -my-2 -mr-2 shrink-0 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
      </p>
    )}
  </div>
);

/** Yazılıp gönderilmemiş cevaplar: satır başka gruba geçince ya da sekme değişince kaybolmasın */
const yarimCevaplar = new Map<string, string>();
const GECIS: Array<[string, string]> = [['kemal', 'Kemal'], ['kol', 'Kol'], ['kems', 'Kems'], ['park', 'Park'], ['', 'Sıralanmadı']];

/** Satırın Kol araçları: üstlen, kime geçtiği, cevap, kapat / yeniden aç */
export const KolAraclari: React.FC<{ satir: YapilacakSatiri }> = ({ satir: s }) => {
  const kimlik = satirKimligi(s);
  const [cevap, setCevap] = useState(() => yarimCevaplar.get(kimlik) || '');
  const [kapaniyor, setKapaniyor] = useState(false);
  const [durum, setDurum] = useState<YapilacakDurumu>('bitti');
  const [sonuc, setSonuc] = useState('');
  const baska = baskasi(s);
  const cevapDegis = (m: string) => { setCevap(m); if (m) yarimCevaplar.set(kimlik, m); else yarimCevaplar.delete(kimlik); };
  const grup = GECIS.some(g => g[0] === (s.bucket || '')) ? s.bucket || '' : '';

  return (
    <div role="group" aria-label={`${s.code} Kol araçları`} className="p-2.5 rounded-xl border border-[#F26B6F] space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {!s.handled && (s.takenBy
          ? <span className={`min-h-11 lg:min-h-9 inline-flex items-center px-1 text-[12.5px] font-semibold ${YAZI}`}>{ustlenenAdi(s.takenBy)} üstlendi</span>
          : <button type="button" onClick={() => tablo.kimeGecti(s, 'kol')} className={`${DUGME_LAC} lg:min-h-9`}>Üstlen</button>)}
        <label className={`flex-1 min-w-40 lg:flex-none flex items-center gap-1.5 text-[12px] ${IKINCIL}`}>
          <span className="shrink-0">Kimde</span>
          <select value={grup} onChange={e => tablo.kimeGecti(s, e.target.value)} aria-label={`${s.code} kimde`} className={`${SECIM} lg:w-36`}>
            {GECIS.map(([k, ad]) => <option key={k} value={k} disabled={k === 'kol' && !!baska}>{ad}</option>)}
          </select>
        </label>
        {s.handled
          ? <button type="button" onClick={() => (s.sent ? tablo.yenidenAc(s) : tablo.satir(kimlik, listeyeAlDegisikligi(s, new Date()), true))} className={`${DUGME_BOS} lg:min-h-9`}><RotateCcw className="w-3.5 h-3.5" /> Yeniden aç</button>
          : <button type="button" onClick={() => setKapaniyor(k => !k)} aria-expanded={kapaniyor} className={`${DUGME_BOS} lg:min-h-9`}><Check className="w-3.5 h-3.5" /> Kapat</button>}
      </div>

      {kapaniyor && !s.handled && (
        <form className="grid grid-cols-2 lg:flex gap-1.5" onSubmit={e => { e.preventDefault(); tablo.kapat(s, durum, sonuc); setKapaniyor(false); setSonuc(''); }}>
          <input value={sonuc} maxLength={NOT_SINIRI} onChange={e => setSonuc(e.target.value)} placeholder="Sonuç (istersen)" aria-label={`${s.code} sonucu`} className={`${ALAN} col-span-2`} />
          <select value={durum} onChange={e => setDurum(e.target.value as YapilacakDurumu)} aria-label={`${s.code} kapanış durumu`} className={`${SECIM} lg:w-32`}>
            {Object.entries(DURUM_ADLARI).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
          </select>
          <button type="submit" className={`${DUGME_VURGU} shrink-0 lg:min-h-9`}>Satırı kapat</button>
        </form>
      )}

      <form className="flex items-end gap-1.5" onSubmit={e => { e.preventDefault(); if (!cevap.trim()) return; tablo.cevapYaz(s, cevap); cevapDegis(''); }}>
        <textarea rows={cevap.length > 60 || cevap.includes('\n') ? 3 : 1} value={cevap} maxLength={NOT_SINIRI} onChange={e => cevapDegis(e.target.value)}
          placeholder={`${KOL} olarak kısa cevap…`} aria-label={`${s.code} için ${KOL} cevabı`} className={`${ALAN} block py-2.5 lg:py-1.5 leading-snug resize-y`} />
        <button type="submit" disabled={!cevap.trim()} className={`${DUGME_LAC} shrink-0 lg:min-h-9 px-4`}>Yaz</button>
      </form>
    </div>
  );
};
