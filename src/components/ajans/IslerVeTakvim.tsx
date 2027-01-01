import React, { useEffect } from 'react';
import type { Item } from '../../types';
import { GomuluSayfa, SayfaBasi } from '../kabuk/SayfaBasi';
import { SayfaRayi } from '../SayfaRayi';
import { KimdeNeVar } from './KimdeNeVar';
import { EskiYolIsleri, useEskiYolIsleri } from './EskiYolIsleri';
import { OzelGunler } from './OzelGunler';
import { Yapilacaklar } from './yapilacaklar/Yapilacaklar';

/**
 * Ajans → İşler ve takvim (2 Kasım, yol haritası 3. adım; Kemal'in yerleşimi).
 * Takvim Durum'dan buraya taşındı; çizimi değişmedi.
 * 22 Aralık: ilk sekme ve açılış "Yapılacaklar" (Kemal'in tablosu artık burada). "Senden beklenenler" sekmesi kalktı;
 * 1 Ocak 2027: Kemal'den beklenen satırlar Onay bekleyenler'de; Yapılacaklar ajansın işlerini gösterir.
 * 23 Aralık (Kemal): Yapılacaklar'ı tekrar eden "Yapılacak ekle" ve pazartesi "Bu hafta" özeti kalktı; yeni iş
 * Yapılacaklar → "Yeni satır ekle". Yol haritası sekmesi de kalktı; yalnız alınmamış eski iş varken `EskiYolIsleri`.
 * 8 Aralık: "Özel günler" sekmesi (ortak liste `public/ozel-gunler.json`).
 */
export type IslerSekmesi = 'yapilacaklar' | 'kimde' | 'takvim' | 'ozelgunler' | 'yolharitasi';

interface Props {
  items: Item[];
  sekme: IslerSekmesi;
  onSekme: (s: IslerSekmesi) => void;
  /** Yapılacaklar'da açılacak satırın kodu */
  satir?: string | null;
  onSatirAcildi?: () => void;
  /** Onay bekleyenler → Senden beklenen */
  onBekliyor: () => void;
  /** Yapılacaklar'ı o satırla açar (Kimde ne var'dan) */
  onSatirAc: (kod: string) => void;
  takvim: React.ReactNode;
  onAjans: () => void;
}

const BOLUMLER = [
  { id: 'yapilacaklar', label: 'Yapılacaklar' },
  { id: 'kimde', label: 'Kimde ne var' },
  { id: 'takvim', label: 'Takvim' },
  { id: 'ozelgunler', label: 'Özel günler' }
];

export const IslerVeTakvim: React.FC<Props> = ({ items, sekme, onSekme, satir, onSatirAcildi, onBekliyor, onSatirAc, takvim, onAjans }) => {
  const eski = useEskiYolIsleri(items);
  const bolumler = eski.sekmeVar ? [...BOLUMLER, { id: 'yolharitasi', label: 'Yol haritası' }] : BOLUMLER;
  // İş kalmayınca sekme yok; eski adresle gelen Yapılacaklar'ı görür
  const bosSekme = sekme === 'yolharitasi' && !eski.sekmeVar && !eski.okunuyor;
  useEffect(() => { if (bosSekme) onSekme('yapilacaklar'); }, [bosSekme]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <SayfaBasi baslik="İşler ve takvim" />
      <SayfaRayi baslik="İşler ve takvim" bolumler={bolumler} aktifId={sekme} onSec={id => onSekme(id as IslerSekmesi)} />
      {sekme === 'yapilacaklar' && <Yapilacaklar onAjans={onAjans} satir={satir} onSatirAcildi={onSatirAcildi} onOnay={onBekliyor} onKimde={() => onSekme('kimde')} />}
      {sekme === 'kimde' && <KimdeNeVar items={items} onAjans={onAjans} onSatir={onSatirAc} onSende={onBekliyor} />}
      {sekme === 'ozelgunler' && <OzelGunler />}
      {sekme === 'yolharitasi' && eski.sekmeVar && <EskiYolIsleri eski={eski} onAlindi={() => onSekme('yapilacaklar')} onAjans={onAjans} />}
      <GomuluSayfa.Provider value={true}>
        {sekme === 'takvim' && takvim}
      </GomuluSayfa.Provider>
    </div>
  );
};

export default IslerVeTakvim;
