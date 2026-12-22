import React from 'react';
import { useYeniSurum } from '../../lib/yeniSurum';

/** KKM'nin yeni sürümü yayına çıktıysa altta küçük şerit; basılınca sayfa yenilenir */
export const YeniSurumSeridi: React.FC = () => {
  const yeni = useYeniSurum();
  if (!yeni) return null;
  return (
    <div role="status" className="fixed z-[55] left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 flex items-center gap-3 rounded-full bg-[#0E1C4F] dark:bg-[#3A3A3A] text-white pl-4 pr-1.5 py-1.5 text-[13px] whitespace-nowrap shadow-[0_10px_26px_-10px_rgba(0,0,0,0.5)]">
      <span>KKM yenilendi</span>
      <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-[#F26B6F] px-4 min-h-9 font-semibold cursor-pointer">Yenile</button>
    </div>
  );
};
