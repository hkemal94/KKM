import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { acilisOlcusu, acilisYeri, enCok, sinirda, yakinlastir, type Boy, type Yakinlik } from '../../lib/gorselYakinlik';

/**
 * Büyük görünümde yakınlaşan görsel (24 Kasım, Kemal: pulu büyük incelemek). KKM'deki bütün büyütmeler bunu kullanır.
 * Tekerlek ya da tıklama (telefonda çift dokunuş, iki parmak) yakınlaştırır, sürükleyince kayar; görsel kenarından öteye
 * kaçmaz. Yakın değilken yana kaydırma `onKaydir`'ı çağırır (öbür görsele geçiş). Görselin dışındaki boşluğa
 * tıklama `onBosTik`'i çağırır. İnce uzun görsel sahnenin enine oturur (22 Aralık); onda tekerlek aşağı kaydırır,
 * Ctrl + tekerlek yakınlaştırır. Ölçü `lib/gorselYakinlik.ts`'te. Kayda bir şey yazılmaz.
 */
export interface YakinlasanGorselTutamagi {
  yakinlastir: (carpan: number) => void;
  sifirla: () => void;
  /** Aşağı (+) ya da yukarı (-) kaydırır, piksel */
  kaydir: (dy: number) => void;
}

interface Ozellikler {
  adres: string;
  alt: string;
  onKaydir?: (yon: 1 | -1) => void;
  onBosTik?: () => void;
  onOlcek?: (olcek: number) => void;
  /** Görsel ince uzunsa ve aşağı kayıyorsa true */
  onUzun?: (uzun: boolean) => void;
  onHata?: () => void;
  className?: string;
  gorselSinifi?: string;
}
type Nokta = { x: number; y: number };
const orta = (a: Nokta, b: Nokta): Nokta => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const uzaklik = (a: Nokta, b: Nokta) => Math.hypot(a.x - b.x, a.y - b.y);

