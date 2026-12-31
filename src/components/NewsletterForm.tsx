import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { isValidEmail } from '../lib/format';
import { useToast } from '../context/ToastContext';

const STORAGE_KEY = 'zaria_newsletter_v1';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { notify } = useToast();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isValidEmail(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      if (!Array.isArray(list)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([clean]));
      } else if (!list.includes(clean)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...list, clean]));
      }
    } catch {
      setError('We could not save your subscription in this browser.');
      return;
    }
    setError('');
    setDone(true);
    setEmail('');
    notify({ message: 'Welcome to the Zaria circle.', variant: 'success' });
  };

  if (done) {
    return (
      <div className="newsletter__success" role="status">
        <span className="newsletter__check">
          <Check size={16} />
        </span>
        <div>
          <p className="newsletter__success-title">You are on the list</p>
          <p className="newsletter__success-text">
            Watch your inbox for private previews and early access to new collections.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form className="newsletter" onSubmit={handleSubmit} noValidate>
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        autoComplete="email"
        placeholder="Your email address"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (error) setError('');
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'newsletter-error' : undefined}
      />
      <button type="submit" className="newsletter__submit" aria-label="Join the newsletter">
        Join <ArrowRight size={16} />
      </button>
      {error ? (
        <p id="newsletter-error" className="newsletter__error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
