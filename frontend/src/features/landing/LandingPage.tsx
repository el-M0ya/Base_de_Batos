import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import { HeroCarousel } from './HeroCarousel';
import { ProgramDistributionCard } from './ProgramDistributionCard';
import styles from './LandingPage.module.css';

const t = messages.landing;

/**
 * Public home page (`/` without a session), from frontend_models/main page.
 *
 * @remarks
 * A static page: a header with "Iniciar sesión", the hero (title, subtitle and
 * photo carousel with the program distribution card), a call to action and a
 * one-line footer. There is no sign-up link because only the administrator
 * creates accounts (RF-03). Both "Iniciar sesión" links are router links, so
 * they work with the browser and the hash router alike.
 */
export function LandingPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            {t.brand}
            <span className={styles.brandDot} aria-hidden="true" />
          </Link>
          <Link to="/login" className={styles.signIn}>
            {t.signIn}
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <h1 className={styles.title}>
              {t.titleStart}
              <span className={styles.titleHighlight}>{t.titleHighlight}</span>
              {t.titleEnd}
            </h1>
            <p className={styles.subtitle}>{t.subtitle}</p>
          </div>
          <HeroCarousel>
            <ProgramDistributionCard />
          </HeroCarousel>
        </section>

        <section className={styles.cta} aria-labelledby="landing-cta-title">
          <h2 id="landing-cta-title" className={styles.ctaTitle}>
            {t.cta.title}
          </h2>
          <p className={styles.ctaText}>{t.cta.description}</p>
          <Link to="/login" className={`${styles.signIn} ${styles.signInLarge}`}>
            {t.signIn}
          </Link>
        </section>
      </main>
      <footer className={styles.footer}>{t.footer}</footer>
    </div>
  );
}
