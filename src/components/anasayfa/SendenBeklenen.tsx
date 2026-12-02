import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { Item } from '../../types';
import type { AjansIsi } from '../../lib/isler';
import { DURUM_ADI } from '../../lib/isler';
import { kemaldekiIsler, kunyeGruplari, type KunyeGrubu } from '../../lib/ajansBaglantisi';
import { bekleyenAdaylar, eskiOneriler, sorulacaklar } from '../../lib/adaylar';
import { yapayZekaOnerisi } from '../../lib/studyo';
import { TYPE_LABELS } from '../wiki/wikiSchema';
import { KisaListe } from '../kabuk/KisaListe';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from './stil';

/**
 * Ajans bağlantısı → "Senden beklenen" (2 Aralık, Kemal; KKM gezisi 8. not).
 * Sayfanın en üstünde tek blok: Onay bekleyenler'in sayısı ve bağlantısı,
 * tepsideki eski öneriler, ajansın iş dosyasında Kemal'de duran açık işler
 * ve vikideki boş künye alanları maddeye göre. Yalnız okur; kayda hiçbir
 * şey yazmaz, eski önerilere dokunmaz.
 */

/** Vikideki boş künye alanları (öneri tepsisindeki "günün soruları" ile aynı liste), maddeye göre */
export function kunyeGruplariniCikar(items: Item[]): KunyeGrubu[] {
  return kunyeGruplari(sorulacaklar(items, 1000).map(b => ({
    maddeId: b.item.id, baslik: b.item.title, tur: b.item.type, etiket: b.etiket, soru: b.soru,
  })));
}

/**
 * Tepside bekleyen eski öneriler: uygulamanın gece hazırlığından kalan
 * "Günün üretim önerisi"leri (gece hazırlığı 3 Kasım'da kalktı) ve eski
 * öneri kayıtları. Kemal kendisi bakacak (2 Aralık); sayılır, dokunulmaz.
 */
export function eskiOneriSayisi(items: Item[]): number {
  const gece = bekleyenAdaylar(items).filter(a => yapayZekaOnerisi(a)?.arac === 'gece-oneri').length;
  return gece + eskiOneriler(items).length;
}

export type IslerDurumu = AjansIsi[] | 'yukleniyor' | 'anahtarsiz' | { hata: string };

const tarihYazisi = (iso?: string) => {
  const t = Date.parse(iso || '');
  return t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';
};

const AltBaslik: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className={`text-[14px] font-semibold ${YAZI}`}>{children}</h3>
);

