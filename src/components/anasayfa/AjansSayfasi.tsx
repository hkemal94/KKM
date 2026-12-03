import React, { useEffect, useMemo, useState } from 'react';
import { KisaListe } from '../kabuk/KisaListe';
import { ArrowLeft, ChevronRight, ExternalLink, FileText, RefreshCw } from 'lucide-react';
import { AJANS_BELGELERI, AJANS_DEPOSU, AJANS_KLASORLERI, dosyaBasligi, klasoruOku, type AjansDosyasi } from '../../lib/ajansDeposu';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { DepoBelgesi } from '../oyun/DepoBelgesi';
import { AnahtarKarti } from '../oyun/OyunAyarlari';
import { anahtariOku } from '../../lib/oyunAyarlari';
import type { Item } from '../../types';
import { TepsiAjansaKarti } from './TepsiAjansaKarti';
import { VikiAjansaKarti } from './VikiAjansaKarti';
import { AjansKararlariKarti } from './AjansKararlariKarti';
import { SendenBeklenen, eskiOneriSayisi, kunyeGruplariniCikar, type IslerDurumu } from './SendenBeklenen';
import { isleriOku } from '../../lib/isler';
import { DUGME_BOS, ETIKET, IKINCIL, KART, YAZI } from './stil';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';

/**
 * Durum → Ajans (21 Ekim, `lib/ajansDeposu.ts`). Kems Ajans'ın bıraktığı
 * dosyalar klasör klasör listelenir; dosyaya basınca depodan okunup
 * gösterilir. Depo gizli (22 Ekim): okumak için bu tarayıcıda GitHub
 * anahtarı gerekir. Ajansın deposuna "Tepsiyi ajansa gönder" yazar
 * (`TepsiAjansaKarti`); KKM kayıtlarını yalnız "Ajansın kararlarını uygula"
 * değiştirir (`AjansKararlariKarti`, Kemal basınca).
 *
 * 2 Aralık (Kemal, KKM gezisi 8. not): sade dil; en üstte "Senden beklenen"
 * (`SendenBeklenen`); kendiliğinden giden tepsi ve viki kartları, ajansın
 * klasörleri ve anahtar ayrıntısı en altta katlı "Ayrıntı" bölümünde.
 */

type KlasorDurumu = AjansDosyasi[] | 'yukleniyor' | { hata: string };

const tarihYazisi = (t: Date) => t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

