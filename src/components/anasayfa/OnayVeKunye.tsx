import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { Item } from '../../types';
import { kunyeGruplari, type KunyeGrubu } from '../../lib/ajansBaglantisi';
import { bekleyenAdaylar, eskiOneriler, sorulacaklar } from '../../lib/adaylar';
import { yapayZekaOnerisi } from '../../lib/studyo';
import { TYPE_LABELS } from '../wiki/wikiSchema';
import { SendenBekleyen } from '../ajans/SendenBekleyen';
import { KisaListe } from '../kabuk/KisaListe';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from './stil';

/**
 * Ajans bağlantısının üst bloğu (2 Aralık, Kemal; KKM gezisi 8. not): Yapılacaklar'da
 * senden bekleyenlerin sayısı (22 Aralık; tek kaynak o tablo), Onay bekleyenler'in sayısı
 * ve bağlantısı, tepsideki eski öneriler ve vikideki boş künye alanları maddeye göre. Yalnız okur; kayda hiçbir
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

const AltBaslik: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className={`text-[14px] font-semibold ${YAZI}`}>{children}</h3>
);

export const OnayVeKunye: React.FC<{
  /** Onay bekleyenler'deki iş sayısı (zildeki "onay bekleyen öneri" ve "ajanstan onay bekleyen" toplamı) */
  onaySayisi?: number;
  onOnayaGit?: () => void;
  onBekleyen: () => void;
  eskiOneri: number;
  kunye: KunyeGrubu[];
  onMaddeAc?: (maddeId: string) => void;
}> = ({ onaySayisi, onOnayaGit, onBekleyen, eskiOneri, kunye, onMaddeAc }) => {
  const alanSayisi = kunye.reduce((t, g) => t + g.alanlar.length, 0);

  return (
    <section className={`${KART} px-4 py-4 space-y-4`}>
      <div>
        <div className={ETIKET}>İşler, onaylar ve boş künyeler</div>
        <SendenBekleyen onAc={onBekleyen} />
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
              <details key={g.maddeId} className="group rounded-lg border border-[#CFC5B4]/70 dark:border-[#3A3A3A] min-w-0">
                <summary className={`list-none flex items-center gap-2 px-2.5 py-1.5 cursor-pointer ${YAZI}`}>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 transition-transform group-open:rotate-90 text-[#6A5E4C] dark:text-[#B8B6B2]" />
                  <span className="text-[13px] font-semibold truncate min-w-0">{g.baslik}</span>
                  <span className={`text-[11px] ${IKINCIL} shrink-0`}>{TYPE_LABELS[g.tur] || g.tur}</span>
                  <span className="ml-auto shrink-0 text-[11px] font-semibold rounded-full px-1.5 bg-[#F3EFE8] dark:bg-[#1C1C1C]">{g.alanlar.length}</span>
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

export default OnayVeKunye;
