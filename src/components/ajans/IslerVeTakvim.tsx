import React from 'react';
import type { Item } from '../../types';
import { GomuluSayfa, SayfaBasi } from '../kabuk/SayfaBasi';
import { SayfaRayi } from '../SayfaRayi';
import { KimdeNeVar } from './KimdeNeVar';
import { YapilacakEkle } from './YapilacakEkle';
import { HaftalikOzet } from './HaftalikOzet';
import { SendenBeklenenler } from './SendenBeklenenler';
import { OzelGunler } from './OzelGunler';
import { Yapilacaklar } from './yapilacaklar/Yapilacaklar';

/**
 * Ajans → İşler ve takvim (2 Kasım, yol haritası 3. adım; Kemal'in yerleşimi).
 * Üç bölüm: Kimde ne var · Takvim · Yol haritası. Takvim ve Yol haritası
 * Durum'dan buraya taşındı; çizimleri değişmedi.
 * 7. adım (2 Kasım): Kimde ne var'ın üstünde "Yapılacak ekle".
 * 3 Kasım: pazartesileri en üstte "Bu hafta" özeti (`HaftalikOzet`).
 * 3 Aralık: "Senden beklenenler" sekmesi; Ana sayfa kutusunun "Tümünü gör"ü buraya açılır.
 * 22 Aralık: ilk sekme ve açılış "Yapılacaklar" (Kemal'in tablosu artık burada). Öbür sekmeler Kemal onaylayınca
 * ayrı PR'la sadeleşir.
 * 8 Aralık: "Özel günler" sekmesi (ortak liste `public/ozel-gunler.json`).
 */
export type IslerSekmesi = 'yapilacaklar' | 'kimde' | 'sende' | 'takvim' | 'ozelgunler' | 'yolharitasi';

interface Props {
  items: Item[];
  sekme: IslerSekmesi;
  onSekme: (s: IslerSekmesi) => void;
  /** Yapılacaklar'da açılacak satırın kodu */
  satir?: string | null;
  onSatirAcildi?: () => void;
  /** Yapılacaklar'ı o satırla açar (Kimde ne var'dan) */
  onSatirAc: (kod: string) => void;
  takvim: React.ReactNode;
  yolHaritasi: React.ReactNode;
  onAjans: () => void;
}

const BOLUMLER = [
  { id: 'yapilacaklar', label: 'Yapılacaklar' },
  { id: 'kimde', label: 'Kimde ne var' },
  { id: 'sende', label: 'Senden beklenenler' },
  { id: 'takvim', label: 'Takvim' },
  { id: 'ozelgunler', label: 'Özel günler' },
  { id: 'yolharitasi', label: 'Yol haritası' }
];

export const IslerVeTakvim: React.FC<Props> = ({ items, sekme, onSekme, satir, onSatirAcildi, onSatirAc, takvim, yolHaritasi, onAjans }) => (
  <div className="space-y-5 animate-in fade-in duration-300">
    <SayfaBasi baslik="İşler ve takvim" />
    <HaftalikOzet />
    <SayfaRayi baslik="İşler ve takvim" bolumler={BOLUMLER} aktifId={sekme} onSec={id => onSekme(id as IslerSekmesi)} />
    {sekme === 'yapilacaklar' && <Yapilacaklar items={items} onAjans={onAjans} satir={satir} onSatirAcildi={onSatirAcildi} onKimde={() => onSekme('kimde')} />}
    {sekme === 'kimde' && <><YapilacakEkle /><KimdeNeVar items={items} onAjans={onAjans} onSatir={onSatirAc} onSende={() => onSekme('sende')} /></>}
    {sekme === 'sende' && <SendenBeklenenler onAjans={onAjans} />}
    {sekme === 'ozelgunler' && <OzelGunler />}
    <GomuluSayfa.Provider value={true}>
      {sekme === 'takvim' && takvim}
      {sekme === 'yolharitasi' && yolHaritasi}
    </GomuluSayfa.Provider>
  </div>
);

export default IslerVeTakvim;
