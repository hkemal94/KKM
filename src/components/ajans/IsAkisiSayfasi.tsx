import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, ExternalLink, Inbox, RefreshCw } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { AJAN_DOSYALARI, DURUM_ADI, isleriOku, kimdeAdi, type AjansIsi, type IsDosyasi } from '../../lib/isler';
import { isAkisiOzeti, notMetni, type KimdeSatiri } from '../../lib/isAkisiOzeti';
import type { Bildirim } from '../../lib/bildirimler';
import { IsAkisi, type AkisOdagi } from './IsAkisi';
import { DUGME_BOS, ETIKET, IKINCIL, KART, YAZI, neZaman } from '../anasayfa/stil';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';

/**
 * Ajanlar ve otomasyonlar → İş akışı (2 Aralık, Kemal; KKM gezisi not 6).
 * Tek bakışta üç şey: kimde ne var, sırada ne var, senden ne bekleniyor.
 * Hepsi ajansın iş dosyasından (`kkm/isler.json`) okunur; Onay bekleyenler
 * sayısı zilin saydığıyla aynı. Eski akış çizimi (Resmi akış, KKM ekranları)
 * sayfanın altında "Akış çizimi" olarak durur. KKM hiçbir yere yazmaz.
 */

interface Props {
  /** Zilin bildirimleri: Onay bekleyenler sayısı */
  bildirimler?: Bildirim[];
  onGit?: (hedef: string) => void;
  /** Ajan kartını aç ('Kems' ya da ajan dosyasının adı) */
  onAjan?: (ad: string) => void;
  /** Ajan kartından "akışta göster": çizim açılır, o kutu seçili gelir */
  odak?: AkisOdagi | null;
}

const hataYazi = (e: unknown) => (e instanceof Error ? e.message : String(e));
const KISA = 5;
const durumCipi = (i: AjansIsi) => `not-italic shrink-0 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider ${i.durum === 'calisiyor' ? 'bg-[#F26B6F] text-white' : i.durum === 'bitti' ? 'bg-[#E4DCCD] dark:bg-[#2C3C72] text-[#6A5E4C] dark:text-[#A6B0C9]' : 'bg-[#F3EFE8] dark:bg-[#17345A] text-[#6A5E4C] dark:text-[#A6B0C9]'}`;
const kimAdi = (k: string) => (k === 'Kemal' ? 'Kemal' : kimdeAdi(k));

