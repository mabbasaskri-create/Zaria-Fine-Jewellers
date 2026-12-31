import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { BRAND } from '../lib/constants';
import { CATEGORIES } from '../lib/types';
import { Logo } from './Logo';
import { NewsletterForm } from './NewsletterForm';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer__newsletter">
          <div className="footer__newsletter-copy">
            <p className="eyebrow eyebrow--gold">The Zaria Circle</p>
            <h2>Private previews, thoughtfully delivered.</h2>
            <p>
              Be first to discover new collections, limited atelier pieces and invitations to private
              bridal appointments.
            </p>
          </div>
          <div className="footer__newsletter-form">
            <NewsletterForm />
            <p className="footer__fineprint">No noise. Just two considered letters a month.</p>
          </div>
        </div>

        <div className="footer__grid">
          <div className="footer__brand">
            <Logo light />
            <p className="footer__blurb">
              Modern heirlooms rooted in Pakistani craft. Designed in Karachi, made to be worn for
              generations.
            </p>
            <div className="footer__socials">
              <a href={BRAND.instagram} target="_blank" rel="noreferrer" aria-label="Zaria on Instagram">
                <Instagram size={18} />
              </a>
              <a href={BRAND.facebook} target="_blank" rel="noreferrer" aria-label="Zaria on Facebook">
                <Facebook size={18} />
              </a>
              <a href={`mailto:${BRAND.email}`} aria-label="Email Zaria">
                <Mail size={18} />
              </a>
            </div>
          </div>

          <div className="footer__col">
            <h3>Collections</h3>
            <ul>
              {CATEGORIES.map((category) => (
                <li key={category}>
                  <Link to={`/shop?category=${encodeURIComponent(category)}`}>{category}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h3>Client Care</h3>
            <ul>
              <li>
                <Link to="/track">Track your order</Link>
              </li>
              <li>
                <Link to="/contact">Contact the studio</Link>
              </li>
              <li>
                <Link to="/about">Our story</Link>
              </li>
              <li>
                <Link to="/wishlist">Your wishlist</Link>
              </li>
              <li>
                <Link to="/cart">Shopping bag</Link>
              </li>
              <li>
                <Link to="/account">Your account</Link>
              </li>
            </ul>
          </div>

          <div className="footer__col footer__col--contact">
            <h3>The Studio</h3>
            <ul className="footer__contact">
              <li>
                <MapPin size={16} aria-hidden="true" />
                <span>{BRAND.address}</span>
              </li>
              <li>
                <Phone size={16} aria-hidden="true" />
                <a href={`tel:${BRAND.phone.replace(/\s/g, '')}`}>{BRAND.phone}</a>
              </li>
              <li>
                <Mail size={16} aria-hidden="true" />
                <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
              </li>
              <li>
                <Clock size={16} aria-hidden="true" />
                <span>{BRAND.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__promises">
          <span>
            <ShieldCheck size={16} /> 7-day returns
          </span>
          <span>Cash on Delivery</span>
          <span>Insured delivery across Pakistan</span>
          <span>Lifetime polish &amp; care</span>
        </div>

        <div className="footer__bottom">
          <p>
            © {year} {BRAND.legalName}. All rights reserved.
          </p>
          <div className="footer__bottom-links">
            <Link to="/contact">
              Care &amp; inquiries <ArrowUpRight size={13} />
            </Link>
            <Link to="/track">Order tracking</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
