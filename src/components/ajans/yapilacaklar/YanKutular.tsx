import React, { useEffect, useRef, useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { BOLUM_ADLARI, kolunSatiri, NOT_SINIRI, sonHareketler, ustlenenAdi, yeniSatir, type GenelNot, type YapilacakSatiri } from '../../../lib/yapilacaklar';
import { DUGME_BOS, DUGME_LAC, KART, YAZI } from '../../anasayfa/stil';
import { tablo } from './tablo';
import { ALAN, SECIM } from './stil';

/** Yazılıp bırakılmamış genel not: sekme ya da sayfa değişince kaybolmasın */
let yarimNot = '';

/** Yalnız okunmamış genel notlar; okunan saat simgeli kutuya geçer */
export const GenelNotlar: React.FC<{ notlar: GenelNot[]; kol: boolean }> = ({ notlar, kol }) => {
  const [metin, setMetin] = useState(yarimNot);
  const yaz = (m: string) => { yarimNot = m; setMetin(m); };
  return (
    <div className="yt-kutu yt-notkutusu">
      <h3>Kol'a genel not</h3>
      {!kol && (
        <>
          <p>"Şunu yapmadık", "şu yanlış" gibi listede satırı olmayan şeyleri buraya yaz. Kol okuyup gerekirse yeni satıra çevirir.</p>
          <textarea rows={4} value={metin} maxLength={NOT_SINIRI} onChange={e => yaz(e.target.value)} placeholder="Notunu yaz…" aria-label="Kol'a genel not" className="yt-yazi" />
          <button type="button" onClick={() => { if (metin.trim()) { tablo.notEkle(metin.trim()); yaz(''); } }} className="yt-birak">Notu bırak</button>
        </>
      )}
      <div className="yt-notlar">
        {notlar.map(n => (
          <div key={n.id} className="yt-not">
            {n.text}<small>{n.when}</small>
            {kol && <button type="button" onClick={() => tablo.notOkundu(n.id)} className="yt-dugme mt-1">Okundu</button>}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Tek satırlık kapalı kutu (saat + sayı): Kol ve Kems'in son yazdıkları, altında okunan genel notlar */
export const HareketKutusu: React.FC<{ satirlar: YapilacakSatiri[]; okunan: GenelNot[] }> = ({ satirlar, okunan }) => {
  const l = sonHareketler(satirlar, Infinity);
  return (
    <details className="yt-kutu yt-hareketler">
      <summary title="Son hareketler" aria-label={`Son hareketler (${l.length})`}><Clock className="w-4 h-4 shrink-0" aria-hidden /><span>{l.length > 0 && Math.min(l.length, 99)}</span></summary>
      <h4>Son hareketler</h4>
      {l.length === 0 && <p>Henüz bir hareket yok.</p>}
      {l.slice(0, 8).map((h, i) => (
        <div key={i} className="yt-hareket"><b>{ustlenenAdi(h.who)} · {h.code}</b> {h.text}<small>{[h.title, h.when].filter(Boolean).join(' · ')}</small></div>
      ))}
      {okunan.length > 0 && <h4>Okunan notların</h4>}
      {okunan.map(n => <div key={n.id} className="yt-hareket not">{n.text}<small>{[n.when, 'Kol okudu'].filter(Boolean).join(' · ')}</small></div>)}
    </details>
  );
};

/** Bölüm süzgeci: açık sekmedeki satırlar (`satirlar`). Boş bölüm görünmez; seçiliyse kalır ki kapatılabilsin. */
export const Bolumler: React.FC<{ satirlar: YapilacakSatiri[]; secili: string; onSec: (b: string) => void }> = ({ satirlar, secili, onSec }) => {
  const kodlar = [...new Set<string>([...satirlar.map(s => s.cat), ...(secili ? [secili] : [])])].sort();
  return (
    <nav className="yt-kutu" aria-label="Bölümler">
      <h3>Bölümler</h3>
      <div className="yt-bolumler">
        {['', ...kodlar].map((k: string) => (
          <button key={k} type="button" aria-pressed={secili === k} onClick={() => onSec(k)} className="yt-bolum">
            {k ? `${k} · ${BOLUM_ADLARI[k] || k}` : 'Hepsi'} <span>{k ? satirlar.filter(s => s.cat === k).length : satirlar.length}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

/** Yeni satır: bölüm, başlık, not; kod kendiliğinden sıradaki numara. Kol açınca notu açıklamaya girer. */
export const YeniSatirFormu: React.FC<{ bolum: string; kol: boolean; onKapat: () => void; onEklendi: (s?: YapilacakSatiri) => void }> = ({ bolum: ilk, kol, onKapat, onEklendi }) => {
  const kutu = useRef<HTMLFormElement>(null);
  const [bolum, setBolum] = useState(ilk);
  const [baslik, setBaslik] = useState('');
  const [not, setNot] = useState('');
  useEffect(() => { kutu.current?.scrollIntoView({ block: 'nearest' }); }, []);
  const ekle = () => {
    const simdi = new Date();
    const s = yeniSatir(bolum, baslik, not, simdi);
    onEklendi(tablo.satirEkle([kol ? kolunSatiri(s, simdi) : s])[0]);
  };
  return (
    <form ref={kutu} className={`${KART} p-3 space-y-2`} onSubmit={e => { e.preventDefault(); if (bolum && baslik.trim()) ekle(); }}>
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
