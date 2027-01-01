import React from 'react';
import { Menu } from 'lucide-react';
import { alanNoktasi, sayiYazisi, type Alan } from './alanlar';

/**
 * Telefonun alt çubuğu (28 Aralık, Kemal; 1 Ocak 2027'de yapıldı, 9 Aralık düzeninin yerine):
 * Ana sayfa · Onaylar · Stüdyo · Oyunlar · Menü. "Menü"ye dokununca öbür alanlar, yedek ve hesap alttan açılır.
 * Onaylar'ın rozeti sol menüdeki ve ana sayfadaki sayıyla aynı. Her düğme en az 44 px; çubuk güvenli alan kadar uzar.
 */
const DUGME = 'relative flex-1 min-w-11 my-1 rounded-[14px] flex flex-col items-center justify-center gap-[3px] text-[12px] font-medium cursor-pointer';
const renk = (aktif: boolean) => (aktif ? 'text-white [&_svg]:text-[#F26B6F]' : 'text-[#C3CADC] dark:text-[#B8B6B2]');

export function TelefonMenusu<S extends string>({ alanlar, aktif, acik, onGit, onAc, onKapat, ayarlar }: {
  alanlar: Array<Alan<S>>; aktif?: string; acik: boolean;
  onGit: (a: Alan<S>) => void; onAc: () => void; onKapat: () => void;
  /** Menü'nün altında: yedek, Drive izni, çıkış */
  ayarlar?: React.ReactNode;
}) {
  const altta = alanlar.filter(a => a.altta), menude = alanlar.filter(a => !a.altta);
  const menuAktif = acik || menude.some(a => a.id === aktif);
  return (
    <>
      <nav aria-label="Alt çubuk" className="lg:hidden fixed inset-x-0 bottom-0 z-40 h-[calc(4.25rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] flex items-stretch bg-[#0E1C4F] dark:bg-[#161616]">
        {altta.map(a => {
          const Simge = a.simge, bu = a.id === aktif && !acik;
          return (
            <button key={a.id} type="button" onClick={() => onGit(a)} aria-current={bu ? 'page' : undefined}
              aria-label={a.sayi ? `${a.ad}, ${a.sayi} iş` : a.ad} className={`${DUGME} ${renk(bu)}`}>
              <span className="relative">
                <Simge className="w-[23px] h-[23px]" />
                {a.sayi ? <span className="absolute -top-1.5 left-3.5 min-w-[19px] h-[19px] px-1 rounded-full grid place-items-center bg-[#D6484C] !text-white text-[12px] font-semibold leading-none tabular-nums">{sayiYazisi(a.sayi)}</span>
                  : alanNoktasi(a) && <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#F26B6F]" />}
              </span>
              {a.kisa || a.ad}
            </button>
          );
        })}
        <button type="button" aria-expanded={acik} onClick={acik ? onKapat : onAc} className={`${DUGME} ${renk(menuAktif)}`}>
          <span className="relative"><Menu className="w-[23px] h-[23px]" />{menude.some(alanNoktasi) && !acik && <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#F26B6F]" />}</span>
          Menü
        </button>
      </nav>
      {acik && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/60" onClick={onKapat}>
          <div onClick={e => e.stopPropagation()} className="absolute inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] max-h-[75vh] overflow-y-auto rounded-t-3xl bg-[#FAF8F5] dark:bg-[#262626] px-4 pt-4 pb-5 space-y-4">
            <div>
              {menude.map(a => {
                const Simge = a.simge;
                return (
                  <button key={a.id} type="button" onClick={() => onGit(a)} aria-current={a.id === aktif ? 'page' : undefined}
                    className={`w-full min-h-[54px] px-3 rounded-[14px] flex items-center gap-4 text-left text-[16px] font-medium text-[#0E1C4F] dark:text-[#ECECEA] cursor-pointer active:bg-[#E4DCCD] dark:active:bg-[#303030] ${a.id === aktif ? 'bg-[#F3EFE8] dark:bg-[#303030]' : ''}`}>
                    <Simge className="w-5 h-5 shrink-0 text-[#D6484C] dark:text-[#F26B6F]" />
                    <span className="flex-1">{a.ad}</span>
                    {alanNoktasi(a) && <span className="w-2 h-2 rounded-full bg-[#F26B6F]" />}
                  </button>
                );
              })}
            </div>
            {ayarlar}
          </div>
        </div>
      )}
    </>
  );
}

export default TelefonMenusu;
