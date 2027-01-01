import React, { useEffect, useRef, useState } from 'react';
import { ClipboardList, Inbox } from 'lucide-react';
import type { Bildirim } from '../../lib/bildirimler';
import { secenekleriAyir, secenekNotu } from '../../lib/anaSayfa';
import { durumDegisikligi, gonderDegisikligi, kemalAdimi, NOT_SINIRI, satirKimligi, tersi, yalnizAdimMi, type SatirDegisikligi, type YapilacakSatiri } from '../../lib/yapilacaklar';
import { tablo, useTablo } from '../ajans/yapilacaklar/tablo';
import type { SendenOkumasi } from '../../lib/yapilacaklar';
import { BAGLANTI, DUGME_ANA, DUGME_SADE, IC_KUTU, IKINCIL, KUTU, YAZI } from './stil';

/** İlk bakışta görünen satır sayısı; kalanı Onay bekleyenler ve Yapılacaklar'da */
const ILK = 5;

const CIZGI = 'border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] first:border-t-0';
const Simge: React.FC<{ simge: React.ElementType }> = ({ simge: S }) => (
  <span className={`w-11 h-11 lg:w-12 lg:h-12 shrink-0 rounded-[13px] grid place-items-center ${IC_KUTU} text-[#D6484C] dark:text-[#F26B6F]`}><S className="w-5 h-5" /></span>
);

/**
 * Yapılacaklar'da cevabı beklenen satır. Seçeneğe basınca cevap nota yazılır ve satır gönderilir; not da yazılabilir.
 * Yazma Yapılacaklar sayfasındaki Gönder'in aynısı (`tablo.satir`), yalnız Kemal'in basışıyla.
 */
const Satir: React.FC<{ s: YapilacakSatiri; acik: boolean; onAc: () => void; onIslem: (s: YapilacakSatiri, d: SatirDegisikligi, ne: string) => void; onSatir: () => void }> = ({ s, acik, onAc, onIslem, onSatir }) => {
  const [not, setNot] = useState(s.comment || '');
  const adim = kemalAdimi(s);
  const { soru, secenekler } = secenekleriAyir(s.desc);
  const gonder = (comment: string, ne: string) => { const t = new Date(); onIslem(s, { comment: comment.slice(0, NOT_SINIRI), ...gonderDegisikligi(t, s) }, ne); };
  const ek = (s.medya?.length || 0) + (s.images?.length || 0);
  return (
    <li className={`py-4 first:pt-0 last:pb-0 ${CIZGI}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Simge simge={ClipboardList} />
        <div className="flex-1 min-w-0">
          <h3 className={`text-[15px] font-semibold leading-snug break-words ${YAZI}`}>{s.title}</h3>
          {!acik && (adim || soru) && <p className={`mt-0.5 text-[13px] leading-snug line-clamp-2 break-words ${IKINCIL}`}>{adim || soru}</p>}
        </div>
        <div className="flex gap-2 max-sm:w-full [&>button]:max-sm:flex-1">
          {yalnizAdimMi(s) && <button type="button" onClick={() => onIslem(s, durumDegisikligi(s, 'bitti', new Date()), 'Yaptım')} className={DUGME_ANA}>Yaptım</button>}
          <button type="button" aria-expanded={acik} onClick={onAc} className={acik || yalnizAdimMi(s) ? DUGME_SADE : DUGME_ANA}>{acik ? 'Kapat' : yalnizAdimMi(s) ? 'Not yaz' : 'Cevapla'}</button>
        </div>
      </div>
      {acik && (
        <div className="mt-3 sm:pl-[60px] lg:pl-16 space-y-2">
          {adim && <p className={`text-[14px] leading-relaxed break-words ${YAZI}`}>{adim}</p>}
          {soru && <p className={`text-[14px] leading-relaxed whitespace-pre-line break-words ${IKINCIL}`}>{soru}</p>}
          {secenekler.map(x => (
            <button key={x.no} type="button" onClick={() => gonder(secenekNotu(x, s.comment), x.metin)}
              className={`w-full min-h-12 px-4 py-2.5 rounded-[13px] text-left text-[14px] font-medium leading-snug break-words ${IC_KUTU} ${YAZI} hover:bg-[#E4DCCD] dark:hover:bg-[#3A3A3A] cursor-pointer`}>
              {x.metin}{x.onerilen && <span className={`block text-[13px] font-normal ${IKINCIL}`}>Önerimiz</span>}
            </button>
          ))}
          <div className="flex flex-wrap gap-2 items-end">
            <textarea value={not} onChange={e => setNot(e.target.value)} maxLength={NOT_SINIRI} rows={2} aria-label={`${s.title}: notun`} placeholder="Kendi cevabını yaz"
              className={`flex-1 min-w-[200px] px-4 py-3 rounded-[13px] text-[16px] lg:text-[14px] leading-snug resize-y border border-[#CFC5B4] dark:border-[#3A3A3A] bg-white dark:bg-[#1C1C1C] ${YAZI} placeholder:text-[#6A5E4C] dark:placeholder:text-[#B8B6B2] focus:outline-hidden focus:border-[#F26B6F]`} />
            <button type="button" disabled={!not.trim()} onClick={() => gonder(not.trim(), not.trim())} className={`${DUGME_ANA} max-sm:w-full`}>Gönder</button>
          </div>
          <button type="button" onClick={onSatir} className={`${BAGLANTI} my-0`}>{ek ? `Satırı aç · ${ek} ek` : 'Satırı aç'}</button>
        </div>
      )}
    </li>
  );
};

