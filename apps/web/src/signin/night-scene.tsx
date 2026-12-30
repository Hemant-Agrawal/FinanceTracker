import { Pause, Play } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { APP_NAME } from '@/config';
import { LanguageLinks } from '@/ui/language';
import { NIGHT_WINDOWS } from '@/signin/night-windows';
import { t } from '@/lib/i18n';

const FOOT = t('Only people invited by this server’s owner can sign in.');

/**
 * The page behind every sign-in form. Always dark, whatever theme the app uses. The picture is decoration:
 * the page is black and complete without it.
 */
export function NightScene({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  // The lights belong to windows in the picture, so neither shows without the other.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return (
    <div
      data-theme="dark"
      data-paused={paused || hidden}
      className="relative isolate flex min-h-dvh flex-col bg-black text-[#e8eae9]"
    >
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-black">
        <img
          src="/signin-night.svg"
          alt=""
          onLoad={() => setLoaded(true)}
          className={`absolute inset-0 size-full object-cover object-left transition-opacity duration-300 ${loaded ? '' : 'opacity-0'}`}
        />
        {loaded && (
          <svg viewBox="0 0 1672 941" preserveAspectRatio="xMinYMid slice" className="absolute inset-0 size-full">
            {NIGHT_WINDOWS.map((item, index) => (
              <rect
                key={`${item.x}-${item.y}`}
                {...item}
                fill={index % 4 === 0 ? '#b9cdf2' : '#f0b866'}
                className="window-light"
                // Started at different points, so only one or two change at a time.
                style={{ animationDelay: `${index * -6.7}s` }}
              />
            ))}
          </svg>
        )}
        {/* Darkest behind the form, so its text stays readable over lit windows. */}
        <div className="absolute inset-0 bg-black/70 md:bg-[linear-gradient(90deg,transparent,rgb(0_0_0/.85)_calc(50%-240px),rgb(0_0_0/.85)_calc(50%+240px),transparent)] md:bg-transparent" />
      </div>

      <div className="mx-auto flex w-full max-w-[464px] flex-1 flex-col px-6">
        <main className="my-auto w-full py-10">
          <p className="mb-8 flex items-center justify-center gap-3 text-[22px] leading-8 font-bold tracking-[-0.02em]">
            <img src="/icon.svg" alt="" className="size-11" />
            {APP_NAME}
          </p>
          {children}
        </main>
        <p className="pb-6 text-center text-[12px] leading-4 text-[#e8eae9]/75">
          {FOOT} <LanguageLinks />
        </p>
      </div>

      {/* Last in the page, so the keyboard reaches the form first. */}
      {loaded && (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? t('Play background movement') : t('Pause background movement')}
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-[10px] bg-white/6 text-[#e8eae9]/70 transition-colors hover:bg-white/12 hover:text-[#e8eae9] motion-reduce:hidden"
        >
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
