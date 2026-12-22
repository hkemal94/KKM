import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, FileText } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { AJANS_DEPOSU } from '../../lib/ajansDeposu';
import { belgeyiOku } from '../../lib/depoBelgesi';
import { Metin } from '../ajans/AjanIsiIcerigi';

/**
 * Oyun belgeleri (9 Aralık, Kemal: Google Play geliştirici hesabı araştırması için
 * "Bunu oyunlar ile ilgili olan sayfada bir yerde tut, bu önemli bir belge oldu").
 *
 * Ajansın deposundaki `docs/oyunlar/belgeler.json` listesini okur
 * (`{ belgeler: [{ baslik, yol, tarih, ozet }] }`); her belge başlık, tarih ve
 * özetle görünür, dokununca belge burada okunur hâlde açılır. Ajans yeni belgeyi
 * (ödüllü reklam, kapalı test…) aynı listeye ekler. Liste yoksa ya da okunamazsa
 * (anahtar yok, dosya yok) kutu hiç görünmez. Yalnız okur; kayda yazmaz.
 *
 * 15 Aralık (Kemal: Oyunlar ana sayfası sadeleşir): ana sayfadan kalktı, her oyunun
 * Yayın sekmesinde mağaza rehberinin altında kapalı kutu olarak durur.
 */

export const BELGELER_YOLU = 'docs/oyunlar/belgeler.json';

export interface OyunBelgesi { baslik: string; yol: string; tarih?: string; ozet?: string }

/** Listedeki satırlardan geçerli olanlar: başlık ve .md yolu olan */
export function belgeleriAyikla(veri: unknown): OyunBelgesi[] {
  const ham = (veri as { belgeler?: unknown } | null)?.belgeler;
  if (!Array.isArray(ham)) return [];
  return ham.flatMap((b): OyunBelgesi[] => {
    const o = (b || {}) as Record<string, unknown>;
    const baslik = typeof o.baslik === 'string' ? o.baslik.trim() : '';
    const yol = typeof o.yol === 'string' ? o.yol.trim().replace(/^\/+/, '') : '';
    if (!baslik || !/\.md$/i.test(yol) || yol.includes('..')) return [];
    return [{
      baslik, yol,
      ...(typeof o.tarih === 'string' && o.tarih.trim() ? { tarih: o.tarih.trim() } : {}),
      ...(typeof o.ozet === 'string' && o.ozet.trim() ? { ozet: o.ozet.trim() } : {})
    }];
  });
}

/** "2026-12-08" → "8 Aralık 2026"; başka biçim olduğu gibi */
const tarihYazisi = (t?: string) => {
  const m = t?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return t || '';
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const BelgeSatiri: React.FC<{ b: OyunBelgesi }> = ({ b }) => {
  const [acik, setAcik] = useState(false);
  const [md, setMd] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  useEffect(() => {
    if (!acik || md !== null) return;
    let iptal = false;
    setHata(null);
    belgeyiOku(AJANS_DEPOSU, [b.yol])
      .then(r => { if (!iptal) setMd(r.metin); })
      .catch(e => { if (!iptal) setHata(e instanceof Error ? e.message : String(e)); });
    return () => { iptal = true; };
  }, [acik, md, b.yol]);

  return (
    <li className="border-t first:border-t-0 border-[#E4DCCD] dark:border-[#3A3A3A]">
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik}
        className="w-full min-h-12 py-3 flex items-start gap-3 text-left cursor-pointer">
        <span className="w-9 h-9 rounded-lg bg-[#0E1C4F] dark:bg-[#3A3A3A] flex items-center justify-center shrink-0"><FileText className="w-4 h-4 text-[#F26B6F]" /></span>
        <span className="flex-1 min-w-0 break-words [overflow-wrap:anywhere]">
          <span className={`block text-[14px] font-semibold leading-snug ${YAZI}`}>{b.baslik}</span>
          {b.tarih && <span className={`block text-[11.5px] tabular-nums ${IKINCIL}`}>{tarihYazisi(b.tarih)}</span>}
          {b.ozet && <span className={`block mt-0.5 text-[12.5px] leading-snug ${IKINCIL}`}>{b.ozet}</span>}
        </span>
        {acik ? <ChevronUp className={`w-5 h-5 mt-2 shrink-0 ${IKINCIL}`} /> : <ChevronDown className={`w-5 h-5 mt-2 shrink-0 ${IKINCIL}`} />}
      </button>
      {acik && (
        <div className="mb-3 rounded-xl bg-[#F3EFE8]/70 dark:bg-[#1C1C1C]/60 p-3">
          {md !== null && <Metin md={md} />}
          {md === null && !hata && <p className={`text-[12px] ${IKINCIL}`}>Belge ajanstan okunuyor…</p>}
          {hata && <p className={`text-[12px] ${IKINCIL}`}>Belge açılamadı ({hata}).</p>}
          {md !== null && (
            <button type="button" onClick={() => setAcik(false)} className={`mt-3 inline-flex items-center gap-1 min-h-9 text-[12px] font-semibold ${YAZI} cursor-pointer`}>
              <ChevronUp className="w-3.5 h-3.5" /> Kapat
            </button>
          )}
        </div>
      )}
    </li>
  );
};

export const OyunBelgeleri: React.FC = () => {
  const [belgeler, setBelgeler] = useState<OyunBelgesi[]>([]);
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    let iptal = false;
    belgeyiOku(AJANS_DEPOSU, [BELGELER_YOLU])
      .then(r => { if (!iptal) setBelgeler(belgeleriAyikla(JSON.parse(r.metin))); })
      .catch(() => { /* liste yok ya da okunamadı: kutu görünmez */ });
    return () => { iptal = true; };
  }, []);

  if (!belgeler.length) return null;
  return (
    <section className={`${KART} px-4 py-2`}>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className="w-full min-h-11 flex items-center gap-1.5 text-left cursor-pointer">
        {acik ? <ChevronDown className={`w-4 h-4 shrink-0 ${IKINCIL}`} /> : <ChevronRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />}
        <BolumBasligi baslik="Oyun belgeleri · ajanstan" sayi={belgeler.length} renk="lacivert" className="flex-1 min-w-0" />
      </button>
      {acik && <ul className="pb-1">{belgeler.map(b => <BelgeSatiri key={b.yol} b={b} />)}</ul>}
    </section>
  );
};