/**
 * Ana sayfanın en üstü (1 Ocak 2027, Kemal): onaylar ile Yapılacaklar'da cevabı beklenenler tek sırada, toplamı büyük
 * sayıyla. Sayı menüdeki rozetle aynı (`onay` toplamı + `senden`). Sayı yalnız değişince kıpırdar.
 */
export const SendenBeklenen: React.FC<{
  onay: Bildirim[]; senden: SendenOkumasi; toplam: number;
  onBildirim: (b: Bildirim) => void; onSatir: (kod: string) => void; onHepsi: (nereye: 'onay' | 'sendenbeklenen') => void; anahtarVar: boolean;
}> = ({ onay, senden, toplam, onBildirim, onSatir, onHepsi, anahtarVar }) => {
  const [acik, setAcik] = useState<string | null>(null);
  const [son, setSon] = useState<{ s: YapilacakSatiri; geri: SatirDegisikligi; ne: string } | null>(null);
  const { kayit, kayitHatasi } = useTablo();
  const ilkSayi = useRef(toplam);
  useEffect(() => { ilkSayi.current = toplam; }, [toplam]);
  const satirlar = senden.satirlar || [];
  const gorunen = satirlar.slice(0, Math.max(0, ILK - onay.length));
  const kalan = satirlar.length - gorunen.length;
  const bilinmiyor = !senden.satirlar && anahtarVar;
  const islem = (s: YapilacakSatiri, d: SatirDegisikligi, ne: string) => {
    setSon({ s, geri: tersi(s, d), ne });
    setAcik(null);
    tablo.satir(satirKimligi(s), d, true);
  };
  return (
    <section aria-label="Senden ne bekleniyor" className={`${KUTU} lg:!p-[30px] grid gap-4 lg:gap-8 lg:grid-cols-[150px_1fr] xl:grid-cols-[210px_1fr]`}>
      <div className="flex lg:block items-center gap-4">
        <div key={toplam} aria-live="polite" className={`text-[60px] lg:text-[92px] leading-[.95] font-semibold tracking-[-.05em] tabular-nums text-[#D6484C] dark:text-[#F26B6F] ${ilkSayi.current !== toplam ? 'sayi-degisti' : ''}`}>
          {bilinmiyor && !toplam ? '—' : toplam}
        </div>
        <h2 className={`text-[17px] lg:text-[19px] font-semibold leading-snug ${YAZI}`}>Senden ne bekleniyor</h2>
      </div>
      <div className="min-w-0">
        {(onay.length > 0 || gorunen.length > 0) && (
          <ul>
            {onay.map(b => (
              <li key={b.tur} className={`py-4 first:pt-0 last:pb-0 flex flex-wrap items-center gap-x-4 gap-y-3 ${CIZGI}`}>
                <Simge simge={Inbox} />
                <div className="flex-1 min-w-0">
                  <h3 className={`text-[15px] font-semibold leading-snug ${YAZI}`}>{b.baslik} · {b.sayi}</h3>
                  <p className={`mt-0.5 text-[13px] leading-snug line-clamp-2 break-words ${IKINCIL}`}>{b.ayrinti}</p>
                </div>
                <button type="button" onClick={() => onBildirim(b)} className={`${DUGME_ANA} max-sm:w-full`}>Aç</button>
              </li>
            ))}
            {gorunen.map(s => { const k = satirKimligi(s); return <Satir key={k} s={s} acik={acik === k} onAc={() => setAcik(a => (a === k ? null : k))} onIslem={islem} onSatir={() => onSatir(s.code)} />; })}
          </ul>
        )}
        {kalan > 0 && <button type="button" onClick={() => onHepsi('sendenbeklenen')} className={`${DUGME_SADE} mt-4 w-full`}>{kalan} satır daha</button>}
        {!toplam && !bilinmiyor && anahtarVar && <p className={`text-[17px] leading-relaxed ${IKINCIL}`}>Şu an senden beklenen bir şey yok.</p>}
        {(bilinmiyor || senden.eski) && <p className={`text-[13px] leading-relaxed ${IKINCIL} ${toplam ? 'mt-4' : ''}`}>{senden.neden}</p>}
        {!anahtarVar && <p className={`text-[13px] leading-relaxed ${IKINCIL} ${toplam ? 'mt-4' : ''}`}>Bu tarayıcıda Ajans bağlantısı yok; işler, oyunlar ve ajanlar okunamıyor. Ajans → Ajans bağlantısı'ndan bir kez girilir.</p>}
        {son && (
          <div role="status" className={`mt-4 flex flex-wrap items-center gap-x-4 rounded-[13px] px-4 py-1 text-[13px] ${IC_KUTU} ${YAZI}`}>
            <span className="flex-1 min-w-0 py-2 break-words line-clamp-2">{kayit === 'hata' ? `Gönderilemedi: ${kayitHatasi}. Cevabın bu tarayıcıda duruyor.` : `${kayit === 'kaydedildi' ? 'Gönderildi' : 'Gönderiliyor'}: ${son.s.title} · ${son.ne}`}</span>
            {kayit === 'hata' && <button type="button" onClick={() => void tablo.yaz()} className="min-h-11 font-semibold cursor-pointer">Yeniden dene</button>}
            <button type="button" onClick={() => { tablo.satir(satirKimligi(son.s), son.geri, true); setSon(null); }} className="min-h-11 font-semibold cursor-pointer">Geri al</button>
          </div>
        )}
      </div>
    </section>
  );
};
