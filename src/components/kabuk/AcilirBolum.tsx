import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Açılır bölüm (1 Aralık, Kemal: "Bu listenin uzaması hoşuma gitmiyor, genel
 * olarak bunu açılır kapanır yap"). Kısa bir başlık ("Tüm yedekler (4)",
 * "Ayrıntılar"); basınca içi açılır, yine basınca kapanır. Varsayılan kapalı.
 * Açık / kapalı yalnız ekranda durur, hiçbir kayda yazılmaz.
 *
 * Asıl düğmeler bunun içine konmaz; yalnız uzayan listeler ve açıklamalar.
 */
export const AcilirBolum: React.FC<{
  baslik: React.ReactNode;
  /** Başlık satırının ek sınıfı (ör. üst boşluk) */
  className?: string;
  /** İçeriğin sarmalayıcısının sınıfı */
  icSinifi?: string;
  children: React.ReactNode;
}> = ({ baslik, className = '', icSinifi = '', children }) => {
  const [acik, setAcik] = useState(false);
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setAcik(a => !a)}
        aria-expanded={acik}
        className="min-h-8 inline-flex items-center gap-1 text-[12px] font-semibold text-[#6A5E4C] dark:text-[#A6B0C9] hover:text-[#F26B6F] dark:hover:text-[#F26B6F] cursor-pointer"
      >
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${acik ? '' : '-rotate-90'}`} />
        {baslik}
      </button>
      {acik && <div className={icSinifi}>{children}</div>}
    </div>
  );
};

export default AcilirBolum;
