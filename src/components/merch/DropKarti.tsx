import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, Plus } from 'lucide-react';
import type { Item } from '../../types';
import { DROP_ADIMLARI, adimAdi, dropOzeti } from '../../lib/dropAsamasi';
import { CANVA_AYNASI } from '../../data/canvaAynasi';

/**
 * Droplar ve ürünler: her drop bir kart (2 Aralık, Kemal; KKM gezisi 22. not).
 * Kartta drop adı (kayıttaki), kurum, aşama çubuğu (Fikir → Teknik çizim →
 * Fotoğraf → Numune; eşleme `lib/dropAsamasi.ts`), ürün sayısı ve Canva
 * bağlantısı. "Ürünler" kartın içinde açılır, ürüne oradan inilir.
 * Kart kayda bir şey yazmaz; yazan düğmeler (Arşivden çıkar) Kemal basınca çalışır.
 */

interface Props {
  drop: Item;
  /** Kurumun adı; kurumsuz drop'ta boş */
  kurumAdi: string;
  urunler: Item[];
  onAc: (id: string) => void;
  onUrunEkle?: () => void;
  onArsivdenCikar?: () => void;
}

export const DropKarti: React.FC<Props> = ({ drop, kurumAdi, urunler, onAc, onUrunEkle, onArsivdenCikar }) => {
  const [acik, setAcik] = useState(false);
  const o = dropOzeti(drop, urunler);
  // Kayıtta bağlantı yoksa: galerinin Canva aynasında adı "Drop - <drop adı>" olan tasarım (yalnız okunur)
  const ayna = o.canva ? undefined
    : CANVA_AYNASI.find(t => t.baslik.trim().toLocaleLowerCase('tr') === `drop - ${drop.title.trim()}`.toLocaleLowerCase('tr'));
  const canva = o.canva || ayna?.adres || '';

  return (
    <div className="bg-[#FAF8F5] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-4 space-y-3 flex flex-col">
      {/* Ad ve kurum */}
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onAc(drop.id)}
          className="text-left font-sans font-bold text-base leading-snug text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#F26B6F] cursor-pointer tracking-tight"
        >
          {drop.title}
        </button>
        {drop.isProposal && (
          <span className="shrink-0 text-[10px] font-mono bg-[#F26B6F]/15 text-[#C23B40] dark:text-[#F26B6F] px-1.5 py-0.5 rounded">öneri</span>
        )}
      </div>
      <div className="text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2] -mt-2">
        {kurumAdi ? <>Kurum: <span className="font-semibold text-[#0E1C4F] dark:text-[#ECECEA]">{kurumAdi}</span></> : 'Kurumsuz · doğrudan Kems Company'}
      </div>

      {/* Aşama çubuğu */}
      <div>
        <div className="grid grid-cols-4 gap-1">
          {DROP_ADIMLARI.map((ad, i) => (
            <div key={ad} className="space-y-1" title={o.urunSayisi ? `${o.adimdakiUrun[i]} ürün bu adımda` : undefined}>
              <div className={`h-1.5 rounded-full ${i < o.adim ? 'bg-[#0E1C4F] dark:bg-[#B8B6B2]' : i === o.adim ? 'bg-[#F26B6F]' : 'bg-[#CFC5B4]/50 dark:bg-[#3A3A3A]'}`} />
              <div className={`text-[10px] leading-tight ${i === o.adim ? 'font-bold text-[#C23B40] dark:text-[#F26B6F]' : 'text-[#6A5E4C] dark:text-[#B8B6B2]'}`}>
                {ad}
                {o.urunSayisi > 0 && o.adimdakiUrun[i] > 0 && (
                  <span className="block font-normal text-[#6A5E4C] dark:text-[#B8B6B2]">{o.adimdakiUrun[i]} ürün</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Canva */}
      <div className="text-[11px]">
        {canva ? (
          <a
            href={canva}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#0E1C4F] dark:text-[#ECECEA] underline decoration-[#F26B6F] underline-offset-2 hover:text-[#F26B6F]"
          >
            <ExternalLink className="w-3 h-3" /> {ayna ? 'Canva tasarımı (galeri aynasından)' : 'Canva tahtası / dosya'}
          </a>
        ) : (
          <span className="text-[#6A5E4C] dark:text-[#9E9C98]">Canva bağlantısı yok · drop'u açıp Düzenle'den eklenir</span>
        )}
      </div>

      {/* Alt satır: ürünler */}
      <div className="mt-auto pt-2 border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A] flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => setAcik(a => !a)}
          disabled={o.urunSayisi === 0}
          className="inline-flex items-center gap-1 font-semibold text-[#0E1C4F] dark:text-[#ECECEA] disabled:text-[#A99C87] dark:disabled:text-[#9E9C98] disabled:cursor-default cursor-pointer"
        >
          {o.urunSayisi > 0 && (acik ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />)}
          {o.urunSayisi === 0 ? 'Ürün yok' : `${o.urunSayisi} ürün`}
        </button>
        <div className="flex items-center gap-3">
          {onUrunEkle && (
            <button type="button" onClick={onUrunEkle} className="inline-flex items-center gap-0.5 text-[#C23B40] dark:text-[#F26B6F] hover:underline cursor-pointer">
              <Plus className="w-3 h-3" /> Ürün ekle
            </button>
          )}
          {onArsivdenCikar && (
            <button type="button" onClick={onArsivdenCikar} className="text-[#C23B40] dark:text-[#F26B6F] hover:underline cursor-pointer">
              Arşivden çıkar
            </button>
          )}
          <button type="button" onClick={() => onAc(drop.id)} className="text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#F26B6F] cursor-pointer">
            Aç →
          </button>
        </div>
      </div>

      {acik && o.urunSayisi > 0 && (
        <ul className="divide-y divide-[#CFC5B4]/40 dark:divide-[#3A3A3A] border border-[#CFC5B4]/60 dark:border-[#3A3A3A] rounded-lg bg-white/60 dark:bg-[#1C1C1C]/40">
          {urunler.map(u => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onAc(u.id)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs hover:bg-[#F3EFE8] dark:hover:bg-[#3A3A3A] cursor-pointer"
              >
                <span className="truncate text-[#0E1C4F] dark:text-[#ECECEA]">{u.title}</span>
                <span className="shrink-0 text-[10px] text-[#6A5E4C] dark:text-[#B8B6B2]">{adimAdi(u.status)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
