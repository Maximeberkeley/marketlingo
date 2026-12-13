import { useEffect, useRef, useState } from 'react';
import leoAnimation from '@/assets/mascot/anim/leo-idle-loop.webp.asset.json';
import leoJump from '@/assets/mascot/anim/leo-done.webp.asset.json';
import leoFallback from '@/assets/mascot/leo-reference.png';
import leoCelebrating from '@/assets/mascot/leo-celebrating.png';

/** Load one transparent clip only while its opening-page placement is visible. */
type LeoSource = { animation: string; still: string };

/** Extra website clips served from /download (same 480px framing as the idle loop). */
export const WEBSITE_LEO: Record<'wave' | 'flame', LeoSource> = {
  wave: { animation: '/download/leo-wave-loop.webp', still: '/download/leo-wave-loop-still.webp' },
  flame: { animation: '/download/leo-flame-loop.webp', still: '/download/leo-flame-loop-still.webp' },
};

export function LandingLeo({ className, clip = 'idle', source, alt = 'Leo, your learning companion' }: { className: string; clip?: 'idle' | 'jump'; source?: LeoSource; alt?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [canAnimate, setCanAnimate] = useState(false);
  const [inView, setInView] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setCanAnimate(!preference.matches && document.visibilityState === 'visible');
    update();
    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    const observer = new IntersectionObserver(entries => setInView(entries.some(entry => entry.isIntersecting)));
    if (container.current) observer.observe(container.current);
    return () => { observer.disconnect(); preference.removeEventListener('change', update); document.removeEventListener('visibilitychange', update); };
  }, []);
  const animated = canAnimate && inView && !failed;
  const animation = source?.animation ?? (clip === 'jump' ? leoJump : leoAnimation).url;
  const fallback = source?.still ?? (clip === 'jump' ? leoCelebrating : leoFallback);
  return <div ref={container} className={`landing-leo ${className}`}>
    <img src={fallback} alt={alt} className={`landing-leo-static${animated && loaded ? ' invisible' : ''}`} />
    {animated && <img src={animation} alt="" aria-hidden="true" className="landing-leo-animation" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
  </div>;
}