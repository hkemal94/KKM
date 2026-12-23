import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { AracHakki } from '../../lib/aracHaklari';
import type { IsDosyasi } from '../../lib/isler';
import { bittiMi, hakAltYazisi, hakSatirlari, YAZI_SINIRI, type HakGirdisi, type HakKaynagi, type HakSatiri } from '../../lib/haklar';
import { hakKaydet, haklariOku } from '../../lib/haklarDeposu';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Hak ve limit (22 Aralık, Kemal): her araç tek satır; kalan hak, yenilenme, kim ne zaman yazdı. Bilinmeyen "veri yok",
 * 7 günden eski "eski, güncellenmeli", biten üstte. Antigravity ve "hakkı doldu" satırları ajansın iş dosyasından okunur. Kol haftada bir buradan girer: satıra dokun, yaz, Kaydet. Yalnız düğmeye basınca ajansın
 * `kkm/haklar.json` dosyasına yazılır (`lib/haklarDeposu.ts`); KKM kayıtlarına dokunmaz.
 */
const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
const KUTU = `w-full min-w-0 min-h-11 lg:min-h-9 px-3 rounded-lg text-[16px] lg:text-[13px] bg-white dark:bg-[#2E2E2E] border border-[#CFC5B4] dark:border-[#3A3A3A] placeholder:text-[#6A5E4C] dark:placeholder:text-[#9E9C98] focus:outline-hidden focus:border-[#F26B6F] ${YAZI}`;
const hataYazi = (e: unknown) => (e instanceof Error ? e.message : String(e));

