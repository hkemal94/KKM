/**
 * İçeriğin önizleme resimleri (6 Aralık, Kemal: "Görmüyorum ki bunları"). Ajans `kkm/icerik.json`'daki satıra isteğe bağlı
 * `onizleme` yazar: ajans deposunda resim yolu, ör. "icerik-onizleme/ic-abc.jpg"; çok sayfalı gönderide `onizlemeler` dizisi.
 * Resim önce `gece-turu-gorseller` dalında, yoksa ana dalda aranır. Saf. Test: `icerikTakvimi.test.ts`.
 */

interface OnizlemeSatiri { onizleme?: unknown; onizlemeler?: unknown }

/** Satırın resim yolları, sırayla; yoksa boş dizi. Baştaki "/" atılır, tekrar eden yol bir kez. */
export function onizlemeYollari(s: OnizlemeSatiri): string[] {
  const ham = Array.isArray(s.onizlemeler) && s.onizlemeler.some(x => typeof x === 'string' && x.trim())
    ? s.onizlemeler : [s.onizleme];
  const yollar = ham.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim().replace(/^\/+/, ''));
  return [...new Set(yollar)];
}
