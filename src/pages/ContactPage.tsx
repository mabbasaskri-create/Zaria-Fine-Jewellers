import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Send,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BRAND } from '../lib/constants';
import { cx, isValidEmail, isValidPhone } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';

const SUBJECTS = [
  'General enquiry',
  'Order support',
  'Bridal appointment',
  'Product care & repair',
  'Feedback & collaborations',
] as const;

type Subject = (typeof SUBJECTS)[number];

interface ContactForm {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  orderNumber: string;
  message: string;
}

type ContactErrors = Partial<Record<keyof ContactForm, string>>;

interface PreparedMessage {
  mailto: string;
  whatsapp: string;
  subject: string;
  message: string;
  fullName: string;
  email: string;
  phone: string;
  orderNumber: string;
}

const FAQS = [
  {
    question: 'How long does delivery take?',
    answer:
      'Every order is quality checked and dispatched within 1–2 working days. Insured delivery usually arrives within 3–5 working days across Pakistan. You can follow each step on our Track Order page.',
  },
  {
    question: 'Is Cash on Delivery available?',
    answer:
      'Yes. Cash on Delivery is available across Pakistan — simply pay the full amount to the courier when your order arrives at your door.',
  },
  {
    question: 'What are the delivery charges?',
    answer:
      'Insured delivery is complimentary on orders over PKR 15,000. Below that, a flat fee of PKR 350 applies. The exact amount is always shown in your bag before you checkout.',
  },
  {
    question: 'Can I return or exchange a piece?',
    answer:
      'Yes — unworn pieces in their original packaging can be returned within 7 days of delivery. Write to us with your order number and we will guide you through the return step by step.',
  },
  {
    question: 'Can I book a bridal consultation?',
    answer:
      'Absolutely. Private appointments are available Monday to Saturday at our Karachi studio. Choose “Bridal appointment” in the form above or message us on WhatsApp and we will find a time that suits you.',
  },
  {
    question: 'How do I care for my jewellery?',
    answer:
      'Keep your pieces away from perfume, water and direct heat, and store them in the pouch or box provided. Bring them to our Karachi studio any time for complimentary lifetime polishing.',
  },
];

function validateContact(form: ContactForm): ContactErrors {
  const errors: ContactErrors = {};
  if (form.fullName.trim().length < 2) errors.fullName = 'Please enter your full name.';
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.';
  if (form.phone.trim() && !isValidPhone(form.phone)) {
    errors.phone = 'Enter a valid phone number, or leave this blank.';
  }
  if (!SUBJECTS.includes(form.subject as Subject)) errors.subject = 'Please choose a subject.';
  if (form.message.trim().length < 10) {
    errors.message = 'Please write at least 10 characters so we can help.';
  }
  return errors;
}

