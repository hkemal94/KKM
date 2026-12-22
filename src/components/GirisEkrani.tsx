/**
 * Giriş ekranı (21 Aralık, Kemal: öneri A · "Sakin kart", künye satırı
 * "Kems Company · Düzada"). Kâğıt dokulu krem zemin, pul kenarlı kart, çift ince
 * lacivert çerçeve, büyük logo, tek "Google ile bağlan" düğmesi.
 *
 * Yalnız görünüş: giriş mantığı ve hata dili `App.tsx` ve `lib/girisHatasi.ts`'te
 * (KKM #431). Pul kenarı ve doku `index.css` → "Giriş ekranı".
 */

interface Ozellikler {
  onBaglan: () => void;
  /** Google'a gidiliyor: düğme kapalı */
  yonlendiriliyor: boolean;
  /** Türkçe hata cümlesi (girisHatasiMetni) */
  hata: string | null;
  /** Ham kod: küçük, sönük ayrıntı satırı */
  ayrinti: string | null;
  /** "Pencere açılmıyorsa: bu sayfada devam et" bağlantısı */
  onBuSayfada?: () => void;
}

/** Google'ın çok renkli "G" işareti */
const GoogleIsareti = () => (
  <span className="w-[26px] h-[26px] rounded-full bg-white grid place-items-center shrink-0" aria-hidden="true">
    <svg viewBox="0 0 48 48" className="w-[15px] h-[15px]">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-2.9-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.5 0 20.1 0 24s1 7.5 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2.2 1.5-5.1 2.4-8.7 2.4-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  </span>
);

export default function GirisEkrani({ onBaglan, yonlendiriliyor, hata, ayrinti, onBuSayfada }: Ozellikler) {
  const buSayfada = onBuSayfada && !yonlendiriliyor ? (
    <button type="button" onClick={onBuSayfada} className="font-semibold underline underline-offset-[3px] cursor-pointer text-left">
      Pencere açılmıyorsa: bu sayfada devam et
    </button>
  ) : null;

  return (
    <div className="giris-zemin min-h-screen bg-krem dark:bg-[#1C1C1C] text-lacivert dark:text-[#ECECEA] font-sans flex flex-col items-center justify-center px-5 py-8">
      <main className="giris-pul relative w-full max-w-[400px] lg:max-w-[460px] p-3.5 bg-krem-acik dark:bg-[#262626]">
        <div className="giris-cerceve px-[30px] pt-11 pb-[30px] lg:px-11 lg:pt-14 lg:pb-10 text-center">
          <img src="/galeri/logolar/logo-seffaf.png" alt="Kems Company" className="block mx-auto w-[176px] lg:w-[212px] h-auto" />
          <div className="mt-[30px] text-[11px] font-semibold tracking-[0.32em] uppercase text-kiremit">Kems Company</div>
          <h1 className="mt-2 text-[24px] lg:text-[27px] font-semibold leading-[1.2] tracking-[-0.01em]">Kems Komuta Merkezi</h1>
          <div className="w-9 h-[1.5px] bg-current opacity-35 mx-auto my-[18px]" />
          <p className="text-[14px] leading-[1.65] text-[#6A5E4C] dark:text-[#B8B6B2] max-w-[290px] mx-auto mb-7">
            Komuta Merkezi Google hesabınla açılır. Kayıtların o hesabın alanında.
          </p>
          <button
            type="button"
            onClick={onBaglan}
            disabled={yonlendiriliyor}
            className="w-full h-[52px] rounded-xl flex items-center justify-center gap-3 bg-lacivert dark:bg-[#525252] text-krem text-[15px] font-semibold tracking-[0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_16px_-8px_rgba(14,28,79,0.55)] hover:opacity-90 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <GoogleIsareti />
            {yonlendiriliyor ? 'Google\'a gidiliyor…' : 'Google ile bağlan'}
          </button>
          {hata ? (
            <div role="alert" className="mt-3.5 px-3 py-2.5 rounded-[10px] border-l-[3px] border-kiremit bg-kiremit/[0.08] dark:bg-kiremit/10 text-[#9E3438] dark:text-[#F6A2A5] text-[13px] leading-[1.45] text-left space-y-1">
              <p>{hata}</p>
              {buSayfada}
            </div>
          ) : buSayfada && (
            <div className="mt-3.5 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">{buSayfada}</div>
          )}
          {ayrinti && <p className="mt-2 text-[10px] text-[#A39886] dark:text-[#908E8A] break-all">{ayrinti}</p>}
        </div>
      </main>
      <div className="relative mt-7 text-[11px] tracking-[0.22em] uppercase text-[#6A5E4C] dark:text-[#B8B6B2] opacity-80">
        Kems Company<span className="text-kiremit mx-[0.6em]">·</span>Düzada
      </div>
    </div>
  );
}