const Form: React.FC<{ a: HakSatiri; onKaydet: (g: HakGirdisi) => Promise<string | null>; onKapat: () => void }> = ({ a, onKaydet, onKapat }) => {
  const [g, setG] = useState<HakGirdisi>({ kalan: a.kalan || '', yenilenme: a.yenilenme || '', bitti: a.bitti === true, kaynak: 'Kol' });
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const kaydet = async () => {
    setMesgul(true); setHata(null);
    const h = await onKaydet(g);
    if (h) { setHata(h); setMesgul(false); }
  };
  return (
    <form onSubmit={e => { e.preventDefault(); if (!mesgul) void kaydet(); }} className="px-4 pb-3 space-y-2.5">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={`text-[12px] ${IKINCIL}`}>Kalan hak
          <input value={g.kalan} maxLength={YAZI_SINIRI} onChange={e => setG({ ...g, kalan: e.target.value })} placeholder="Ekranda yazdığı gibi" className={`mt-1 ${KUTU}`} />
        </label>
        <label className={`text-[12px] ${IKINCIL}`}>Ne zaman yenilenir
          <input value={g.yenilenme} maxLength={YAZI_SINIRI} onChange={e => setG({ ...g, yenilenme: e.target.value })} placeholder="1 Ocak, her ay…" className={`mt-1 ${KUTU}`} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <label className={`min-h-11 lg:min-h-9 inline-flex items-center gap-2 text-[13px] cursor-pointer ${YAZI}`}>
          <input type="checkbox" checked={g.bitti} onChange={e => setG({ ...g, bitti: e.target.checked })} className="w-5 h-5 accent-[#F26B6F]" /> Hak bitti
        </label>
        <span role="radiogroup" aria-label="Yazan" className={`inline-flex items-center gap-1.5 text-[13px] ${IKINCIL}`}>Yazan
          {(['Kol', 'Kemal'] as HakKaynagi[]).map(k => (
            <button key={k} type="button" role="radio" aria-checked={g.kaynak === k} onClick={() => setG({ ...g, kaynak: k })}
              className={`min-h-11 lg:min-h-9 px-3.5 rounded-full border text-[13px] font-semibold cursor-pointer ${g.kaynak === k ? 'bg-[#0E1C4F] dark:bg-[#525252] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}`}`}>{k}</button>
          ))}
        </span>
      </div>
      {hata && <p role="alert" className="text-[12px] text-[#C23B40] dark:text-[#F26B6F]">Yazılamadı: {hata}</p>}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={mesgul} className={DUGME_LAC}>{mesgul ? 'Kaydediliyor…' : 'Kaydet'}</button>
        <button type="button" disabled={mesgul} onClick={onKapat} className={DUGME_BOS}>Vazgeç</button>
        <span className={`text-[12px] leading-snug ${IKINCIL}`}>Boş kalan "veri yok" olur.</span>
      </div>
    </form>
  );
};

export const HakVeLimit: React.FC<{ anahtar: string; isler: IsDosyasi | null | undefined; islerHatasi?: string | null; tur: number }> = ({ anahtar, isler, islerHatasi, tur }) => {
  const [dosya, setDosya] = useState<AracHakki[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [acik, setAcik] = useState<string | null>(null);
  useEffect(() => {
    let iptal = false;
    setHata(null);
    haklariOku(anahtar).then(d => { if (!iptal) setDosya(d); }).catch(e => { if (!iptal) setHata(hataYazi(e)); });
    return () => { iptal = true; };
  }, [anahtar, tur]);

  const kaydet = async (id: string, g: HakGirdisi): Promise<string | null> => {
    try { setDosya(await hakKaydet(anahtar, id, g)); setAcik(null); return null; } catch (e) { return hataYazi(e); }
  };

  return (
    <section aria-label="Hak ve limit" className={`${KART} overflow-hidden`}>
      <div className="px-4 pt-3 pb-1.5 flex items-baseline gap-2">
        <h2 className={ETIKET}>Hak ve limit</h2>
        {dosya && <span className={`ml-auto text-[12px] ${IKINCIL}`}>Güncellemek için satıra dokun</span>}
      </div>
      {!dosya ? <p className={`px-4 pb-3 text-[13px] ${IKINCIL}`}>{hata ? `Okunamadı (${hata}). Yenile'ye bas; okunmadan bir şey yazılmaz.` : 'Okunuyor…'}</p> : (<>
        {hata && <p className={`px-4 pb-2 text-[12px] ${IKINCIL}`}>Yenilenemedi; son okunan hâl.</p>}
        {!isler && islerHatasi && <p className={`px-4 pb-2 text-[12px] ${IKINCIL}`}>İş dosyası okunamadı; Antigravity ve hakkı dolanlar eksik olabilir.</p>}
        <ul className="lg:grid lg:grid-cols-2">
          {hakSatirlari(dosya, isler?.haklar, isler?.limit?.uyari).map(a => {
            const buAcik = acik === a.id, alt = hakAltYazisi(a), bitti = bittiMi(a);
            return (
              <li key={a.id} className={`border-t ${CIZGI} ${buAcik ? 'lg:col-span-2' : ''} ${bitti ? 'bg-[#F26B6F]/10' : ''}`}>
                <button type="button" onClick={() => setAcik(buAcik ? null : a.id)} aria-expanded={buAcik} className="w-full min-h-12 px-4 py-1.5 flex items-center gap-3 text-left cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]">
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[14px] font-semibold leading-snug ${YAZI}`}>{a.ad}</span>
                    {(a.uyarilar.length ? a.uyarilar : alt ? [alt] : []).map(s => <span key={s} className={`block text-[12px] leading-snug break-words ${IKINCIL}`}>{s}</span>)}
                    {!a.uyarilar.length && a.eski && <span className="block text-[12px] leading-snug font-semibold text-[#C23B40] dark:text-[#F26B6F]">eski, güncellenmeli</span>}
                  </span>
                  <span className={`max-w-[45%] text-right text-[14px] leading-snug break-words ${bitti ? 'font-bold text-[#C23B40] dark:text-[#F26B6F]' : a.kalan && !a.eski ? `font-semibold ${YAZI}` : IKINCIL}`}>{bitti ? 'bitti' : a.kalan ?? 'veri yok'}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 ${buAcik ? 'rotate-180' : ''} ${IKINCIL}`} />
                </button>
                {buAcik && <Form a={a} onKaydet={g => kaydet(a.id, g)} onKapat={() => setAcik(null)} />}
              </li>
            );
          })}
        </ul>
      </>)}
    </section>
  );
};