export function ContactPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();
  const queryOrder = searchParams.get('order') ?? '';
  const querySubject = searchParams.get('subject') ?? '';

  const [form, setForm] = useState<ContactForm>({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    subject: SUBJECTS.includes(querySubject as Subject) ? querySubject : '',
    orderNumber: queryOrder,
    message: '',
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [prepared, setPrepared] = useState<PreparedMessage | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      fullName: current.fullName || user.fullName,
      email: current.email || user.email,
      phone: current.phone || user.phone,
    }));
  }, [user]);

  useEffect(() => {
    if (SUBJECTS.includes(querySubject as Subject)) {
      setForm((current) => ({ ...current, subject: querySubject }));
    }
  }, [querySubject]);

  useEffect(() => {
    if (queryOrder) {
      setForm((current) => ({ ...current, orderNumber: queryOrder }));
    }
  }, [queryOrder]);

  const updateField = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateContact(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`contact-${firstKey}`)?.focus();
      notify({ message: 'Please check the highlighted details.', variant: 'error' });
      return;
    }

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const orderNumber = form.orderNumber.trim();
    const message = form.message.trim();
    const subject = form.subject;

    const subjectLine = `${subject}${orderNumber ? ` — Order ${orderNumber}` : ''}`;
    const bodyLines = [
      `Name: ${fullName}`,
      `Email: ${email}`,
      `Phone: ${phone || 'Not provided'}`,
      orderNumber ? `Order number: ${orderNumber}` : null,
      '',
      message,
      '',
      '—',
      'Sent from the Zaria Fine Jewellery website',
    ].filter((line): line is string => line !== null);

    const mailto = `mailto:${BRAND.email}?subject=${encodeURIComponent(subjectLine)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;

    const whatsappText = [
      'Assalam-o-Alaikum Zaria,',
      '',
      message,
      '',
      `— ${fullName}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      orderNumber ? `Order number: ${orderNumber}` : null,
      `Subject: ${subject}`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const whatsapp = `https://wa.me/${BRAND.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappText)}`;

    setPrepared({
      mailto,
      whatsapp,
      subject: subjectLine,
      message,
      fullName,
      email,
      phone,
      orderNumber,
    });
    notify({ message: 'Your message is ready to send.', variant: 'success' });
  };

  const waNumber = BRAND.whatsapp.replace(/\D/g, '');
  const directWhatsApp = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Assalam-o-Alaikum Zaria, I would like to ask about…',
  )}`;

  return (
    <div className="contact-page">
      <PageHero
        compact
        eyebrow="Client care"
        title="We are here to help."
        description="Questions about a piece, an order, or a private bridal appointment? Write to us and our Karachi studio will reply within one working day."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
      />

      <section className="section contact-section">
        <div className="container contact-layout">
          <Reveal className="contact-main">
            {prepared ? (
              <div className="contact-prepared" aria-live="polite">
                <span className="contact-prepared__icon" aria-hidden="true">
                  <CheckCircle2 size={26} strokeWidth={1.5} />
                </span>
                <p className="eyebrow">One last step</p>
                <h2>Your message is ready to send</h2>
                <p className="contact-prepared__lead">
                  Nothing has been sent yet. Choose email or WhatsApp below — your details are
                  already filled in, so you only need to press send in the app that opens.
                </p>

                <div className="contact-prepared__actions">
                  <a href={prepared.mailto} className="btn btn--dark">
                    <Mail size={17} /> Send via email
                  </a>
                  <a
                    href={prepared.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--outline"
                  >
                    <MessageCircle size={17} /> Send on WhatsApp
                  </a>
                </div>

                <div className="contact-prepared__preview">
                  <div className="contact-prepared__row">
                    <span>Subject</span>
                    <strong>{prepared.subject}</strong>
                  </div>
                  <div className="contact-prepared__row">
                    <span>From</span>
                    <strong>
                      {prepared.fullName} · {prepared.email}
                    </strong>
                  </div>
                  {prepared.phone || prepared.orderNumber ? (
                    <div className="contact-prepared__row">
                      <span>Details</span>
                      <strong>
                        {[prepared.phone, prepared.orderNumber ? `Order ${prepared.orderNumber}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </strong>
                    </div>
                  ) : null}
                  <div className="contact-prepared__message">
                    <span>Message</span>
                    <p>{prepared.message}</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="text-link contact-prepared__edit"
                  onClick={() => setPrepared(null)}
                >
                  <Pencil size={14} /> Edit message
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit} noValidate>
                <div className="contact-form__head">
                  <p className="eyebrow">Write to us</p>
                  <h2>How can we help?</h2>
                  <p>
                    Share a few details below and we will prepare your message for email or
                    WhatsApp.
                  </p>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="contact-fullName">Full name</label>
                    <input
                      id="contact-fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Ayesha Khan"
                      value={form.fullName}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'contact-error-fullName' : undefined}
                      className={cx(errors.fullName && 'is-invalid')}
                    />
                    {errors.fullName ? (
                      <p className="field__error" id="contact-error-fullName">
                        {errors.fullName}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="contact-email">Email address</label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-error-email' : undefined}
                      className={cx(errors.email && 'is-invalid')}
                    />
                    {errors.email ? (
                      <p className="field__error" id="contact-error-email">
                        {errors.email}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="contact-phone">
                      Phone / WhatsApp <span className="field__optional">(optional)</span>
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      value={form.phone}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-error-phone' : undefined}
                      className={cx(errors.phone && 'is-invalid')}
                    />
                    {errors.phone ? (
                      <p className="field__error" id="contact-error-phone">
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="contact-subject">Subject</label>
                    <select
                      id="contact-subject"
                      name="subject"
                      value={form.subject}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? 'contact-error-subject' : undefined}
                      className={cx(errors.subject && 'is-invalid')}
                    >
                      <option value="" disabled>
                        Choose a subject
                      </option>
                      {SUBJECTS.map((subject) => (
                        <option key={subject} value={subject}>
                          {subject}
                        </option>
                      ))}
                    </select>
                    {errors.subject ? (
                      <p className="field__error" id="contact-error-subject">
                        {errors.subject}
                      </p>
                    ) : null}
                  </div>
                  <div className="field field--full">
                    <label htmlFor="contact-orderNumber">
                      Order number <span className="field__optional">(if relevant)</span>
                    </label>
                    <input
                      id="contact-orderNumber"
                      name="orderNumber"
                      type="text"
                      autoComplete="off"
                      placeholder="e.g. ZR-261229-8K3F2"
                      value={form.orderNumber}
                      onChange={updateField}
                    />
                  </div>
                  <div className="field field--full">
                    <div className="field__label-row">
                      <label htmlFor="contact-message">Your message</label>
                      <span className="field__count">{form.message.length}/1000</span>
                    </div>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={6}
                      maxLength={1000}
                      placeholder="Tell us a little more — the piece you are interested in, your order, or the occasion you are dressing for."
                      value={form.message}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-error-message' : undefined}
                      className={cx(errors.message && 'is-invalid')}
                    />
                    {errors.message ? (
                      <p className="field__error" id="contact-error-message">
                        {errors.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <button type="submit" className="btn btn--dark btn--lg contact-form__submit">
                  <Send size={17} /> Prepare my message
                </button>
                <p className="contact-form__note">
                  We never share your details. Prefer to write directly? Email{' '}
                  <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
                </p>
              </form>
            )}
          </Reveal>

          <aside className="contact-info" aria-label="Contact details">
            <Reveal>
              <div className="contact-card">
                <span className="contact-card__icon" aria-hidden="true">
                  <MessageCircle size={20} strokeWidth={1.5} />
                </span>
                <h2>WhatsApp &amp; phone</h2>
                <p>Fastest for order updates and quick questions.</p>
                <ul className="contact-card__list">
                  <li>
                    <Phone size={15} strokeWidth={1.5} />
                    <a href={`tel:${BRAND.phone.replace(/\s+/g, '')}`}>{BRAND.phone}</a>
                  </li>
                  <li>
                    <MessageCircle size={15} strokeWidth={1.5} />
                    <a href={directWhatsApp} target="_blank" rel="noreferrer">
                      {BRAND.whatsapp}
                    </a>
                  </li>
                </ul>
                <p className="contact-card__meta">
                  <Clock size={14} strokeWidth={1.5} /> {BRAND.hours}
                </p>
              </div>
            </Reveal>

            <Reveal delay={70}>
              <div className="contact-card">
                <span className="contact-card__icon" aria-hidden="true">
                  <Mail size={20} strokeWidth={1.5} />
                </span>
                <h2>Email us</h2>
                <p>For detailed questions, order changes or care requests.</p>
                <a href={`mailto:${BRAND.email}`} className="text-link">
                  {BRAND.email}
                </a>
                <p className="contact-card__meta">We reply within one working day.</p>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="contact-card">
                <span className="contact-card__icon" aria-hidden="true">
                  <MapPin size={20} strokeWidth={1.5} />
                </span>
                <h2>Visit the studio</h2>
                <p>{BRAND.address}</p>
                <Link
                  to="/contact?subject=Bridal%20appointment"
                  className="text-link"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                >
                  Book a private appointment <ArrowRight size={14} />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={210}>
              <div className="contact-card contact-card--dark">
                <span className="contact-card__icon" aria-hidden="true">
                  <Truck size={20} strokeWidth={1.5} />
                </span>
                <h2>Already ordered?</h2>
                <p>Follow your parcel from our atelier to your door in just a few moments.</p>
                <Link to="/track" className="btn btn--gold btn--sm btn--block">
                  Track your order <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>

      <section className="section contact-faq section--tint">
        <div className="container container--narrow">
          <Reveal className="section-head section-head--center">
            <div>
              <p className="eyebrow">Good to know</p>
              <h2 className="section-title">
                Frequently asked <em>questions</em>
              </h2>
            </div>
          </Reveal>
          <div className="faq-list">
            {FAQS.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>
                  <span>{faq.question}</span>
                  <span className="faq-item__icon" aria-hidden="true" />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
          <p className="contact-faq__more">
            Still wondering about something?{' '}
            <a href={`mailto:${BRAND.email}`} className="text-link">
              Ask us directly <ArrowRight size={14} />
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
