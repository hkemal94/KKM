import React from 'react';
import { BAGLANTI, KUTU, KUTU_BASLIK } from './stil';

/** Ana sayfanın kutusu: başlık, sağında isteğe bağlı tek bağlantı */
export const Kutu: React.FC<{ baslik: string; git?: () => void; gitAdi?: string; yan?: React.ReactNode; className?: string; children: React.ReactNode }> = ({ baslik, git, gitAdi, yan, className = '', children }) => (
  <section className={`${KUTU} ${className}`}>
    <div className="flex items-baseline gap-3 mb-4">
      <h2 className={KUTU_BASLIK}>{baslik}</h2>
      {yan}
      {git && <button type="button" onClick={git} className={BAGLANTI}>{gitAdi}</button>}
    </div>
    {children}
  </section>
);
