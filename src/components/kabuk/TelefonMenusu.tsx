import React from 'react';
import { Home, Inbox, MoreHorizontal, X } from 'lucide-react';

/**
 * Telefonun alt menüsü (9 Aralık, Kemal'in seçimi A; 2 Kasım düzeninin yerine):
 * Ana sayfa · Onay · Evren · Ürünler · Daha fazla. Yalnız dar ekranda görünür;
 * masaüstünde sol çubuk değişmedi.
 *
 *   Onay        — tek dokunuşla Onay bekleyenler; rozetinde orada bekleyen iş
 *                 sayısı (zilin ve Ana sayfanın saydığıyla aynı, yeni sayım yok)
 *   Evren, Ürünler — gruba dokununca o grubun sayfaları alttan açılır
 *   Daha fazla  — Ajans'ın öbür sayfaları, altında yedek ve hesap (`ayarlar`)
 *
 * "Yaz" telefonda üst çubukta, aramanın yanında. Çubuk telefonun alt çentiği
 * kadar uzar (güvenli alan); her düğme en az 44 px. Kayda yazmaz.
 */

export interface MenuSatiri<S extends string = string> { id: S; ad: string; alt?: string; simge: React.ElementType; nokta?: boolean }
export interface MenuGrubu<S extends string = string> { grup: string; simge: React.ElementType; satirlar: Array<MenuSatiri<S>> }

/** Alt menüdeki bir düğme: 52 px yüksek, ekranın beşte biri geniş */
const DUGME = 'relative flex-1 min-w-11 my-1.5 mx-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] cursor-pointer';
const renk = (aktif: boolean) => (aktif ? 'bg-[#F26B6F] text-white' : 'text-[#A6B0C9] dark:text-[#B8B6B2]');
/** Ajans grubu telefonda "Daha fazla" adıyla durur */
const ad = (grup: string) => (grup === 'Ajans' ? 'Daha fazla' : grup);