export const AjansSayfasi: React.FC<{
  items: Item[];
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onAddItem?: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  /** Onay bekleyenler'deki iş sayısı (zilden) */
  onaySayisi?: number;
  onOnayaGit?: () => void;
  onMaddeAc?: (item: Item) => void;
}> = ({ items, onUpdateItem, onDeleteItem, onAddItem, onaySayisi, onOnayaGit, onMaddeAc }) => {
  const [anahtar, setAnahtar] = useState(anahtariOku);
  const [klasorler, setKlasorler] = useState<Record<string, KlasorDurumu>>({});
  const [tur, setTur] = useState(0);
  const [acik, setAcik] = useState<{ yol: string; ad: string } | null>(null);
  const [isler, setIsler] = useState<IslerDurumu>('yukleniyor');
  const kunye = useMemo(() => kunyeGruplariniCikar(items), [items]);
  const eskiOneri = useMemo(() => eskiOneriSayisi(items), [items]);

  useEffect(() => {
    if (!anahtar) { setIsler('anahtarsiz'); return; }
    let iptal = false;
    setIsler('yukleniyor');
    isleriOku(anahtar)
      .then(d => { if (!iptal) setIsler(d ? d.isler : []); })
      .catch(e => { if (!iptal) setIsler({ hata: e instanceof Error ? e.message : String(e) }); });
    return () => { iptal = true; };
  }, [tur, anahtar]);

  useEffect(() => {
    let iptal = false;
    setKlasorler(Object.fromEntries(AJANS_KLASORLERI.map(k => [k.yol, 'yukleniyor' as const])));
    for (const k of AJANS_KLASORLERI) {
      klasoruOku(k.yol)
        .then(d => { if (!iptal) setKlasorler(o => ({ ...o, [k.yol]: d })); })
        .catch(e => { if (!iptal) setKlasorler(o => ({ ...o, [k.yol]: { hata: e instanceof Error ? e.message : String(e) } })); });
    }
    return () => { iptal = true; };
  }, [tur, anahtar]);

  if (acik) return (
    <div className="space-y-4">
      <button type="button" onClick={() => setAcik(null)} className={DUGME_BOS}><ArrowLeft className="w-3.5 h-3.5" /> Ajansın dosyaları</button>
      <h2 className={`text-[18px] font-bold ${YAZI}`}>{acik.ad}</h2>
      <DepoBelgesi depo={AJANS_DEPOSU} yollar={[acik.yol]} />
    </div>
  );

  const DosyaDugmesi: React.FC<{ yol: string; ad: string; tarih?: Date | null }> = ({ yol, ad, tarih }) => (
    <li>
      <button type="button" onClick={() => setAcik({ yol, ad })}
        className={`w-full text-left flex items-start gap-2 px-3 py-2 rounded-lg hover:bg-[#F3EFE8] dark:hover:bg-[#0B132B] ${YAZI}`}>
        <FileText className="w-4 h-4 mt-0.5 shrink-0 text-[#F26B6F]" />
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold break-words">{ad}</span>
          {tarih && <span className={`block text-[12px] ${IKINCIL}`}>{tarihYazisi(tarih)}</span>}
        </span>
      </button>
    </li>
  );

  const anahtarKarti = (
    <AnahtarKarti anahtar={anahtar} onDegis={setAnahtar}
      baslik="Ajansın deposunu açan anahtar (GitHub)" depoNotu="Kems-Ajans deposu (oyuna da göndereceksen oyunun deposu da)" />
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className={`text-[13px] ${IKINCIL} min-w-0 flex-1`}>
          KKM ile ajans arasındaki bağ. En üstte senden beklenenler; ajansın dosyaları ve teknik bilgi en altta, "Ayrıntı"da.
        </p>
        <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
      </div>

      {/* Anahtar yoksa ajans okunamaz: kurulum en üstte; varsa Ayrıntı'da (2 Aralık) */}
      {!anahtar && anahtarKarti}

      <SendenBeklenen onaySayisi={onaySayisi} onOnayaGit={onOnayaGit} eskiOneri={eskiOneri} isler={isler} kunye={kunye}
        onMaddeAc={onMaddeAc ? id => { const m = items.find(i => i.id === id); if (m) onMaddeAc(m); } : undefined} />

      <AjansKararlariKarti items={items} anahtar={anahtar} tur={tur} onUpdateItem={onUpdateItem} onDeleteItem={onDeleteItem} onAddItem={onAddItem} />

      <details className={`${KART} group`}>
        <summary className={`list-none flex items-center gap-2 px-4 py-3 cursor-pointer ${YAZI}`}>
          <ChevronRight className="w-4 h-4 shrink-0 transition-transform group-open:rotate-90" />
          <span className="text-[14px] font-semibold">Ayrıntı</span>
          <span className={`text-[12px] ${IKINCIL} min-w-0 truncate`}>anahtar, kendiliğinden gönderimler, ajansın dosyaları</span>
        </summary>
        <div className="px-4 pb-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className={`text-[13px] ${IKINCIL} min-w-0`}>
              Ajansın deposu: <span className={`font-semibold ${YAZI}`}>{AJANS_DEPOSU}</span> (gizli). Ajansın işi, sen birleştirince burada görünür.
            </p>
            <a href={depoSayfasi(AJANS_DEPOSU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> GitHub'da aç</a>
          </div>

          {anahtar && anahtarKarti}

          <TepsiAjansaKarti items={items} anahtar={anahtar} />
          <VikiAjansaKarti items={items} anahtar={anahtar} />

          <div className="grid gap-4 md:grid-cols-2">
            {AJANS_KLASORLERI.map(k => {
              const d = klasorler[k.yol] ?? 'yukleniyor';
              return (
                <section key={k.yol} className={`${KART} px-4 py-4 space-y-2 min-w-0`}>
                  <div>
                    <div className={ETIKET}>{k.ad}</div>
                    <p className={`text-[12px] ${IKINCIL}`}>{k.aciklama}</p>
                  </div>
                  {d === 'yukleniyor' && <p className={`text-[13px] ${IKINCIL}`}>Okunuyor…</p>}
                  {typeof d === 'object' && 'hata' in d && <p className={`text-[13px] ${YAZI}`}>Okunamadı ({d.hata}).</p>}
                  {Array.isArray(d) && (d.length
                    ? <KisaListe className="-mx-1" dugmeClassName="px-2">{d.map(f => <DosyaDugmesi key={f.yol} yol={f.yol} ad={dosyaBasligi(f.ad)} tarih={f.tarih} />)}</KisaListe>
                    : <p className={`text-[13px] ${IKINCIL}`}>Henüz dosya yok.</p>)}
                </section>
              );
            })}
          </div>

          <section className={`${KART} px-4 py-4 space-y-2`}>
            <div className={ETIKET}>Ajansın belgeleri</div>
            <KisaListe className="-mx-1" dugmeClassName="px-2">{AJANS_BELGELERI.map(b => <DosyaDugmesi key={b.yol} yol={b.yol} ad={b.ad} />)}</KisaListe>
          </section>
        </div>
      </details>
    </div>
  );
};

export default AjansSayfasi;
