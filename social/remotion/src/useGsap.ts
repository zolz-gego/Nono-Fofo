import gsap from 'gsap';
import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/**
 * A GSAP timeline that follows Remotion's clock. GSAP's own clock never runs: every frame moves the paused
 * timeline to frame / fps, so frames rendered out of order still come out the same.
 *
 *   const ref = useGsap<HTMLDivElement>((tl) => tl.from('.tile', {y: 200, stagger: 0.08, ease: 'back.out(1.6)'}));
 *   return <div ref={ref}>…</div>;
 *
 * Selectors only match inside the ref. `build` runs once on mount, so pass a `key` to rebuild for new props.
 * Use seconds, no gsap.delayedCall / ScrollTrigger, and no random values (use Remotion's random(seed)).
 */
export const useGsap = <T extends HTMLElement | SVGElement>(build: (tl: gsap.core.Timeline, scope: T) => unknown) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const scope = useRef<T>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      timeline.current = gsap.timeline({paused: true});
      build(timeline.current, scope.current as T);
    }, scope);
    return () => {
      timeline.current = null;
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    timeline.current?.time(frame / fps, false);
  }, [frame, fps]);

  return scope;
};
