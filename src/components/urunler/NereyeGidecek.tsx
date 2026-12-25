import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PLATFORM_ADI, type Icerik, type Profil } from '../../lib/icerikProfilleri';
import { nereyeGidecek, type HedefSatiri } from '../../lib/nereyeGidecek';
import { IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Gönderi kartında "Nereye gidecek" (26 Aralık, Kemal): eşleme tablosuna göre mecra, hesap, araç, ölçü.
 * Yalnız gösterir; paylaşmaz, zamanlamaz, kayda yazmaz. Paylaşılmış gönderide çıkmaz.
 */
const UYARI = 'font-semibold text-[#B23A40] dark:text-[#F5B3B5]';
const sayi = (n: number) => n.toLocaleString('tr-TR');

/** Açılır yerdeki satır: ölçünün eki, yazı ve zamanlama sınırı */
const ayrinti = (h: HedefSatiri, yazisiz: boolean): string => {
  const m = h.mecra;
  if (!h.acik) return m.not || 'Hesap henüz açılmadı.';
  const metin = yazisiz ? '' : h.metinSiniri ? `yazı en çok ${sayi(h.metinSiniri)} harf` : 'yazı sınırı doğrulanmadı';
  return [h.olcu?.ek, !yazisiz && m.baslik && `başlık en çok ${m.baslik} harf`, metin, !yazisiz && m.etiket && `en çok ${m.etiket} etiket`,
    `zamanlama: ${m.zamanlama || 'gün sınırı bilinmiyor'}`].filter(Boolean).join(' · ') + (m.not ? `. ${m.not}` : '');
};

export const NereyeGidecek: React.FC<{ icerik: Icerik; profiller: Profil[] }> = ({ icerik, profiller }) => {
  const n = useMemo(() => nereyeGidecek(icerik, profiller), [icerik, profiller]);
  const [acik, setAcik] = useState(false);
  if (!n || icerik.asama === 'paylasildi') return null;
  const kayit = n.kayittaFarkli?.map(k => PLATFORM_ADI[k] ?? k).join(', ');
  const bos = n.hedefler.length === 0;
  return (
    <section aria-label="Nereye gidecek" className={`rounded-lg border border-[#E4DCCD] dark:border-[#3A3A3A] px-2.5 pt-2 ${bos ? 'pb-2' : ''} text-[12px] leading-snug space-y-1`}>
      <div className="flex flex-wrap items-center gap-x-2">
        <h4 className={`font-semibold ${YAZI}`}>Nereye gidecek</h4>
        {kayit && <span title={`Kayıtta: ${kayit}`} className={`px-1.5 rounded-full border border-[#CFC5B4] dark:border-[#525252] text-[11px] ${IKINCIL}`}>kayıtta farklı</span>}
      </div>
      {bos ? (
        <p className={IKINCIL}>Bu tür bu profilden paylaşılmıyor.{kayit && ` Kayıtta seçili: ${kayit}.`}</p>
      ) : (<>
        <ul className="space-y-1">
          {n.hedefler.map(h => (
            <li key={h.platform} className="break-words">
              <p className={`${IKINCIL} ${h.acik ? '' : 'opacity-75'}`}>
                <b className={`font-semibold ${h.acik ? YAZI : ''}`}>{PLATFORM_ADI[h.platform]}</b> {h.hesap}{!h.acik && ' · henüz yok'}
              </p>
              {h.acik && <p className={IKINCIL}>{[h.mecra.arac, h.olcu?.kisa].filter(Boolean).join(' · ')}{h.olcu?.ayriBoy && <> · <span className={`font-semibold ${YAZI}`}>ayrı boy gerekir</span></>}</p>}
              {h.uyarilar.map(u => <p key={u} className={UYARI}>{u}</p>)}
              {acik && <p className={IKINCIL}>{ayrinti(h, n.yazisiz)}</p>}
            </li>
          ))}
        </ul>
        <p className={IKINCIL}><b className="font-semibold">Reklam:</b> {n.reklam}</p>
        {acik && n.not && <p className={IKINCIL}>{n.not}</p>}
        {acik && kayit && <p className={IKINCIL}>Kayıtta seçili: {kayit}. Liste tablodan gelir, kayıt değişmedi.</p>}
        <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`min-h-11 lg:min-h-8 pr-3 inline-flex items-center gap-1 font-semibold cursor-pointer ${YAZI}`}>
          {acik ? 'Kısalt' : 'Sınırlar'} <ChevronDown className={`w-3.5 h-3.5 ${acik ? 'rotate-180' : ''}`} />
        </button>
      </>)}
    </section>
  );
};
