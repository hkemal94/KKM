/**
 * Paylaşılan kısa önbellek (3 Aralık, Kemal: "bir kez oku, paylaş; Yenile her zaman taze okusun").
 * Saf iş; ağ yok, kayda hiçbir şey yazılmaz. Ajansın dosyaları için kullanan: `lib/ajansOkuma.ts`.
 *
 * - Aynı anahtar için uçuştaki istek paylaşılır: beş ekran aynı anda isterse tek istek gider.
 * - Biten sonuç `sure` boyunca bellekte durur; süre dolunca ilk isteyen yeniden okur.
 * - Hata önbelleğe alınmaz: istek düşerse kayıt silinir, sonraki isteyen yeniden dener.
 * - `taze`: bellektekini (uçuştakini de) atlar, yeni istek başlatır; ondan sonra gelenler yenisini paylaşır.
 * - `temizle`: kaydı (ya da hepsini) siler. Temizlenmiş bir isteğin sonucu sonradan gelse de
 *   belleğe yazılmaz (yazmadan önce başlamış eski okuma, yazmadan sonraki hâlin yerine geçmesin).
 */

export interface Onbellek<T> {
  al(anahtar: string, getir: () => Promise<T>, secenek?: { taze?: boolean }): Promise<T>;
  /** Anahtar verilmezse hepsi; işlev verilirse tutan anahtarlar */
  temizle(anahtar?: string | ((a: string) => boolean)): void;
  /** Bellekteki kayıt sayısı (deneme ve test için) */
  boyut(): number;
}

interface Kayit<T> { soz: Promise<T>; bitti?: number }

export function onbellekKur<T>(sure: number, saat: () => number = Date.now): Onbellek<T> {
  const kayitlar = new Map<string, Kayit<T>>();
  return {
    al(anahtar, getir, secenek = {}) {
      const var_ = kayitlar.get(anahtar);
      if (!secenek.taze && var_ && (var_.bitti === undefined || saat() - var_.bitti < sure)) return var_.soz;
      const kayit: Kayit<T> = { soz: Promise.resolve().then(getir) };
      kayitlar.set(anahtar, kayit);
      kayit.soz.then(
        () => { if (kayitlar.get(anahtar) === kayit) kayit.bitti = saat(); },
        () => { if (kayitlar.get(anahtar) === kayit) kayitlar.delete(anahtar); },
      );
      return kayit.soz;
    },
    temizle(anahtar) {
      if (anahtar === undefined) { kayitlar.clear(); return; }
      if (typeof anahtar === 'string') { kayitlar.delete(anahtar); return; }
      for (const a of [...kayitlar.keys()]) if (anahtar(a)) kayitlar.delete(a);
    },
    boyut: () => kayitlar.size,
  };
}
