import React from 'react';
import { hakAltYazisi, hakSatirlari } from '../../lib/haklar';
import type { IsDosyasi } from '../../lib/isler';
import { ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Hak ve limit (22 Aralık, Kemal): her araç tek satır; kalan hak, yenilenme, son güncelleme. Bilinmeyen "veri yok", 7
 * günden eski "eski, güncellenmeli", biten üstte. Yalnız okur: ajans iş dosyasına yazar (`lib/haklar.ts`).
 */
const KIRMIZI = 'text-[#C23B40] dark:text-[#F26B6F]';

export const HakVeLimit: React.FC<{ dosya: IsDosyasi | null | undefined; hata?: string | null }> = ({ dosya, hata }) => (
  <section aria-label="Hak ve limit" className={`${KART} overflow-hidden`}>
    <h2 className={`px-4 pt-3 pb-1.5 ${ETIKET}`}>Hak ve limit</h2>
    {dosya === undefined ? <p className={`px-4 pb-3 text-[13px] ${IKINCIL}`}>{hata ? `Okunamadı (${hata}).` : 'Okunuyor…'}</p> : (
      <ul className="lg:grid lg:grid-cols-2">
        {hakSatirlari(dosya?.haklar ?? [], dosya?.limit?.uyari).map(a => {
          const alt = hakAltYazisi(a), bitti = a.uyarilar.length > 0;
          return (
            <li key={a.arac} className={`min-h-12 px-4 py-1.5 flex items-center gap-3 border-t border-[#E4DCCD] dark:border-[#3A3A3A] ${bitti ? 'bg-[#F26B6F]/10' : ''}`}>
              <div className="flex-1 min-w-0 text-[12px] leading-snug break-words">
                <p className={`text-[14px] font-semibold ${YAZI}`}>{a.arac}</p>
                {bitti ? a.uyarilar.map(u => <p key={u} className={IKINCIL}>{u}</p>) : alt && <p className={IKINCIL}>{alt}</p>}
                {!bitti && a.eski && <p className={`font-semibold ${KIRMIZI}`}>eski, güncellenmeli</p>}
              </div>
              <span className={`max-w-[45%] text-right text-[14px] leading-snug break-words ${bitti ? `font-bold ${KIRMIZI}` : a.kalan && !a.eski ? `font-semibold ${YAZI}` : IKINCIL}`}>{bitti ? 'bitti' : a.kalan ?? 'veri yok'}</span>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);
