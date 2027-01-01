import React, { createContext, useContext } from 'react';

/**
 * Bir sayfa başka bir sayfanın sekmesi olarak çiziliyorsa (7 Ekim: Fanzin
 * Yazı'da, Takvim ve Yol haritası Durum'da, Galeri Markalar'da) kendi büyük
 * başlığını ve sayfa rayını çizmez; düğmeleri kalır.
 */
export const GomuluSayfa = createContext(false);
export const useGomulu = () => useContext(GomuluSayfa);

/**
 * Sade sayfa başı (1 Ekim, K-2; Kemal: "başlıklar menüdeki adlarla aynı
 * olsun"). Tek satır: solda menüdeki ad, sağda o sayfanın düğmeleri.
 * Ad 1 Ocak 2027'den beri her ekranda yalnız üst çubukta yazar (başlık iki kez
 * görünüyordu); burada sayfanın düğmeleri kalır. Düğme yoksa yer kaplamaz.
 */
export const SayfaBasi: React.FC<{ baslik: string; children?: React.ReactNode; className?: string; yalnizMasada?: boolean }> = ({ children, className = '', yalnizMasada }) => {
  const gomulu = useGomulu();
  if (!children) return null;
  return (
    <div className={`${yalnizMasada ? 'hidden lg:flex' : 'flex'} flex-wrap items-center gap-2 ${className}`}>
      <div className={`flex flex-wrap items-center gap-1.5 ${gomulu ? '' : 'lg:ml-auto'}`}>{children}</div>
    </div>
  );
};

export default SayfaBasi;
