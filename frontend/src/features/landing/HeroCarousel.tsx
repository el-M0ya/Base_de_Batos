import { useEffect, useState, type ReactNode } from 'react';
import { useMediaQuery } from '../../shared/hooks/useMediaQuery';
import { messages } from '../../shared/i18n/messages';
import deadlift from './images/deadlift.jpg';
import kettlebell from './images/kettlebell.jpg';
import pullUp from './images/pull-up.jpg';
import styles from './HeroCarousel.module.css';

const t = messages.landing.carousel;

/** Time each photo stays on screen, in milliseconds. */
const SLIDE_INTERVAL_MS = 4000;

/** Photos shown in the carousel, in order. */
const SLIDES = [
  { src: deadlift, alt: t.deadlift },
  { src: pullUp, alt: t.pullUp },
  { src: kettlebell, alt: t.kettlebell },
] as const;

/** Users who asked the system for less motion get no automatic rotation. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Props of `HeroCarousel`. */
export interface HeroCarouselProps {
  /** Content laid over the frame (the distribution card). */
  children?: ReactNode;
}

/**
 * Rotating training photos inside the slanted violet frame of the landing page.
 *
 * @remarks
 * Every photo is always in the page; only the active one is visible, so the
 * change is a CSS fade. The timer restarts whenever the active photo changes,
 * so a click on a dot gives that photo its full time on screen.
 *
 * @param props - Carousel props.
 */
export function HeroCarousel({ children }: HeroCarouselProps) {
  const [active, setActive] = useState(0);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(
      () => setActive((current) => (current + 1) % SLIDES.length),
      SLIDE_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [active, reducedMotion]);

  return (
    <section className={styles.carousel} aria-label={t.label}>
      <div className={styles.glow} aria-hidden="true">
        <div className={styles.frame} />
      </div>

      <div className={styles.viewport}>
        {SLIDES.map((slide, index) => (
          <div
            key={slide.src}
            className={index === active ? `${styles.slide} ${styles.slideActive}` : styles.slide}
            aria-hidden={index !== active}
          >
            <img src={slide.src} alt={slide.alt} />
          </div>
        ))}
      </div>

      <div className={styles.dots}>
        {SLIDES.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            className={index === active ? `${styles.dot} ${styles.dotActive}` : styles.dot}
            aria-label={t.goTo(index + 1, SLIDES.length)}
            aria-pressed={index === active}
            onClick={() => setActive(index)}
          />
        ))}
      </div>

      {children}
    </section>
  );
}
