import React, { useEffect, useState } from 'react';

/**
 * Öğe ekrana girdi mi (19 Aralık, Kemal: "telefonu yorabilecek üç şey düzeltilsin"): bir kez
 * göründükten sonra hep `true`. Resim yalnız ekrana yaklaşınca okunur; ekranın dışındaki satır
 * ve şeridin kaydırılmamış ucu hiçbir şey indirmez. Tarayıcı bunu bilmiyorsa hemen `true`.
 */
export function useGorunur<T extends Element>(ref: React.RefObject<T | null>, acik = true, ebeveyn = false): boolean {
  const [gorunur, setGorunur] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (gorunur || !acik) return;
    const hedef = ebeveyn ? ref.current?.parentElement : ref.current;
    if (!hedef) return;
    const g = new IntersectionObserver(k => { if (k.some(x => x.isIntersecting)) { setGorunur(true); g.disconnect(); } }, { rootMargin: '200px' });
    g.observe(hedef);
    return () => g.disconnect();
  }, [gorunur, acik, ebeveyn, ref]);
  return gorunur;
}