export const YakinlasanGorsel = React.forwardRef<YakinlasanGorselTutamagi, Ozellikler>(
  ({ adres, alt, onKaydir, onBosTik, onOlcek, onUzun, onHata, className = '', gorselSinifi = '' }, ref) => {
    const sahne = useRef<HTMLDivElement>(null);
    const resim = useRef<HTMLImageElement>(null);
    const [d, setD] = useState<Yakinlik>({ s: 1, x: 0, y: 0 });
    const [olcu, setOlcu] = useState<(Boy & { uzun: boolean }) | null>(null);
    const dRef = useRef(d);
    dRef.current = d;
    const olcuRef = useRef(olcu);
    olcuRef.current = olcu;
    // Ekrandaki parmaklar / fare: pointerId → konum
    const isaretler = useRef(new Map<number, Nokta>());
    // Son tıklamanın zamanı ve yeri (telefonda dblclick gelmeyebilir)
    const sonTik = useRef<{ t: number; x: number; y: number } | null>(null);
    const hareket = useRef<{ baslangic: Nokta; kaydi: boolean; ikiParmak?: boolean; tutam?: { mesafe: number; s: number }; hiz: Nokta; zaman: number } | null>(null);
    const bosta = useRef(false);
    const suzulme = useRef(0);
    const suzulmeyiDurdur = () => { cancelAnimationFrame(suzulme.current); suzulme.current = 0; };

    const sahneBoyu = (): Boy => ({ w: sahne.current?.clientWidth || 1, h: sahne.current?.clientHeight || 1 });
    /** Sahnenin ortasına göre bir noktanın konumu */
    const ortayaGore = (x: number, y: number): Nokta => {
      const r = sahne.current?.getBoundingClientRect();
      return r ? { x: x - (r.left + r.width / 2), y: y - (r.top + r.height / 2) } : { x: 0, y: 0 };
    };
    const kaydir = useCallback((dx: number, dy: number) => {
      const g = olcuRef.current;
      if (g) setD(o => sinirda({ ...o, x: o.x + dx, y: o.y + dy }, sahneBoyu(), g));
    }, []);
    /** Ölçeği değiştir; (px, py) noktasının altındaki yer yerinde kalsın */
    const olcekle = useCallback((yeniS: number, p: Nokta = { x: 0, y: 0 }) => {
      const g = olcuRef.current, r = resim.current;
      if (g && r) setD(o => yakinlastir(o, yeniS, p, sahneBoyu(), g, enCok(g, { w: r.naturalWidth, h: r.naturalHeight })));
    }, []);

    useImperativeHandle(ref, () => ({
      yakinlastir: (carpan: number) => { suzulmeyiDurdur(); olcekle(dRef.current.s * carpan); },
      sifirla: () => { suzulmeyiDurdur(); if (olcuRef.current) setD(acilisYeri(sahneBoyu(), olcuRef.current)); },
      kaydir: (dy: number) => { suzulmeyiDurdur(); kaydir(0, -dy); },
    }), [olcekle, kaydir]);

    /** Görsel inince (ya da ekran dönünce) ölçüsü; ilk ölçüde açılış yerine gider */
    const olc = useCallback(() => {
      const r = resim.current;
      if (!r?.complete || !r.naturalWidth && !r.naturalHeight && !r.currentSrc) return;
      const s = sahneBoyu(), g = acilisOlcusu(s, { w: r.naturalWidth, h: r.naturalHeight }), ilk = !olcuRef.current;
      olcuRef.current = g;
      setOlcu(g);
      setD(o => (ilk ? acilisYeri(s, g) : sinirda(o, s, g)));
    }, []);
    // Yeni görselde yakınlık sıfırlanır
    useLayoutEffect(() => { suzulmeyiDurdur(); olcuRef.current = null; setOlcu(null); setD({ s: 1, x: 0, y: 0 }); }, [adres]);
    useEffect(() => {
      const el = sahne.current;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const g = new ResizeObserver(() => { if (olcuRef.current) olc(); });
      g.observe(el);
      return () => { g.disconnect(); suzulmeyiDurdur(); };
    }, [olc]);
    useEffect(() => { onOlcek?.(d.s); }, [d.s, onOlcek]);
    const uzun = !!olcu?.uzun;
    useEffect(() => { onUzun?.(uzun); }, [uzun, onUzun]);

    // Tekerlek ve Safari'nin sayfa yakınlaştırması: sayfa oynamasın diye pasif olmayan dinleyiciler
    useEffect(() => {
      const el = sahne.current;
      if (!el) return;
      const tekerlek = (e: WheelEvent) => {
        e.preventDefault();
        suzulmeyiDurdur();
        const kat = e.deltaMode === 1 ? 32 : 1; // Firefox satır satır sayar
        if (olcuRef.current?.uzun && !e.ctrlKey && !e.metaKey) kaydir(-e.deltaX * kat, -e.deltaY * kat);
        else olcekle(dRef.current.s * Math.exp(-e.deltaY * kat * (e.ctrlKey ? 0.008 : 0.0022)), ortayaGore(e.clientX, e.clientY));
      };
      const dur = (e: Event) => e.preventDefault();
      el.addEventListener('wheel', tekerlek, { passive: false });
      el.addEventListener('gesturestart', dur, { passive: false });
      return () => { el.removeEventListener('wheel', tekerlek); el.removeEventListener('gesturestart', dur); };
    }, [olcekle, kaydir]);

    const asagi = (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      suzulmeyiDurdur();
      bosta.current = false;
      isaretler.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const n = [...isaretler.current.values()];
      if (n.length === 1) {
        hareket.current = { baslangic: n[0], kaydi: false, hiz: { x: 0, y: 0 }, zaman: e.timeStamp };
      } else if (n.length === 2 && hareket.current) {
        hareket.current.tutam = { mesafe: uzaklik(n[0], n[1]) || 1, s: dRef.current.s };
        hareket.current.kaydi = hareket.current.ikiParmak = true;
      }
    };

    const tasi = (e: React.PointerEvent) => {
      const onceki = isaretler.current.get(e.pointerId), h = hareket.current;
      if (!onceki || !h) return;
      const once = [...isaretler.current.values()];
      const yeni = { x: e.clientX, y: e.clientY };
      isaretler.current.set(e.pointerId, yeni);
      const n = [...isaretler.current.values()];
      if (n.length >= 2 && h.tutam) {
        // Parmakların ortası kayınca görsel de kayar, arası açılınca o noktadan yakınlaşır
        const a = orta(once[0], once[1]), b = orta(n[0], n[1]);
        kaydir(b.x - a.x, b.y - a.y);
        olcekle(h.tutam.s * (uzaklik(n[0], n[1]) / h.tutam.mesafe), ortayaGore(b.x, b.y));
        return;
      }
      if (uzaklik(yeni, h.baslangic) > 6) h.kaydi = true;
      const dx = yeni.x - onceki.x, dy = yeni.y - onceki.y, sure = Math.max(1, e.timeStamp - h.zaman);
      h.hiz = { x: h.hiz.x * 0.6 + (dx / sure) * 0.4, y: h.hiz.y * 0.6 + (dy / sure) * 0.4 };
      h.zaman = e.timeStamp;
      kaydir(dx, dy);
    };

    /** Bırakınca süzülerek durur (uzun görselde sayfa kaydırır gibi) */
    const suzul = (hiz: Nokta) => {
      let son = performance.now(), v = hiz;
      const adim = (t: number) => {
        const sure = Math.min(40, t - son);
        son = t;
        kaydir(v.x * sure, v.y * sure);
        const azalma = Math.exp(-sure / 325);
        v = { x: v.x * azalma, y: v.y * azalma };
        suzulme.current = Math.hypot(v.x, v.y) > 0.03 ? requestAnimationFrame(adim) : 0;
      };
      suzulme.current = requestAnimationFrame(adim);
    };

    const yukari = (e: React.PointerEvent) => {
      const h = hareket.current;
      isaretler.current.delete(e.pointerId);
      if (isaretler.current.size > 0) {
        // İki parmaktan biri kalktı: kalanla kaydırma sürer, yana geçiş sayılmaz
        if (h) { h.tutam = undefined; h.hiz = { x: 0, y: 0 }; }
        return;
      }
      hareket.current = null;
      if (!h) return;
      const dx = e.clientX - h.baslangic.x, dy = e.clientY - h.baslangic.y;
      // Yakın değilken yana kaydırma: öbür görsel
      if (dRef.current.s === 1 && !h.ikiParmak && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        onKaydir?.(dx < 0 ? 1 : -1);
        return;
      }
      if (h.kaydi) {
        if (Math.hypot(h.hiz.x, h.hiz.y) > 0.1 && e.timeStamp - h.zaman < 80 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) suzul(h.hiz);
        return;
      }
      // Kaymadan bırakılan tıklama: görselin dışındaysa kapat (`tik`; pencere tıklama bitmeden kalkarsa altındaki düğme basılır)
      const r = resim.current?.getBoundingClientRect();
      const icinde = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!icinde) { sonTik.current = null; bosta.current = true; return; }
      // Fareyle tek tıklama, parmakla art arda iki dokunuş: yakınlaş ya da geri dön
      const once = sonTik.current, artArda = !!once && e.timeStamp - once.t < 320 && Math.hypot(e.clientX - once.x, e.clientY - once.y) < 30;
      sonTik.current = { t: e.timeStamp, x: e.clientX, y: e.clientY };
      if (e.pointerType === 'mouse' ? artArda : !artArda) return;
      if (e.pointerType !== 'mouse') sonTik.current = null;
      olcekle(dRef.current.s > 1 ? 1 : 2.5, ortayaGore(e.clientX, e.clientY));
    };
    const tik = () => { if (bosta.current) { bosta.current = false; onBosTik?.(); } };

    const kayar = d.s > 1 || uzun;
    return (
      <div ref={sahne} onPointerDown={asagi} onPointerMove={tasi} onPointerUp={yukari} onClick={tik}
        onPointerCancel={e => { isaretler.current.delete(e.pointerId); hareket.current = null; }}
        className={`relative overflow-hidden select-none touch-none ${kayar ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'} ${className}`}>
        {/* Boyu gerçekten büyür (ölçekleme değil): telefonda da yakınken net kalır */}
        <img key={adres} ref={resim} src={adres} alt={alt} draggable={false} onLoad={olc} onError={onHata}
          className={`pointer-events-none absolute left-1/2 top-1/2 max-w-none max-h-none rounded-sm shadow-2xl ${olcu ? '' : 'opacity-0'} ${gorselSinifi}`}
          style={olcu ? { width: olcu.w * d.s, height: olcu.h * d.s, transform: `translate(-50%, -50%) translate(${d.x}px, ${d.y}px)` } : undefined} />
      </div>
    );
  },
);
YakinlasanGorsel.displayName = 'YakinlasanGorsel';
