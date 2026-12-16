import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import strengthImage from './images/strength.jpg';
import metconImage from './images/metcon.jpg';
import mobilityImage from './images/mobility.jpg';
import styles from './LandingPage.module.css';

const t = messages.landing;
const DISCIPLINES = {
  strength: {
    label: t.disciplines.strength,
    title: t.disciplines.strengthTitle,
    description: t.disciplines.strengthDescription,
    metric: '12',
    metricLabel: t.disciplines.racks,
    image: strengthImage,
    alt: t.disciplines.strengthAlt,
  },
  metcon: {
    label: t.disciplines.metcon,
    title: t.disciplines.metconTitle,
    description: t.disciplines.metconDescription,
    metric: '400',
    metricLabel: t.disciplines.track,
    image: metconImage,
    alt: t.disciplines.metconAlt,
  },
  mobility: {
    label: t.disciplines.mobility,
    title: t.disciplines.mobilityTitle,
    description: t.disciplines.mobilityDescription,
    metric: '1:1',
    metricLabel: t.disciplines.recovery,
    image: mobilityImage,
    alt: t.disciplines.mobilityAlt,
  },
} as const;

type Discipline = keyof typeof DISCIPLINES;
const DISCIPLINE_IDS: readonly Discipline[] = ['strength', 'metcon', 'mobility'];

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Public home page (`/` without a session), from frontend_models/main page.
 *
 * @remarks
 * A static page: a header with "Iniciar sesión", a compact hero with an
 * interactive discipline selector, a training spaces bento and a direct login
 * footer. There is no sign-up link because only the administrator creates
 * accounts (RF-03).
 */
export function LandingPage() {
  const [activeDiscipline, setActiveDiscipline] = useState<Discipline>('strength');
  const disciplineStageRef = useRef<HTMLDivElement>(null);
  const discipline = DISCIPLINES[activeDiscipline];

  const resetStageTilt = useCallback(() => {
    disciplineStageRef.current?.style.setProperty('--stage-tilt-x', '0deg');
    disciplineStageRef.current?.style.setProperty('--stage-tilt-y', '0deg');
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const resetIfReduced = () => {
      if (media.matches) resetStageTilt();
    };

    resetIfReduced();
    media.addEventListener('change', resetIfReduced);
    return () => media.removeEventListener('change', resetIfReduced);
  }, [resetStageTilt]);

  const tiltStage = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') {
      return;
    }
    if (prefersReducedMotion()) {
      resetStageTilt();
      return;
    }

    const stage = disciplineStageRef.current;
    if (!stage) return;

    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    stage.style.setProperty('--stage-tilt-x', `${(-vertical * 4).toFixed(2)}deg`);
    stage.style.setProperty('--stage-tilt-y', `${(horizontal * 5).toFixed(2)}deg`);
  };

  const scrollToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({
      block: 'start',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            {t.brand}
            <span className={styles.brandDot} aria-hidden="true" />
          </Link>
          <nav className={styles.nav} aria-label={t.navigationLabel}>
            <a href="#espacios" onClick={(event) => scrollToSection(event, 'espacios')}>
              {t.spacesLink}
            </a>
            <a href="#disciplinas" onClick={(event) => scrollToSection(event, 'disciplinas')}>
              {t.disciplinesLink}
            </a>
          </nav>
          <Link to="/login" className={styles.signIn}>
            {t.signIn}
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <section id="disciplinas" className={styles.hero} aria-labelledby="landing-hero-title">
          <div className={styles.heroText}>
            <h1 id="landing-hero-title" className={styles.title}>
              {t.titleStart}
              <span className={styles.titleHighlight}>{t.titleHighlight}</span>
              {t.titleEnd}
            </h1>
            <p className={styles.subtitle}>{t.subtitle}</p>
            <a
              href="#espacios"
              className={styles.heroLink}
              onClick={(event) => scrollToSection(event, 'espacios')}
            >
              {t.exploreSpaces}
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <div
            ref={disciplineStageRef}
            className={styles.disciplineStage}
            onPointerMove={tiltStage}
            onPointerLeave={resetStageTilt}
            onPointerCancel={resetStageTilt}
          >
            <img
              key={activeDiscipline}
              className={styles.stageImage}
              src={discipline.image}
              alt={discipline.alt}
            />
            <div className={styles.stageShade} aria-hidden="true" />
            <div className={styles.stageSummary} aria-live="polite">
              <span className={styles.stageMetric}>{discipline.metric}</span>
              <span className={styles.stageMetricLabel}>{discipline.metricLabel}</span>
            </div>
            <div className={styles.stageCopy}>
              <strong>{discipline.title}</strong>
              <span>{discipline.description}</span>
            </div>
            <div className={styles.disciplinePicker} role="group" aria-label={t.disciplineSelector}>
              {DISCIPLINE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={
                    id === activeDiscipline
                      ? `${styles.disciplineButton} ${styles.disciplineButtonActive}`
                      : styles.disciplineButton
                  }
                  aria-pressed={id === activeDiscipline}
                  onClick={() => setActiveDiscipline(id)}
                >
                  {DISCIPLINES[id].label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="espacios" className={styles.spaces} aria-labelledby="landing-spaces-title">
          <div className={styles.spacesHeading}>
            <div>
              <p className={styles.sectionLabel}>{t.spacesEyebrow}</p>
              <h2 id="landing-spaces-title" className={styles.spacesTitle}>
                {t.spacesTitle}
              </h2>
            </div>
            <p className={styles.spacesIntro}>{t.spacesIntro}</p>
          </div>

          <div className={styles.bento}>
            <article className={`${styles.spaceCard} ${styles.spaceCardStrength}`}>
              <img src={strengthImage} alt={t.spaces.strengthAlt} />
              <div className={styles.spaceOverlay} />
              <div className={styles.spaceCopy}>
                <p>{t.spaces.strengthLabel}</p>
                <h3>{t.spaces.strengthTitle}</h3>
              </div>
            </article>

            <article className={`${styles.spaceCard} ${styles.spaceCardMetcon}`}>
              <img src={metconImage} alt={t.spaces.metconAlt} />
              <div className={styles.spaceOverlay} />
              <div className={styles.spaceCopy}>
                <p>{t.spaces.metconLabel}</p>
                <h3>{t.spaces.metconTitle}</h3>
              </div>
            </article>

            <article className={`${styles.spaceCard} ${styles.spaceCardMobility}`}>
              <img src={mobilityImage} alt={t.spaces.mobilityAlt} />
              <div className={styles.spaceOverlay} />
              <div className={styles.spaceCopy}>
                <p>{t.spaces.mobilityLabel}</p>
                <h3>{t.spaces.mobilityTitle}</h3>
              </div>
            </article>
          </div>
        </section>
      </main>

      <section className={styles.footerBand} aria-label={t.footerBandLabel}>
        <div className={styles.footerBandInner}>
          <p>{t.footerPrompt}</p>
          <Link to="/login" className={styles.footerLink}>
            {t.signIn}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
      <footer className={styles.footer}>{t.footer}</footer>
    </div>
  );
}
