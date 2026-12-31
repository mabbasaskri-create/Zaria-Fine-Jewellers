import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Gem,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BRAND } from '../lib/constants';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';

const VALUES = [
  {
    icon: Gem,
    title: 'Artisan hands',
    text: 'Every piece is shaped, set and finished by skilled craftspeople — never mass-produced, never rushed.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest quality',
    text: 'We choose our stones and metals with care, and inspect each piece by hand before it is wrapped.',
  },
  {
    icon: Sparkles,
    title: 'Considered design',
    text: 'Our edit is small on purpose. Each design earns its place by being easy to wear and impossible to forget.',
  },
  {
    icon: Heart,
    title: 'Care beyond the box',
    text: 'From insured delivery to lifetime polishing at our Karachi studio, we stay with you long after the purchase.',
  },
];

const PROCESS = [
  {
    title: 'Designed with intention',
    text: 'Every design begins with a feeling — a bridal entrance, a quiet anniversary, a Tuesday that deserves something lovely.',
  },
  {
    title: 'Shaped by hand',
    text: 'Our artisans set kundan, polish gold-tone alloys and thread pearls using techniques refined over generations.',
  },
  {
    title: 'Checked piece by piece',
    text: 'Clasps, settings and stones are inspected under daylight to meet our finishing standard before packing.',
  },
  {
    title: 'Wrapped for the moment',
    text: 'Your piece arrives in a signature ivory keepsake box, ready to be gifted or opened slowly by yourself.',
  },
];

export function AboutPage() {
  return (
    <div className="about-page">
      <PageHero
        image="/images/editorial/bride-closeup.jpg"
        eyebrow="The house of Zaria"
        title="Made slowly. Kept forever."
        description="A Pakistani fine jewellery house creating heirloom-minded pieces for everyday moments and once-in-a-lifetime days."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Our story' }]}
      />

      <section className="section about-intro">
        <div className="container about-intro__grid">
          <Reveal className="about-intro__copy">
            <p className="eyebrow">Our beginning</p>
            <h2 className="section-title">
              A house built on <em>heirloom thinking</em>
            </h2>
            <p>
              Zaria began in a small Karachi workshop with a shared frustration: fine jewellery often
              felt either out of reach or strangely impersonal. We set out to create something
              different — pieces with the presence of heirlooms, made with warmth and meant to be
              worn.
            </p>
            <p>
              Today our atelier works with skilled artisans across Pakistan, setting stones, shaping
              kundan and polishing every surface by hand. Our collection stays deliberately focused:
              five categories, thoughtfully edited, so choosing a piece feels personal rather than
              overwhelming.
            </p>
            <div className="about-stats">
              <div>
                <strong>28+</strong>
                <span>Pieces in the signature edit</span>
              </div>
              <div>
                <strong>5</strong>
                <span>Considered categories</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>Hand-finished &amp; quality checked</span>
              </div>
            </div>
            <Link to="/shop" className="btn btn--dark">
              Explore the collection <ArrowRight size={16} />
            </Link>
          </Reveal>

          <Reveal className="about-intro__media" delay={120}>
            <img
              src="/images/home/story.jpg"
              alt="Zaria fine jewellery arranged in ivory keepsake boxes"
              loading="lazy"
              decoding="async"
            />
            <div className="about-intro__badge">
              <span className="about-intro__badge-mark" aria-hidden="true">
                Z
              </span>
              <span>
                Karachi Atelier
                <small>Designed &amp; finished by hand</small>
              </span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section about-values section--tint">
        <div className="container">
          <Reveal className="section-head section-head--center">
            <div>
              <p className="eyebrow">What guides us</p>
              <h2 className="section-title">
                Four things we never <em>compromise</em>
              </h2>
            </div>
          </Reveal>
          <div className="about-values__grid">
            {VALUES.map((value, index) => {
              const Icon = value.icon;
              return (
                <Reveal key={value.title} delay={index * 70}>
                  <article className="value-card">
                    <span className="value-card__icon" aria-hidden="true">
                      <Icon size={22} strokeWidth={1.4} />
                    </span>
                    <h3>{value.title}</h3>
                    <p>{value.text}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section about-process">
        <div className="container about-process__grid">
          <Reveal className="about-process__media">
            <img
              src="/images/editorial/bride-tikka.jpg"
              alt="A Zaria bride wearing a handcrafted tikka and bridal jewellery"
              loading="lazy"
              decoding="async"
            />
            <p className="about-process__caption">
              “Jewellery should feel like a memory you can wear.”
            </p>
          </Reveal>
          <Reveal className="about-process__copy" delay={120}>
            <p className="eyebrow">From sketch to keepsake</p>
            <h2 className="section-title">
              The making of a <em>Zaria piece</em>
            </h2>
            <p>
              Each design moves through four careful stages in our studio. Nothing is hurried, and
              nothing leaves until it feels right in the hand.
            </p>
            <ol className="process-list">
              {PROCESS.map((step, index) => (
                <li key={step.title}>
                  <span className="process-list__num" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="bridal-feature" aria-labelledby="about-bridal-title">
        <div className="bridal-feature__shade" aria-hidden="true" />
        <div className="container bridal-feature__inner">
          <Reveal>
            <p className="eyebrow eyebrow--gold">Private appointments</p>
            <h2 id="about-bridal-title" className="bridal-feature__title">
              Your bridal story, styled in person.
            </h2>
            <p className="bridal-feature__text">
              Book a private appointment at our Karachi studio and let our stylists help you build a
              complete bridal look — from tikka and jhumkas to the finishing set. Bring your outfit,
              your inspiration, or simply yourself.
            </p>
            <div className="bridal-feature__actions">
              <Link
                to="/contact?subject=Bridal%20appointment"
                className="btn btn--gold"
              >
                Book a private appointment <ArrowRight size={16} />
              </Link>
              <Link
                to="/shop?category=Bridal%20Sets"
                className="btn btn--outline-light"
              >
                Explore bridal sets
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section about-visit">
        <div className="container">
          <Reveal className="about-visit__card">
            <div className="about-visit__copy">
              <p className="eyebrow eyebrow--gold">Visit the atelier</p>
              <h2>See the pieces in person.</h2>
              <p>
                Our Karachi studio is open Monday to Saturday. Come by for a fitting, a polish, or
                simply to see how the light catches a piece you have been eyeing online. For bridal
                consultations, we recommend booking ahead.
              </p>
              <ul className="about-visit__info">
                <li>
                  <MapPin size={17} strokeWidth={1.5} />
                  <span>{BRAND.address}</span>
                </li>
                <li>
                  <Clock size={17} strokeWidth={1.5} />
                  <span>{BRAND.hours}</span>
                </li>
              </ul>
              <div className="about-visit__actions">
                <Link to="/contact" className="btn btn--gold">
                  Plan your visit <ArrowRight size={16} />
                </Link>
                <Link to="/track" className="btn btn--outline-light">
                  Track an order
                </Link>
              </div>
            </div>
            <div className="about-visit__media" aria-hidden="true">
              <img
                src="/images/categories/necklaces.jpg"
                alt=""
                loading="lazy"
                decoding="async"
              />
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