export const SendenBeklenen: React.FC<{
  /** Onay bekleyenler'deki iş sayısı (zildeki "onay bekleyen öneri" ve "ajanstan onay bekleyen" toplamı) */
  onaySayisi?: number;
  onOnayaGit?: () => void;
  eskiOneri: number;
  isler: IslerDurumu;
  kunye: KunyeGrubu[];
  onMaddeAc?: (maddeId: string) => void;
}> = ({ onaySayisi, onOnayaGit, eskiOneri, isler, kunye, onMaddeAc }) => {
  const kemalde = Array.isArray(isler) ? kemaldekiIsler(isler) : [];
  const alanSayisi = kunye.reduce((t, g) => t + g.alanlar.length, 0);

  return (
    <section className={`${KART} px-4 py-4 space-y-4`}>
      <div>
        <div className={ETIKET}>Senden beklenen</div>
        <p className={`text-[13px] ${IKINCIL}`}>Ajansın senin kararını ya da bilgini beklediği her şey burada. Bu sayfa yalnız gösterir; hiçbir kaydı değiştirmez.</p>
      </div>

      {/* Onay bekleyenler ve eski öneriler */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className={`text-[14px] ${YAZI} min-w-0 basis-full sm:basis-auto sm:flex-1`}>
          {onaySayisi === undefined
            ? 'Onay bekleyenler sayılamadı.'
            : onaySayisi ? <>Onay bekleyenler'de <b>{onaySayisi} iş</b> senin kararını bekliyor.</> : "Onay bekleyenler'de iş yok."}
        </p>
        {onOnayaGit && <button type="button" onClick={onOnayaGit} className={DUGME_LAC}>Onay bekleyenler'e git <ArrowRight className="w-3.5 h-3.5" /></button>}
      </div>
      {eskiOneri > 0 && (
        <p className={`text-[13px] ${IKINCIL}`}>
          Eski öneriler: <b className={YAZI}>{eskiOneri}</b> (sen bakacaksın). Uygulamanın eski gece hazırlığından kalan öneriler;
          tepside birikmenin nedeni bunlar. Ajans bunlara dokunmaz, silmez.
        </p>
      )}

      {/* Ajansın iş dosyasında Kemal'deki açık işler */}
      <div className="space-y-1.5">
        <AltBaslik>Ajansın senden beklediği işler{Array.isArray(isler) ? ` · ${kemalde.length}` : ''}</AltBaslik>
        {isler === 'yukleniyor' && <p className={`text-[13px] ${IKINCIL}`}>Okunuyor…</p>}
        {isler === 'anahtarsiz' && <p className={`text-[13px] ${IKINCIL}`}>Bu tarayıcıda ajans anahtarı yok; ajansın iş listesi okunamıyor (anahtar aşağıda girilir).</p>}
        {typeof isler === 'object' && !Array.isArray(isler) && <p className={`text-[13px] ${YAZI}`}>İş listesi okunamadı ({isler.hata}).</p>}
        {Array.isArray(isler) && (kemalde.length ? (
          <KisaListe className="divide-y divide-[#CFC5B4]/60 dark:divide-[#2C3C72]" sinir={5}>
            {kemalde.map(i => (
              <li key={i.id} className="py-1.5">
                <p className={`text-[13px] ${YAZI} break-words`}>{i.metin}</p>
                <p className={`text-[11px] ${IKINCIL}`}>{[DURUM_ADI[i.durum], tarihYazisi(i.guncellendi || i.tarih)].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </KisaListe>
        ) : <p className={`text-[13px] ${IKINCIL}`}>Ajansın senden beklediği iş yok.</p>)}
      </div>

      {/* Boş künye alanları, maddeye göre */}
      <div className="space-y-1.5">
        <AltBaslik>Vikide boş künye alanları · {alanSayisi} alan, {kunye.length} madde</AltBaslik>
        <p className={`text-[12px] ${IKINCIL}`}>
          Kanonda dayanağı olan alanlara ajans taslak önerir, Onay bekleyenler'e gelir. Dayanağı olmayanları (Lakabı, Evi gibi) yalnız sen doldurabilirsin.
          Maddeye basınca boş alanları açılır.
        </p>
        {kunye.length ? (
          <KisaListe as="div" className="grid gap-1.5 items-start sm:grid-cols-2 xl:grid-cols-3" sinir={12}>
            {kunye.map(g => (
              <details key={g.maddeId} className="group rounded-lg border border-[#CFC5B4]/70 dark:border-[#2C3C72] min-w-0">
                <summary className={`list-none flex items-center gap-2 px-2.5 py-1.5 cursor-pointer ${YAZI}`}>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 transition-transform group-open:rotate-90 text-[#6A5E4C] dark:text-[#A6B0C9]" />
                  <span className="text-[13px] font-semibold truncate min-w-0">{g.baslik}</span>
                  <span className={`text-[11px] ${IKINCIL} shrink-0`}>{TYPE_LABELS[g.tur] || g.tur}</span>
                  <span className="ml-auto shrink-0 text-[11px] font-semibold rounded-full px-1.5 bg-[#F3EFE8] dark:bg-[#0B132B]">{g.alanlar.length}</span>
                </summary>
                <div className="px-2.5 pb-2 space-y-1">
                  <ul className="space-y-0.5">
                    {g.alanlar.map(a => (
                      <li key={a.etiket} className="text-[12px] leading-snug">
                        <span className={`font-semibold ${YAZI}`}>{a.etiket}</span>
                        <span className={IKINCIL}> · {a.soru}</span>
                      </li>
                    ))}
                  </ul>
                  {onMaddeAc && <button type="button" onClick={() => onMaddeAc(g.maddeId)} className={DUGME_BOS}>Maddeyi aç</button>}
                </div>
              </details>
            ))}
          </KisaListe>
        ) : <p className={`text-[13px] ${IKINCIL}`}>Vikide boş künye alanı kalmadı.</p>}
      </div>
    </section>
  );
};

export default SendenBeklenen;
