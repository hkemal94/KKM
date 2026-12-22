import React, { useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { BOLUM_ADLARI, kolunSatiri, NOT_SINIRI, sonHareketler, yeniSatir, type GenelNot, type YapilacakSatiri } from '../../../lib/yapilacaklar';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../../anasayfa/stil';
import { tablo } from './tablo';
import { ALAN, SECIM } from './stil';

/** Açılır kutu: telefonda kapalı, geniş ekranda açık gelir */
const Kutu: React.FC<{ baslik: string; simge?: React.ReactNode; acik: boolean; children: React.ReactNode }> = ({ baslik, simge, acik, children }) => (
  <details open={acik} className={`${KART} px-3.5 xl:px-4 min-w-0 open:col-span-2 xl:open:col-span-1 group`}>
    <summary className={`min-h-11 flex items-center gap-2 cursor-pointer text-[13px] font-semibold ${YAZI} list-none [&::-webkit-details-marker]:hidden`}>
      {simge}<span className="flex-1 min-w-0">{baslik}</span><Plus className={`w-4 h-4 shrink-0 transition-transform group-open:rotate-45 ${IKINCIL}`} aria-hidden />
    </summary>
    <div className="pb-3.5">{children}</div>
  </details>
);

const NotSatiri: React.FC<{ not: GenelNot; children?: React.ReactNode }> = ({ not, children }) => (
  <li className={`mt-2 pt-2 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] text-[12.5px] lg:text-[12px] whitespace-pre-wrap break-words ${YAZI}`}>
    {not.text}{not.when && <span className={`block text-[11px] ${IKINCIL}`}>{not.when}</span>}
    {children}
  </li>
);

/** Kol ve Kems'in son yazdıkları; altında Kol'un okuduğu genel notlar (`okunan`) */
export const SonHareketler: React.FC<{ satirlar: YapilacakSatiri[]; okunan: GenelNot[]; acik: boolean }> = ({ satirlar, okunan, acik }) => {
  const l = sonHareketler(satirlar);
  return (
    <Kutu baslik="Son hareketler" simge={<Clock className={`w-4 h-4 shrink-0 ${IKINCIL}`} aria-hidden />} acik={acik}>
      <p className={`text-[12px] ${IKINCIL}`}>{l.length ? "Gönderdiklerinle ilgili Kol ve Kems'in yaptıkları." : 'Henüz bir hareket yok.'}</p>
      <ul>
        {l.map((h, i) => (
          <li key={i} className={`mt-2 pt-2 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] text-[12.5px] lg:text-[12px] leading-snug break-words ${YAZI}`}>
            <b className="font-semibold">{h.who} · {h.code}</b> {h.text}
            <span className={`block text-[11px] ${IKINCIL}`}>{[h.title, h.when].filter(Boolean).join(' · ')}</span>
          </li>
        ))}
      </ul>
      {okunan.length > 0 && (
        <>
          <h3 className={`mt-4 text-[13px] font-semibold ${YAZI}`}>Okunan notların</h3>
          <ul>
            {okunan.map(n => <NotSatiri key={n.id} not={n} />)}
          </ul>
        </>
      )}
    </Kutu>
  );
};

/** Okunmamış genel notlar; okunan Son hareketler'e geçer */
export const GenelNotlar: React.FC<{ notlar: GenelNot[]; acik: boolean; kol: boolean }> = ({ notlar, acik, kol }) => {
  const [metin, setMetin] = useState('');
  return (
    <Kutu baslik="Kol'a genel not" acik={acik}>
      {!kol && (
        <>
          <p className={`text-[12px] ${IKINCIL}`}>"Şunu yapmadık", "şu yanlış" gibi listede satırı olmayan şeyleri buraya yaz. Kol okuyup gerekirse yeni satıra çevirir.</p>
          <textarea rows={3} value={metin} maxLength={NOT_SINIRI} onChange={e => setMetin(e.target.value)} placeholder="Notunu yaz…" aria-label="Kol'a genel not" className={`${ALAN} mt-2 py-2 block`} />
          <button type="button" disabled={!metin.trim()} onClick={() => { tablo.notEkle(metin.trim()); setMetin(''); }} className={`${DUGME_LAC} mt-2 lg:min-h-9`}>Notu bırak</button>
        </>
      )}
      <ul>
        {notlar.map(n => (
          <NotSatiri key={n.id} not={n}>
            {kol && <button type="button" onClick={() => tablo.notOkundu(n.id)} className={`${DUGME_BOS} mt-1.5 lg:min-h-9`}>Okundu</button>}
          </NotSatiri>
        ))}
      </ul>
    </Kutu>
  );
};

/** Yeni satır: bölüm, başlık, not; kod kendiliğinden sıradaki numara. Kol açınca notu açıklamaya girer. */
export const YeniSatirFormu: React.FC<{ bolum: string; kol: boolean; onKapat: () => void; onEklendi: (s?: YapilacakSatiri) => void }> = ({ bolum: ilk, kol, onKapat, onEklendi }) => {
  const [bolum, setBolum] = useState(ilk);
  const [baslik, setBaslik] = useState('');
  const [not, setNot] = useState('');
  const ekle = () => {
    const simdi = new Date();
    const s = yeniSatir(bolum, baslik, not, simdi);
    onEklendi(tablo.satirEkle([kol ? kolunSatiri(s, simdi) : s])[0]);
  };
  return (
    <form className={`${KART} p-4 space-y-2`} onSubmit={e => { e.preventDefault(); if (bolum && baslik.trim()) ekle(); }}>
      <p className={`text-[13px] font-semibold ${YAZI}`}>Yeni satır</p>
      <select value={bolum} onChange={e => setBolum(e.target.value)} aria-label="Bölüm" className={SECIM}>
        <option value="">Bölüm seç…</option>
        {Object.entries(BOLUM_ADLARI).map(([k, ad]) => <option key={k} value={k}>{k} · {ad}</option>)}
      </select>
      <input value={baslik} onChange={e => setBaslik(e.target.value)} maxLength={300} placeholder="Başlık" aria-label="Başlık" className={ALAN} />
      <textarea rows={2} value={not} maxLength={NOT_SINIRI} onChange={e => setNot(e.target.value)} placeholder={kol ? 'Açıklama (istersen)' : 'Not (istersen)'} aria-label={kol ? 'Açıklama' : 'Not'} className={`${ALAN} py-2 block`} />
      <div className="flex gap-1.5">
        <button type="submit" disabled={!bolum || !baslik.trim()} className={`${DUGME_LAC} lg:min-h-9 px-4`}><Plus className="w-3.5 h-3.5" /> Ekle</button>
        <button type="button" onClick={onKapat} className={`${DUGME_BOS} lg:min-h-9`}>Vazgeç</button>
      </div>
    </form>
  );
};
