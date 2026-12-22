import React from 'react';
import { ExternalLink } from 'lucide-react';
import { YAZI } from '../anasayfa/stil';

/** Sosyal medya kılavuzunun taslağı (22 Aralık); içeriği burada durmaz, yeni sekmede açılır */
const KILAVUZ = 'https://claude.ai/artifact/FBtWmUd5WAWCQKDnYzuyeF';

export const SosyalKilavuzBaglantisi: React.FC = () => (
  <a href={KILAVUZ} target="_blank" rel="noreferrer" className={`w-fit min-h-11 lg:min-h-0 flex items-center gap-1.5 text-[13px] font-semibold underline underline-offset-2 ${YAZI}`}>
    Sosyal medya kılavuzu (taslak) <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden />
  </a>
);