export function TelefonMenusu<S extends string>({ gruplar, activeTab, aktifGrup, acikGrup, onaySayisi, onGit, onGrupAc, onGrupKapat, ayarlar }: {
  /** Masaüstü çubuğunun grupları: Ajans (ilk satırı Onay bekleyenler) · Evren · Ürünler */
  gruplar: Array<MenuGrubu<S>>;
  activeTab: string;
  /** Açık sayfanın grubu */
  aktifGrup: string | null;
  /** Alttan açılmış grup */
  acikGrup: string | null;
  onaySayisi: number;
  onGit: (id: S | 'ana' | 'onay') => void;
  onGrupAc: (grup: string) => void;
  onGrupKapat: () => void;
  /** "Daha fazla"nın altında: yedek, Drive izni, çıkış */
  ayarlar?: React.ReactNode;
}) {
  const ajans = gruplar.find(g => g.grup === 'Ajans');
  const onaySatiri = ajans?.satirlar.find(r => r.id === 'onay');
  const anaAktif = activeTab === 'ana' && !acikGrup;
  const onayAktif = activeTab === 'onay' && !acikGrup;
  // Sıra: Evren · Ürünler · Daha fazla (Ajans)
  const altGruplar = [...gruplar.filter(g => g.grup !== 'Ajans'), ...(ajans ? [ajans] : [])];
  // Onay kendi düğmesinde; açılan listede tekrar görünmez
  const acikSatirlar = (gruplar.find(g => g.grup === acikGrup)?.satirlar ?? []).filter(r => r.id !== 'onay');

  return (
    <>
      <nav aria-label="Ana menü" className="lg:hidden fixed inset-x-0 bottom-0 z-40 h-[calc(4rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] flex items-stretch justify-around bg-[#0E1C4F] dark:bg-[#161616]">
        {/* 14 Kasım, Kemal: "ana sayfa butonunu ekle menüye" */}
        <button type="button" onClick={() => { if (acikGrup) onGrupKapat(); onGit('ana'); }} aria-current={anaAktif ? 'page' : undefined} className={`${DUGME} ${renk(anaAktif)}`}>
          <Home className="w-5 h-5" />
          Ana sayfa
        </button>
        <button
          type="button"
          onClick={() => onGit('onay')}
          aria-current={onayAktif ? 'page' : undefined}
          aria-label={onaySayisi ? `Onay bekleyenler, ${onaySayisi} iş` : 'Onay bekleyenler'}
          className={`${DUGME} ${renk(onayAktif)}`}
        >
          <span className="relative">
            <Inbox className="w-5 h-5" />
            {onaySayisi > 0 ? (
              <span className={`absolute -top-2 left-3 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-[18px] text-center tabular-nums ring-2 ring-[#0E1C4F] dark:ring-[#161616] ${onayAktif ? 'bg-white text-[#D6484C]' : 'bg-[#F26B6F] text-white'}`}>
                {onaySayisi > 99 ? '99+' : onaySayisi}
              </span>
            ) : onaySatiri?.nokta && !onayAktif ? (
              // Sayıya girmeyen bekleyen (ör. tek seferlik düğme): eskisi gibi yalnız nokta
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#F26B6F]" />
            ) : null}
          </span>
          Onay
        </button>
        {altGruplar.map(g => {
          const Simge = g.grup === 'Ajans' ? MoreHorizontal : g.simge;
          const aktif = acikGrup ? acikGrup === g.grup : aktifGrup === g.grup && activeTab !== 'ana' && activeTab !== 'onay';
          const nokta = g.satirlar.some(r => r.nokta && r.id !== 'onay');
          return (
            <button
              key={g.grup}
              type="button"
              aria-expanded={acikGrup === g.grup}
              onClick={() => (acikGrup === g.grup ? onGrupKapat() : onGrupAc(g.grup))}
              className={`${DUGME} ${renk(aktif)}`}
            >
              <Simge className="w-5 h-5" />
              {ad(g.grup)}
              {nokta && !aktif && <span className="absolute top-1.5 right-[calc(50%-16px)] w-2 h-2 rounded-full bg-[#F26B6F]" />}
            </button>
          );
        })}
      </nav>

      {/* Açık grubun sayfaları: alt menünün hemen üstünde */}
      {acikGrup && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/40" onClick={onGrupKapat}>
          <div
            className="absolute inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] max-h-[75vh] overflow-y-auto rounded-t-2xl bg-[#FAF8F5] dark:bg-[#262626] px-4 pt-2 pb-5 space-y-3"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#F26B6F]" />
              <span className="flex-1 text-[12px] font-bold uppercase tracking-[0.16em] text-[#6A5E4C] dark:text-[#B8B6B2]">{ad(acikGrup)}</span>
              <button type="button" onClick={onGrupKapat} aria-label="Kapat" className="-mr-2 w-11 h-11 rounded-full flex items-center justify-center text-[#6A5E4C] dark:text-[#B8B6B2] cursor-pointer active:bg-[#E4DCCD] dark:active:bg-[#2F2F2F]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {acikSatirlar.map(r => {
                const Simge = r.simge;
                const aktif = activeTab === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onGit(r.id)}
                    className={`relative min-h-11 flex items-start gap-2.5 p-3 rounded-xl text-left cursor-pointer ${aktif ? 'bg-[#F26B6F] text-white' : 'bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#0E1C4F] dark:text-[#ECECEA] active:bg-[#E4DCCD] dark:active:bg-[#2F2F2F]'}`}
                  >
                    <Simge className={`w-5 h-5 shrink-0 ${aktif ? '' : 'text-[#D6484C] dark:text-[#F26B6F]'}`} />
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[13px] font-semibold">{r.ad}</span>
                      {r.alt && <span className={`block mt-0.5 text-[11px] ${aktif ? 'text-white/80' : 'text-[#6A5E4C] dark:text-[#B8B6B2]'}`}>{r.alt}</span>}
                    </span>
                    {r.nokta && !aktif && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#F26B6F]" />}
                  </button>
                );
              })}
            </div>
            {acikGrup === 'Ajans' && ayarlar}
          </div>
        </div>
      )}
    </>
  );
}

export default TelefonMenusu;