export const IsAkisiSayfasi: React.FC<Props> = ({ bildirimler, onGit, onAjan, odak }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState(0);
  const [dosya, setDosya] = useState<IsDosyasi | null | 'yukleniyor' | { hata: string }>('yukleniyor');
  const [acik, setAcik] = useState<string | null>(null);
  const [hepsi, setHepsi] = useState<Record<string, boolean>>({});
  const [cizimAcik, setCizimAcik] = useState(!!odak);
  const cizimYeri = useRef<HTMLElement | null>(null);
  const sendenYeri = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setDosya('yukleniyor');
    isleriOku(anahtar)
      .then(d => { if (!iptal) setDosya(d); })
      .catch(e => { if (!iptal) setDosya({ hata: hataYazi(e) }); });
    return () => { iptal = true; };
  }, [anahtar, tur]);

  // Ajan kartından "akışta göster" gelince çizim açılır ve görünür
  useEffect(() => {
    if (!odak) return;
    setCizimAcik(true);
    window.setTimeout(() => cizimYeri.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }, [odak?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const isler = dosya && typeof dosya === 'object' && 'isler' in dosya ? dosya : null;
  const ozet = useMemo(() => (isler ? isAkisiOzeti(isler.isler) : null), [isler]);
  const bosta = useMemo(() => {
    if (!ozet) return [];
    const dolu = new Set(ozet.kimde.map(k => k.kimde));
    return AJAN_DOSYALARI.filter(a => !dolu.has(a));
  }, [ozet]);
  const onayBildirimleri = (bildirimler || []).filter(b => b.tur !== 'yedek');
  const toplamOnay = onayBildirimleri.reduce((t, b) => t + b.sayi, 0);

  const ac = (k: string) => setAcik(a => (a === k ? null : k));
  const dahaFazla = (k: string, liste: unknown[], kac = KISA) => liste.length > kac && (
    <button type="button" onClick={() => setHepsi(h => ({ ...h, [k]: !h[k] }))} className={`mt-1 text-[11px] font-semibold underline cursor-pointer ${IKINCIL}`}>
      {hepsi[k] ? 'Kısalt' : `Hepsini göster (${liste.length})`}
    </button>
  );
  const kisalt = (k: string, l: AjansIsi[], kac = KISA) => (hepsi[k] ? l : l.slice(0, kac));

  /** Tek iş satırı: basınca metnin tamamı, notu ve kanıtı açılır */
  const satir = (i: AjansIsi, on: string, ek?: { yazi?: string; kimde?: boolean }) => {
    const k = `${on}:${i.id}`;
    const buAcik = acik === k;
    return (
      <li key={k} className="border-t border-[#CFC5B4]/70 dark:border-[#2C3C72] first:border-0">
        <button type="button" onClick={() => ac(k)} aria-expanded={buAcik} className="w-full min-h-10 flex items-start gap-2 py-1.5 text-left cursor-pointer">
          <i className={`${durumCipi(i)} mt-0.5`}>{DURUM_ADI[i.durum].toLocaleUpperCase('tr')}</i>
          <span className={`flex-1 min-w-0 text-[12.5px] leading-snug ${buAcik ? '' : 'line-clamp-2'} ${YAZI}`}>{ek?.yazi ?? i.metin}</span>
          {ek?.kimde && <span className={`shrink-0 text-[10px] mt-0.5 ${IKINCIL}`}>{kimAdi(i.kimde)}</span>}
        </button>
        {buAcik && (
          <div className="pb-2 pl-1 space-y-1.5">
            {ek?.yazi && <p className={`text-[12px] leading-snug ${YAZI}`}>{i.metin}</p>}
            {i.not && <p className={`text-[12px] leading-relaxed whitespace-pre-line ${IKINCIL}`}>{i.not}</p>}
            <p className={`text-[11px] ${IKINCIL}`}>
              {[kimAdi(i.kimde), i.konu, i.guncellendi ? `güncellendi ${neZaman(Date.parse(i.guncellendi))}` : ''].filter(Boolean).join(' · ')}
            </p>
            {i.kanit && /^https?:\/\//.test(i.kanit) && (
              <a href={i.kanit.split(/\s/)[0]} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Kanıt</a>
            )}
          </div>
        )}
      </li>
    );
  };

  const kisiAdi = (k: KimdeSatiri) => {
    const sayi = [k.calisiyor.length && `${k.calisiyor.length} çalışıyor`, k.sirada.length && `${k.sirada.length} sırada`].filter(Boolean).join(' · ');
    const git = onAjan ? () => onAjan(k.kimde) : undefined;
    return (
      <div className="flex items-baseline gap-2">
        {git
          ? <button type="button" onClick={git} className={`text-[13px] font-semibold ${YAZI} hover:text-[#F26B6F] underline-offset-2 hover:underline cursor-pointer text-left`}>{kimAdi(k.kimde)}</button>
          : <span className={`text-[13px] font-semibold ${YAZI}`}>{kimAdi(k.kimde)}</span>}
        <span className={`ml-auto shrink-0 text-[10px] font-mono ${IKINCIL}`}>{sayi}</span>
      </div>
    );
  };

  if (!anahtar) {
    return (
      <section className={`${KART} p-4 space-y-2`}>
        <p className={`text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; ajansın iş listesi okunamıyor. Anahtar "Ajans bağlantısı" bölümünde bir kez girilir.</p>
        {onGit && <button type="button" onClick={() => onGit('ajans')} className={DUGME_BOS}>Ajans bağlantısı</button>}
      </section>
    );
  }

  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex items-center gap-2">
        <p className={`flex-1 min-w-0 text-[12px] ${IKINCIL}`}>
          Ajansın iş listesi{isler?.guncellendi ? ` · güncellendi ${neZaman(Date.parse(isler.guncellendi))}` : ''}
        </p>
        <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={`${DUGME_BOS} shrink-0`}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
      </div>
      {isler?.limit && <p className={`${KART} px-4 py-2.5 text-[12px] ${YAZI}`}><b className="text-[#D6484C] dark:text-[#F26B6F]">Limit uyarısı:</b> {isler.limit.uyari}</p>}
      {dosya === 'yukleniyor' && <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Okunuyor…</p>}
      {dosya === null && <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Ajans henüz iş listesi yazmadı.</p>}
      {dosya && typeof dosya === 'object' && 'hata' in dosya && <p className={`${KART} p-4 text-[12px] ${YAZI}`}>Okunamadı ({dosya.hata}).</p>}

      {ozet && (
        <div className="grid gap-3 lg:gap-4 lg:grid-cols-3 items-start">
          {/* 1 · Kimde ne var */}
          <section className={`${KART} p-4`}>
            <div className={ETIKET}>Kimde ne var · {ozet.kimde.reduce((t, k) => t + k.calisiyor.length + k.sirada.length, 0)}</div>
            <ul className="mt-2 space-y-3">
              {ozet.kimde.filter(k => k.kimde !== 'Kemal' && k.calisiyor.length).map(k => (
                <li key={k.kimde}>
                  {kisiAdi(k)}
                  <ul className="mt-0.5">{k.calisiyor.map(i => satir(i, 'k'))}</ul>
                </li>
              ))}
            </ul>
            {(() => {
              const yalnizSirada = ozet.kimde.filter(k => k.kimde !== 'Kemal' && !k.calisiyor.length);
              const kemal = ozet.kimde.find(k => k.kimde === 'Kemal');
              const ad = (a: string, sayi?: number) => (
                <button key={a} type="button" onClick={() => onAjan?.(a)} disabled={!onAjan}
                  className={`min-h-8 inline-flex items-center gap-1 px-2 rounded-full border border-[#CFC5B4] dark:border-[#2C3C72] text-[11px] ${YAZI} hover:border-[#F26B6F] cursor-pointer disabled:cursor-default`}>
                  {kimdeAdi(a)}{sayi ? <b className="font-mono text-[10px] text-[#D6484C] dark:text-[#F26B6F]">{sayi}</b> : null}
                </button>
              );
              return (
                <div className="mt-3 pt-2 border-t border-[#CFC5B4]/70 dark:border-[#2C3C72] space-y-2">
                  {yalnizSirada.length > 0 && (
                    <div>
                      <p className={`text-[11px] ${IKINCIL}`}>İşi sırada bekleyenler (sayı: bekleyen iş)</p>
                      <div className="mt-1 flex flex-wrap gap-1">{yalnizSirada.map(k => ad(k.kimde, k.sirada.length))}</div>
                    </div>
                  )}
                  {bosta.length > 0 && (
                    <div>
                      <p className={`text-[11px] ${IKINCIL}`}>Boşta</p>
                      <div className="mt-1 flex flex-wrap gap-1">{bosta.map(a => ad(a))}</div>
                    </div>
                  )}
                  {kemal && (
                    <button type="button" onClick={() => sendenYeri.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className={`w-full flex items-baseline gap-2 text-left text-[12px] ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
                      <b>Sende</b>
                      <span className={`text-[11px] ${IKINCIL}`}>{kemal.calisiyor.length + kemal.sirada.length} iş · Senden beklenen'de</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </section>

          {/* 2 · Sırada ne var */}
          <section className={`${KART} p-4`}>
            <div className={ETIKET}>Sırada ne var</div>
            {ozet.oncelikler.map(o => {
              const k = `oncelik:${o.is.id}`;
              const buAcik = acik === k;
              return (
                <div key={o.is.id} className="mt-2 rounded-xl border border-[#F26B6F]/60 bg-[#F3EFE8] dark:bg-[#17345A] p-3">
                  <button type="button" onClick={() => ac(k)} aria-expanded={buAcik} className="w-full flex items-start gap-2 text-left cursor-pointer">
                    <i className="not-italic shrink-0 mt-0.5 px-1.5 py-0.5 rounded bg-[#F26B6F] text-white text-[9px] font-mono font-bold tracking-wider">ÖNCELİK</i>
                    <span className={`flex-1 min-w-0 text-[12.5px] leading-snug ${buAcik ? '' : 'line-clamp-2'} ${YAZI}`}>{o.is.metin}</span>
                    {buAcik ? <ChevronDown className="w-4 h-4 text-[#F26B6F] shrink-0" /> : <ChevronRight className="w-4 h-4 text-[#CFC5B4] shrink-0" />}
                  </button>
                  {o.adimlar.length > 0 && (
                    <ol className="mt-2 space-y-1">
                      {o.adimlar.map((a, n) => (
                        <li key={a.no} className="flex items-start gap-2 text-[12px] leading-snug">
                          <b className={`w-5 shrink-0 text-right font-mono tabular-nums ${IKINCIL}`}>{n + 1}</b>
                          {a.is
                            ? <>
                                <span className={`flex-1 min-w-0 line-clamp-2 ${a.is.durum === 'bitti' ? `line-through ${IKINCIL}` : YAZI}`} title={a.is.metin}>not {a.no} · {notMetni(a.is)}</span>
                                <span className={`shrink-0 max-w-[40%] text-right text-[10px] leading-tight ${a.is.durum === 'calisiyor' ? 'text-[#D6484C] dark:text-[#F26B6F] font-semibold' : IKINCIL}`}>{a.is.durum === 'bitti' ? 'bitti' : `${DURUM_ADI[a.is.durum].toLocaleLowerCase('tr')} · ${kimAdi(a.is.kimde)}`}</span>
                              </>
                            : <span className={`flex-1 ${IKINCIL}`}>not {a.no} · iş listesinde yok</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
            <div className={`mt-3 ${ETIKET}`}>{ozet.oncelikler.length ? 'Ardından' : 'Ajansta sırada'} · {ozet.sirada.length}</div>
            {ozet.sirada.length
              ? <ul className="mt-1">{kisalt('sirada', ozet.sirada).map(i => satir(i, 's', { kimde: true }))}</ul>
              : <p className={`mt-1 text-[12px] ${IKINCIL}`}>Ajansta sırada bekleyen iş yok.</p>}
            {dahaFazla('sirada', ozet.sirada)}
          </section>

          {/* 3 · Senden beklenen */}
          <section ref={sendenYeri} className={`${KART} p-4 scroll-mt-20`}>
            <div className={ETIKET}>Senden beklenen</div>
            {bildirimler && (
              <button type="button" onClick={() => onGit?.('onay')} className="mt-2 w-full flex items-center gap-3 p-3 rounded-xl bg-[#F3EFE8] dark:bg-[#17345A] text-left hover:ring-1 hover:ring-[#F26B6F] cursor-pointer">
                <Inbox className="w-5 h-5 shrink-0 text-[#F26B6F]" />
                <span className="flex-1 min-w-0">
                  <span className={`block text-[13px] font-semibold ${YAZI}`}>{toplamOnay ? `Onay bekleyenler · ${toplamOnay}` : 'Onayını bekleyen bir şey yok'}</span>
                  {onayBildirimleri.length > 0 && <span className={`block text-[11px] leading-snug ${IKINCIL}`}>{onayBildirimleri.map(b => `${b.sayi} ${b.baslik.toLocaleLowerCase('tr')}`).join(' · ')}</span>}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0 text-[#F26B6F]" />
              </button>
            )}
            <div className={`mt-3 ${ETIKET}`}>Sendeki işler · {ozet.senden.length}</div>
            {ozet.senden.length
              ? <ul className="mt-1">{kisalt('senden', ozet.senden, 8).map(i => satir(i, 'b'))}</ul>
              : <p className={`mt-1 text-[12px] ${IKINCIL}`}>Senden beklenen iş yok.</p>}
            <div className="mt-1 flex flex-wrap items-center gap-x-3">
              {dahaFazla('senden', ozet.senden, 8)}
              {onGit && <button type="button" onClick={() => onGit('isler')} className={`mt-1 text-[11px] font-semibold underline cursor-pointer ${IKINCIL}`}>İşler ve takvim'de aç</button>}
            </div>
          </section>
        </div>
      )}

      {/* Eski iş akışı tuvali: sayfanın altında, açılır */}
      <section ref={cizimYeri} className={`${KART} p-3 lg:p-4 scroll-mt-20`}>
        <button type="button" onClick={() => setCizimAcik(a => !a)} aria-expanded={cizimAcik} className="w-full min-h-9 flex items-center gap-2 text-left cursor-pointer">
          <span className={`flex-1 ${ETIKET}`}>Akış çizimi</span>
          <span className={`text-[11px] ${IKINCIL}`}>Resmi akış · KKM ekranları</span>
          {cizimAcik ? <ChevronDown className="w-4 h-4 text-[#F26B6F] shrink-0" /> : <ChevronRight className="w-4 h-4 text-[#CFC5B4] shrink-0" />}
        </button>
        {cizimAcik && <div className="mt-2"><IsAkisi onGit={onGit} onAjan={onAjan} odak={odak} /></div>}
      </section>
    </div>
  );
};

export default IsAkisiSayfasi;
