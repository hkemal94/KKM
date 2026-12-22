import React, { useState } from 'react';
import { Send } from 'lucide-react';
import type { Item } from '../types';
import { anahtariOku } from '../lib/oyunAyarlari';
import { DenetciNotuYazilamadi, yaziTuru, yaziyiGonder } from '../lib/yaziAjansa';

/**
 * "Kanon Denetçisi'ne gönder" düğmesi (Blog ve Kitap ekranlarında, `lib/yaziAjansa.ts`).
 * 2 Kasım: yeni ajan kadrosunda Yazı Editörü yok; yazım, akış ve tutarlılık
 * notunu Kanon Denetçisi bırakır (Kemal). Kayıttaki alan adı değişmedi.
 * Yalnız Kemal basınca çalışır; gönderilince yazının kaydına
 * `metadata.yaziEditorunuGonderildi` yazılır ve düğme "Yeniden gönder" olur.
 */
export const YaziEditorunuGonder: React.FC<{ yazi: Item; onUpdateItem: (item: Item) => Promise<void> }> = ({ yazi, onUpdateItem }) => {
  const [gidiyor, setGidiyor] = useState(false);
  const [hata, setHata] = useState('');
  // Yazı ajansa gidip sonraki adım düştüyse bu oturumda yeniden gönderilmez: -2 kopya açılmasın
  const [gitti, setGitti] = useState(false);
  const tur = yaziTuru(yazi);
  if (!tur) return null;

  const onceki = yazi.metadata?.yaziEditorunuGonderildi as string | undefined;
  const anahtar = anahtariOku();

  const gonder = async () => {
    if (gidiyor || gitti) return;
    if (!anahtar) { setHata('Önce ajans bağlantısını kur (Ajans bağlantısı\'ndaki GitHub anahtarı).'); return; }
    setGidiyor(true);
    setHata('');
    try {
      // 1. adım: yazı ve denetçi notu ajansa gider
      let zaman: string;
      let notYok = false;
      try {
        ({ zaman } = await yaziyiGonder(anahtar, yazi, tur));
      } catch (e) {
        if (!(e instanceof DenetciNotuYazilamadi)) {
          setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`);
          return;
        }
        // 4 Kasım: yazı gitti, yalnız not düştü. İşaret yine yazılır; sayfa
        // yenilense de düğme "Gönderildi" kalsın, yeniden kopya açılmasın.
        zaman = e.zaman;
        notYok = true;
      }
      if (notYok) setGitti(true);
      // 2. adım: yazının kaydına gönderim işareti
      try {
        await onUpdateItem({ ...yazi, metadata: { ...(yazi.metadata || {}), yaziEditorunuGonderildi: zaman } });
        if (notYok) setHata('Yazı gitti, denetçi notu yazılamadı. Yeniden gönderme.');
      } catch {
        setGitti(true);
        setHata(notYok ? 'Yazı gitti; denetçi notu ve işaret yazılamadı. Yeniden gönderme.' : 'Yazı ajansa gitti; işaret yazılamadı. Yeniden gönderme.');
      }
    } finally {
      setGidiyor(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void gonder()}
        disabled={gidiyor || gitti}
        className="px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#FAF6EE] dark:hover:bg-[#2F2F2F] dark:bg-stone-900 border border-[#CFC5B4] dark:border-[#3A3A3A] text-stone-700 dark:text-[#B8B6B2] hover:text-[#F26B6F] text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        title="Metin ajansın gizli deposuna gider; Kanon Denetçisi yazım, akış ve tutarlılık notu bırakır, metni yeniden yazmaz"
      >
        <Send className="w-3.5 h-3.5" />
        <span>
          {gidiyor ? 'Gönderiliyor…' : gitti ? 'Ajansa gitti' : onceki ? `Gönderildi · ${new Date(onceki).toLocaleDateString('tr-TR')} · Yeniden gönder` : 'Kanon Denetçisi\'ne gönder'}
        </span>
      </button>
      {hata && <span className="text-[11px] text-[#B23A40] dark:text-[#F7A3A6] font-sans max-w-60">{hata}</span>}
    </div>
  );
};
