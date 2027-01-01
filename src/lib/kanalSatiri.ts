import { gunFarki, type Olcum } from './profilSayilari';

/**
 * Profil kartındaki tek sayı tablosunun satırı (27 Aralık, Kemal: "rakamları daha normal bir şekilde görelim, iki kere YouTube
 * falan yazmasın"). Kanal başına bir satır: canlı okunan sayı varsa o, yoksa elle girilen son ölçüm. Saf; hiçbir şey yazılmaz.
 */

/** YouTube, Instagram ya da Threads'ten bugün okunan; gelmeyen sayı boş */
export interface CanliSayi {
  takipci?: number;
  takipciGizli?: boolean;
  /** YouTube kanalın toplamını, Instagram son günlerinkini verir (`goruntulenmeGunu`) */
  goruntulenme?: number;
  /** Görüntülenme toplam değilse kaç günün olduğu */
  goruntulenmeGunu?: number;
  /** Satırın altında görünecek durum: bağlı değil, okunuyor, hata, anahtar uyarısı */
  not?: string;
  /** Kemal'in bir şey yapması gerekiyor (yanlış hesap, biten anahtar): not vurgulu yazılır */
  uyari?: true;
}

export interface KanalSatiri {
  takipci?: number;
  takipciGizli?: boolean;
  goruntulenme?: number;
  goruntulenmeGunu?: number;
  /** Elle girilen sayı erişimdir, görüntülenme değil; satırda adıyla yazılır */
  erisim?: number;
  /** Takipçinin son 7 gündeki değişimi */
  hafta?: number;
  /** Takipçi elle girildiyse ölçüm günü, YYYY-AA-GG; canlıysa boş */
  olcumGunu?: string;
  not?: string;
  uyari?: true;
}

const son = (l: Olcum[], ad: 'takipci' | 'erisim') => l.filter(o => o[ad] !== undefined).at(-1);

/**
 * Yedi gün önceki takipçiyle fark. Karşılaştırılan ölçüm 7–13 gün eski olmalı; yoksa boş kalır, tahmin edilmez.
 * Bugünkü değer canlıysa bugüne, elle girildiyse ölçümün kendi gününe göre bakılır.
 */
export function haftalikFark(olcumler: Olcum[], deger: number | undefined, gun: string): number | undefined {
  if (deger === undefined) return undefined;
  const eski = olcumler.filter(o => o.takipci !== undefined && gunFarki(o.tarih, gun) >= 7 && gunFarki(o.tarih, gun) < 14).at(-1);
  return eski ? deger - eski.takipci! : undefined;
}

export function kanalSatiri(olcumler: Olcum[] | undefined, canli: CanliSayi | undefined, bugun: string): KanalSatiri {
  const l = [...(olcumler || [])].sort((a, b) => a.tarih.localeCompare(b.tarih));
  const elle = son(l, 'takipci'), erisim = canli?.goruntulenme === undefined ? son(l, 'erisim')?.erisim : undefined;
  const canliVar = canli?.takipci !== undefined || !!canli?.takipciGizli;
  const takipci = canliVar ? canli?.takipci : elle?.takipci;
  const hafta = haftalikFark(l, takipci, canliVar ? bugun : elle?.tarih ?? bugun);
  return {
    ...(takipci !== undefined ? { takipci } : {}),
    ...(canli?.takipciGizli ? { takipciGizli: true } : {}),
    ...(canli?.goruntulenme !== undefined ? { goruntulenme: canli.goruntulenme, ...(canli.goruntulenmeGunu ? { goruntulenmeGunu: canli.goruntulenmeGunu } : {}) } : {}),
    ...(erisim !== undefined ? { erisim } : {}),
    ...(hafta !== undefined ? { hafta } : {}),
    ...(!canliVar && elle ? { olcumGunu: elle.tarih } : {}),
    ...(canli?.not ? { not: canli.not } : {}),
    ...(canli?.uyari ? { uyari: true as const } : {})
  };
}

/**
 * Canlı okunan takipçilerden bugün henüz kaydedilmemiş olanlar. "7 gün" geçen haftanın sayısını ister; Kemal haftada bir
 * "Bugünkü sayıları kaydet"e basınca oluşur.
 */
export function kaydedilecekler<K extends string>(l: Array<{ kanal: K; canli?: CanliSayi; olcumler?: Olcum[] }>, bugun: string): Array<{ kanal: K; takipci: number }> {
  return l.flatMap(({ kanal, canli, olcumler }) => (canli?.takipci === undefined || olcumler?.some(o => o.tarih === bugun && o.takipci !== undefined) ? [] : [{ kanal, takipci: canli.takipci }]));
}

/** 1.234 · 12,3 B · 1,2 Mn. On binin altı tam yazılır; tam sayı ekranda üstüne gelince görünür */
export function kisaSayi(n: number): string {
  const yuvarla = (x: number) => (Math.floor(x * 10) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  if (n < 10_000) return n.toLocaleString('tr-TR');
  return n < 1_000_000 ? `${yuvarla(n / 1000)} B` : `${yuvarla(n / 1_000_000)} Mn`;
}
