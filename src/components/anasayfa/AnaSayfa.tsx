import React, { useEffect, useMemo, useState } from 'react';
import type { Item } from '../../types';
import type { Bildirim } from '../../lib/bildirimler';
import { kararlariOku, type OneriKarari } from '../../lib/ajanOnerileri';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { zamanlayiciOku, type Zamanlayici } from '../../lib/ajanlar';
import { geceTurunuOku, yazilarHazir, type GeceTuruDosyasi } from '../../lib/geceTuru';
import { baskaBildirimler, onayBildirimleri } from '../../lib/onaySayisi';
import { projeOyunlari } from '../../lib/projeOyunlari';
import type { SendenOkumasi } from '../../lib/yapilacaklar';
import { AdaParcasi } from './AdaParcasi';
import { AjanKutusu } from './AjanKutusu';
import { DortGun } from './DortGun';
import { Kutu } from './Kutu';
import { NotDefteri } from './NotDefteri';
import { ProjeKartlari } from './ProjeKartlari';
import { SendenBeklenen } from './SendenBeklenen';
import { Unutulanlar } from './Unutulanlar';
import { BAGLANTI, IKINCIL } from './stil';

/**
 * Ana sayfa (1 Ocak 2027, Kemal örnek ekranı onayladı; kararlar 28 Aralık). Ferah koyu: yumuşak kutular, bol boşluk.
 *
 *   Senden ne bekleniyor — onaylar ve Yapılacaklar'da cevabı beklenenler tek sırada; cevap buradan verilir
 *   Bugün ve sonraki üç gün — paylaşım, drop, özel gün; paylaşımı olmayan gün belli
 *   Oyunlar — şu an, sırada, yayın yolundaki yeri · Ajanlar · Düzada'dan bir parça
 *   Notlarım — not defteri, aynen · Unutulanlar — 14 gündür dokunulmayanlar
 *
 * Kayda ve depoya yalnız Kemal'in bastığı düğme yazar (satıra cevap, Hatırlat, not).
 */

type Hedef = 'onay' | 'notlar' | 'sendenbeklenen' | 'ajanlar' | 'oyun' | 'takvim' | 'isler' | 'icerikgonderisi';

interface Props {
  items: Item[];
  bildirimler: Bildirim[];
  senden: SendenOkumasi;
  /** Menüdeki rozetle aynı sayı */
  toplam: number;
  onGit: (hedef: Hedef, ayrinti?: string) => void;
  /** Bildirim satırına basınca zildeki gibi kendi ekranı açılır */
  onBildirim: (b: Bildirim) => void;
  /** Ajanın işine basınca Onay bekleyenler o iş açık gelir (13 Kasım) */
  onIsAc: (anahtar: string) => void;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  onUpdateItem: (item: Item) => Promise<void>;
  onMaddeAc: (item: Item) => void;
}

export const AnaSayfa: React.FC<Props> = ({ items, bildirimler, senden, toplam, onGit, onBildirim, onIsAc, onAddItem, onUpdateItem, onMaddeAc }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState<GeceTuruDosyasi | null | undefined>(undefined);
  const [zaman, setZaman] = useState<Zamanlayici | null>(null);
  const [kararlar, setKararlar] = useState<Record<string, OneriKarari>>({});

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    const okumalar = [
      geceTurunuOku(anahtar).then(t => { if (!iptal) setTur(t); }),
      kararlariOku(anahtar).then(k => { if (!iptal) setKararlar(k); }),
      zamanlayiciOku(anahtar).then(z => { if (!iptal) setZaman(z); }),
    ];
    // Görseller yazılar okununca inmeye başlar (3 Aralık); okunamayan kart kendi satırını göstermez
    void Promise.allSettled(okumalar).then(() => yazilarHazir());
    return () => { iptal = true; };
  }, [anahtar]);

  const oyunlar = useMemo(() => projeOyunlari(items), [items]);
  const baska = baskaBildirimler(bildirimler);

  return (
    <div className="grid gap-3.5 lg:gap-[18px] max-w-[1180px] mx-auto animate-in fade-in duration-300">
      <SendenBeklenen onay={onayBildirimleri(bildirimler)} senden={senden} toplam={toplam} anahtarVar={!!anahtar}
        onBildirim={onBildirim} onSatir={kod => onGit('isler', kod)} onHepsi={onGit} />
      {/* Onay olmayan uyarılar (kanon, yedek, Eksikler) sayıya girmez; zilde de durur */}
      {baska.length > 0 && (
        <p className={`flex flex-wrap items-center gap-x-5 px-1 text-[13px] ${IKINCIL}`}>
          {baska.map(b => <button key={b.tur} type="button" onClick={() => onBildirim(b)} className={`${BAGLANTI} text-left`}>{b.baslik} · {b.sayi}</button>)}
        </p>
      )}
      <DortGun items={items} anahtar={anahtar} onTakvim={() => onGit('takvim')} onIcerik={id => onGit('icerikgonderisi', id)} />
      <div className="grid gap-3.5 lg:gap-[18px] xl:grid-cols-[1.45fr_1fr]">
        <Kutu baslik="Oyunlar" git={() => onGit('oyun')} gitAdi="Tümünü aç" className="flex flex-col !pb-1">
          <ProjeKartlari oyunlar={oyunlar} onGit={() => onGit('oyun')} />
        </Kutu>
        <div className="grid gap-3.5 lg:gap-[18px] content-start xl:content-stretch xl:grid-rows-[auto_1fr] min-w-0">
          <AjanKutusu anahtar={anahtar} tur={tur} zaman={zaman} kararlar={kararlar} onAjans={() => onGit('ajanlar')} onIsAc={onIsAc} />
          <AdaParcasi items={items} onAc={onMaddeAc} />
        </div>
      </div>
      <div className="grid gap-3.5 lg:gap-[18px] xl:grid-cols-[1.45fr_1fr]">
        <Kutu baslik="Notlarım" git={() => onGit('notlar')} gitAdi="Bütün notlar">
          <NotDefteri items={items} onAddItem={onAddItem} onUpdateItem={onUpdateItem} onMaddeAc={onMaddeAc} sade />
        </Kutu>
        <Unutulanlar onSatir={kod => onGit('isler', kod)} />
      </div>
    </div>
  );
};

export default AnaSayfa;
