import React from 'react';
import type { Item } from '../../types';
import { GomuluSayfa, SayfaBasi } from '../kabuk/SayfaBasi';
import { SayfaRayi } from '../SayfaRayi';
import { KimdeNeVar } from './KimdeNeVar';
import { OzelGunler } from './OzelGunler';
import { Yapilacaklar } from './yapilacaklar/Yapilacaklar';

/**
 * Ajans → İşler ve takvim (2 Kasım, yol haritası 3. adım; Kemal'in yerleşimi).
 * Üç bölüm: Kimde ne var · Takvim · Yol haritası. Takvim ve Yol haritası
 * Durum'dan buraya taşındı; çizimleri değişmedi.
 * 22 Aralık: ilk sekme ve açılış "Yapılacaklar" (Kemal'in tablosu artık burada). "Senden beklenenler" sekmesi kalktı;
 * tek yeri Yapılacaklar'daki "Senden bekliyor".
 * 23 Aralık (Kemal): Yapılacaklar'ı tekrar eden "Yapılacak ekle" ve pazartesi "Bu hafta" özeti kalktı; yeni iş
 * Yapılacaklar → "Yeni satır ekle".
 * 8 Aralık: "Özel günler" sekmesi (ortak liste `public/ozel-gunler.json`).
 */
export type IslerSekmesi = 'yapilacaklar' | 'kimde' | 'takvim' | 'ozelgunler' | 'yolharitasi';

interface Props {
  items: Item[];
  sekme: IslerSekmesi;
  onSekme: (s: IslerSekmesi) => void;
  /** Yapılacaklar'da açılacak satırın kodu */
  satir?: string | null;
  /** Yapılacaklar "Senden bekliyor" grubuyla açılsın */
  bekliyor?: boolean;
  onSatirAcildi?: () => void;
  onBekliyor: () => void;
  /** Yapılacaklar'ı o satırla açar (Kimde ne var'dan) */
  onSatirAc: (kod: string) => void;
  takvim: React.ReactNode;
  yolHaritasi: React.ReactNode;
  onAjans: () => void;
}

const BOLUMLER = [
  { id: 'yapilacaklar', label: 'Yapılacaklar' },
  { id: 'kimde', label: 'Kimde ne var' },
  { id: 'takvim', label: 'Takvim' },
  { id: 'ozelgunler', label: 'Özel günler' },
  { id: 'yolharitasi', label: 'Yol haritası' }
];

export const IslerVeTakvim: React.FC<Props> = ({ items, sekme, onSekme, satir, bekliyor, onSatirAcildi, onBekliyor, onSatirAc, takvim, yolHaritasi, onAjans }) => (
  <div className="space-y-5 animate-in fade-in duration-300">
    <SayfaBasi baslik="İşler ve takvim" />
    <SayfaRayi baslik="İşler ve takvim" bolumler={BOLUMLER} aktifId={sekme} onSec={id => onSekme(id as IslerSekmesi)} />
    {sekme === 'yapilacaklar' && <Yapilacaklar items={items} onAjans={onAjans} satir={satir} bekliyor={bekliyor} onSatirAcildi={onSatirAcildi} onKimde={() => onSekme('kimde')} />}
    {sekme === 'kimde' && <KimdeNeVar items={items} onAjans={onAjans} onSatir={onSatirAc} onSende={onBekliyor} />}
    {sekme === 'ozelgunler' && <OzelGunler />}
    <GomuluSayfa.Provider value={true}>
      {sekme === 'takvim' && takvim}
      {sekme === 'yolharitasi' && yolHaritasi}
    </GomuluSayfa.Provider>
  </div>
);

export default IslerVeTakvim;
