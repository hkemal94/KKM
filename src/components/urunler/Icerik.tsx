import React from 'react';
import { GomuluSayfa } from '../kabuk/SayfaBasi';
import { SekmeCipleri } from './SekmeCipleri';
import { IcerikVideo } from './IcerikVideo';
import { IcerikProfiller } from './IcerikProfiller';
import { SosyalKilavuzBaglantisi } from './SosyalKilavuzBaglantisi';

/**
 * Ürünler → İçerik (2 Kasım, yol haritası 6. adım; Kemal: "tek içerik ekranı
 * çok önemli", "Fanzin İçerik'e"). İçeriğin onayı Ajans → Onay bekleyenler'de.
 * 12 Kasım (Kemal): Profiller ilk sekme (profil → kanallar → aşama panosu).
 * 2 Aralık (KKM gezisi not 21, 2. adım; Kemal: "Kitap da İçerik'e"):
 * Profiller · Sosyal medya · Video · Yazı işleri. Yazı işleri içinde Blog,
 * Fanzin ve Kitap; Kitap Evren'den buraya taşındı (sayfanın içi aynı).
 * 28 Aralık (Kemal): "Paylaşıma hazır" listesi Profiller'den çıkıp kendi sekmesi oldu.
 * Sekme değeri alt sekmeyi de taşır: 'blog' | 'fanzin' | 'kitap' = Yazı işleri.
 */
export type IcerikSekmesi = 'profiller' | 'hazir' | 'sosyal' | 'video' | 'blog' | 'fanzin' | 'kitap';
type UstSekme = 'profiller' | 'hazir' | 'sosyal' | 'video' | 'yazi';
type YaziSekmesi = 'blog' | 'fanzin' | 'kitap';

const SEKMELER: Array<{ id: UstSekme; ad: string }> = [
  { id: 'profiller', ad: 'Profiller' },
  { id: 'hazir', ad: 'Paylaşıma hazır' },
  { id: 'sosyal', ad: 'Sosyal medya' },
  { id: 'video', ad: 'Video' },
  { id: 'yazi', ad: 'Yazı işleri' }
];
const YAZI_SEKMELERI: Array<{ id: YaziSekmesi; ad: string }> = [
  { id: 'blog', ad: 'Blog' },
  { id: 'fanzin', ad: 'Fanzin' },
  { id: 'kitap', ad: 'Kitap' }
];
const yaziSekmesiMi = (s: IcerikSekmesi): s is YaziSekmesi => s === 'blog' || s === 'fanzin' || s === 'kitap';

export default function Icerik({ sekme, onSekme, sosyal, blog, fanzin, kitap, onAjans, onZamanlayici, istek, onIstekAcildi }: {
  sekme: IcerikSekmesi;
  onSekme: (s: IcerikSekmesi) => void;
  sosyal: React.ReactNode;
  blog: React.ReactNode;
  fanzin: React.ReactNode;
  kitap: React.ReactNode;
  /** Ajans bağlantısı (GitHub anahtarı orada girilir) */
  onAjans: () => void;
  /** Ajanlar ve otomasyonlar → Zamanlayıcı (haftalık taslak günleri) */
  onZamanlayici?: () => void;
  /** Paylaşıma hazır'da kartı açılacak içerik (Takvim'den) */
  istek?: string | null;
  onIstekAcildi?: () => void;
}) {
  const ust: UstSekme = yaziSekmesiMi(sekme) ? 'yazi' : sekme;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <SekmeCipleri etiket="İçerik" sekmeler={SEKMELER} aktif={ust} onSec={s => onSekme(s === 'yazi' ? 'blog' : s)} />
      {ust === 'yazi' && <SekmeCipleri etiket="Yazı işleri" sekmeler={YAZI_SEKMELERI} aktif={sekme as YaziSekmesi} onSec={onSekme} />}
      {sekme === 'sosyal' && <SosyalKilavuzBaglantisi />}
      {(sekme === 'profiller' || sekme === 'hazir') && <><IcerikProfiller hazir={sekme === 'hazir'} onHazir={() => onSekme('hazir')} onProfiller={() => onSekme('profiller')}
        onAjans={onAjans} onZamanlayici={onZamanlayici} istek={istek} onIstekAcildi={onIstekAcildi} /><SosyalKilavuzBaglantisi /></>}
      {sekme === 'sosyal' && sosyal}
      {sekme === 'blog' && blog}
      {sekme === 'fanzin' && <GomuluSayfa.Provider value={true}>{fanzin}</GomuluSayfa.Provider>}
      {sekme === 'kitap' && <GomuluSayfa.Provider value={true}>{kitap}</GomuluSayfa.Provider>}
      {sekme === 'video' && <IcerikVideo onAjans={onAjans} />}
    </div>
  );
}
