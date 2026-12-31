import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cx } from '../lib/format';

interface Crumb {
  label: string;
  to?: string;
}

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  image?: string;
  crumbs?: Crumb[];
  compact?: boolean;
}

export function PageHero({ eyebrow, title, description, image, crumbs, compact = false }: PageHeroProps) {
  return (
    <section
      className={cx('page-hero', image && 'page-hero--image', compact && 'page-hero--compact')}
      style={image ? { backgroundImage: `url(${image})` } : undefined}
    >
      <div className="page-hero__overlay" aria-hidden="true" />
      <div className="container page-hero__inner">
        {crumbs && crumbs.length > 0 ? (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="breadcrumbs__item">
                {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                {index < crumbs.length - 1 ? <ChevronRight size={13} aria-hidden="true" /> : null}
              </span>
            ))}
          </nav>
        ) : null}
        {eyebrow ? <p className="eyebrow eyebrow--gold">{eyebrow}</p> : null}
        <h1 className="page-hero__title">{title}</h1>
        {description ? <p className="page-hero__description">{description}</p> : null}
      </div>
    </section>
  );
}
