import { Pause, Play } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { APP_NAME } from '@/config';
import { LanguageLinks } from '@/ui/language';
import { NIGHT_WINDOWS } from '@/signin/night-windows';
import { t } from '@/lib/i18n';

const FOOT = t('Only people invited by this server’s owner can sign in.');

interface NightSceneProps {
  /** Shown on the main sign-in page only. */
  headline?: ReactNode;
  children: ReactNode;
}

/**
 * The page behind every sign-in form. Always dark, whatever theme the app uses. The picture is decoration:
 * the page is black and complete without it.
 */
export function NightScene({ headline, children }: NightSceneProps) {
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
      className="relative isolate flex min-h-dvh flex-col bg-black text-[#e8eae9] lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(448px,42vw,608px)]"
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
        <div className="absolute inset-0 bg-black/70 lg:hidden" />
        <div className="absolute inset-0 hidden bg-[linear-gradient(180deg,rgb(0_0_0/.7)_0%,rgb(0_0_0/.35)_38%,transparent_55%)] lg:block" />
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,transparent_36%,rgb(0_0_0/.74)_60%,rgb(0_0_0/.92)_100%)] lg:block" />
      </div>

      <div className="px-6 pt-6 lg:px-12 lg:pt-11">
        <p className="flex items-center gap-3 text-[22px] leading-8 font-bold tracking-[-0.02em] lg:text-[26px] lg:leading-9">
          <img src="/icon.svg" alt="" className="size-10 lg:size-12" />
          {APP_NAME}
        </p>
        {headline && <div className="mt-12 hidden lg:block">{headline}</div>}
      </div>

      <div className="flex flex-1 flex-col px-6 sm:px-12 lg:min-h-dvh lg:pr-20 lg:pl-12">
        <main className="my-auto w-full max-w-[416px] py-8 max-lg:mx-auto lg:pt-16">{children}</main>
        <p className="w-full max-w-[416px] pb-6 text-[12px] leading-4 text-[#e8eae9]/75 max-lg:mx-auto">
          {FOOT} <LanguageLinks />
        </p>
      </div>

      {/* Last in the page, so the keyboard reaches the form first. */}
      {loaded && (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? t('Play background movement') : t('Pause background movement')}
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-[10px] bg-white/6 text-[#e8eae9]/70 transition-colors hover:bg-white/12 hover:text-[#e8eae9] motion-reduce:hidden lg:top-10"
        >
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
