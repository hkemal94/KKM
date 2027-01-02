import React from 'react';
import type { Item, AreaType } from '../../types';
import { OyunStudyo } from './OyunStudyo';

/**
 * Oyun sekmesinin kabuğu.
 *
 * Eski otel simülasyonu (#simulasyon ile açılan gizli prototip) SİLİNDİ
 * (29 Eylül, Kemal: "arka tarafta kullanmadığımız ne varsa sil"). Açıldığında
 * 70'ten fazla otel kişisini vikiye yeniden yazıyordu. Oyun ayrı bir depoda
 * (hkemal94/TheImperialKemskoy); burada yalnız stüdyo var.
 */

export interface OyunEkraniProps {
  items: Item[];
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  /** Sayfa ve ayrıntısı (Yapılacaklar'da satırın kodu) */
  onGit?: (hedef: string, ayrinti?: string) => void;
  onSelectArea?: (area: AreaType, itemId?: string) => void;
  /** Aramadan seçilen oyun ya da oyunun kaydı */
  acilacak?: string | null;
  onAcildi?: () => void;
}

export const OyunEkrani: React.FC<OyunEkraniProps> = (p) => (
  <OyunStudyo
    items={p.items}
    onAddItem={p.onAddItem}
    onUpdateItem={p.onUpdateItem}
    onSelectArea={p.onSelectArea}
    onDeleteItem={p.onDeleteItem}
    onGit={p.onGit}
    acilacak={p.acilacak}
    onAcildi={p.onAcildi}
  />
);

export default OyunEkrani;
