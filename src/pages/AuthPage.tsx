import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Mail,
  Package,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEMO_CREDENTIALS } from '../lib/constants';
import { cx, isValidEmail, isValidPhone } from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';
import { Logo } from '../components/Logo';
import { Reveal } from '../components/Reveal';

type AuthMode = 'signin' | 'signup';

type AuthField = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

type AuthErrors = Partial<Record<AuthField, string>>;

function isStrongPassword(value: string): boolean {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading, signIn, signUp } = useAuth();
  const { notify } = useToast();

  const queryMode: AuthMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const [mode, setMode] = useState<AuthMode>(queryMode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const redirectParam = searchParams.get('redirect') ?? '';
  const safeRedirect =
    redirectParam.startsWith('/') &&
    !redirectParam.startsWith('//') &&
    !redirectParam.startsWith('/auth')
      ? redirectParam
      : '';
  const target = safeRedirect || (user?.role === 'admin' ? '/admin' : '/account');

  useEffect(() => {
    setMode(queryMode);
    setErrors({});
    setFormError('');
  }, [queryMode]);

  useEffect(() => {
    if (user) navigate(target, { replace: true });
  }, [user, target, navigate]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrors({});
    setFormError('');
    setPendingEmail(null);
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'signup') nextParams.set('mode', 'signup');
    else nextParams.delete('mode');
    setSearchParams(nextParams, { replace: true });
  };

  const clearFieldError = (field: AuthField) => {
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (formError) setFormError('');
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors: AuthErrors = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById(`auth-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }
    setErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      notify({ message: 'Welcome back. You are signed in.', variant: 'success' });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'We could not sign you in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors: AuthErrors = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Please enter your full name.';
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!isValidPhone(phone)) nextErrors.phone = 'Enter a valid phone number, e.g. 0300 1234567.';
    if (!isStrongPassword(password)) {
      nextErrors.password = 'Use at least 8 characters, including a letter and a number.';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById(`auth-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }
    setErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      const { needsConfirmation } = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      if (needsConfirmation) {
        setPendingEmail(email.trim());
        notify({ message: 'Check your inbox to confirm your email.', variant: 'info' });
      } else {
        notify({ message: `Welcome to Zaria, ${fullName.trim().split(/\s+/)[0]}.`, variant: 'success' });
      }
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'We could not create your account. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickSignIn = async (
    credentials: { email: string; password: string },
    accountLabel: 'customer' | 'admin',
  ) => {
    if (submitting) return;
    setMode('signin');
    setErrors({});
    setFormError('');
    setPendingEmail(null);
    setEmail(credentials.email);
    setPassword(credentials.password);
    setSubmitting(true);
    try {
      await signIn(credentials.email, credentials.password);
      notify({ message: `Signed in with the ${accountLabel} demo account.`, variant: 'success' });
      navigate(accountLabel === 'admin' ? '/admin' : safeRedirect || '/account', { replace: true });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'We could not sign you in.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user) {
    return (
      <div className="page-loader" role="status" aria-live="polite">
        <Loader2 size={26} className="spin" />
        <span>{user ? 'Taking you to your account…' : 'Checking your session…'}</span>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-shell">
        <div className="auth-visual">
          <img
            className="auth-visual__image"
            src="/images/editorial/bride-tikka.jpg"
            alt=""
            aria-hidden="true"
          />
          <span className="auth-visual__shade" aria-hidden="true" />
          <div className="auth-visual__content">
            <Logo light />
            <div>
              <p className="eyebrow eyebrow--gold">The Zaria Circle</p>
              <blockquote className="auth-visual__quote">
                “Jewellery is the quietest way to say something unforgettable.”
              </blockquote>
            </div>
            <ul className="auth-visual__list">
              <li>
                <Package size={17} strokeWidth={1.5} />
                <span>Follow every order from our atelier to your door</span>
              </li>
              <li>
                <Heart size={17} strokeWidth={1.5} />
                <span>Keep your favourite pieces in a private wishlist</span>
              </li>
              <li>
                <Sparkles size={17} strokeWidth={1.5} />
                <span>Checkout faster with your details saved</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="auth-panel">
          <Reveal className="auth-card">
            {pendingEmail ? (
              <div className="auth-pending">
                <span className="auth-pending__icon" aria-hidden="true">
                  <Mail size={24} strokeWidth={1.5} />
                </span>
                <p className="eyebrow">One more step</p>
                <h1>Confirm your email</h1>
                <p>
                  We have sent a confirmation link to <strong>{pendingEmail}</strong>. Click the link
                  in that email to activate your account, then sign in.
                </p>
                <button
                  type="button"
                  className="btn btn--dark btn--lg btn--block"
                  onClick={() => switchMode('signin')}
                >
                  Go to sign in <ArrowRight size={16} />
                </button>
                <p className="auth-pending__hint">
                  Can’t find the email? Check your spam folder or write to{' '}
                  <a href="mailto:care@zaria.pk">care@zaria.pk</a>.
                </p>
              </div>
            ) : (
              <>
                <div className="auth-tabs" role="tablist" aria-label="Account access">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    className={cx('auth-tab', mode === 'signin' && 'is-active')}
                    onClick={() => switchMode('signin')}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    className={cx('auth-tab', mode === 'signup' && 'is-active')}
                    onClick={() => switchMode('signup')}
                  >
                    Create account
                  </button>
                </div>

                <div className="auth-head">
                  <p className="eyebrow">{mode === 'signin' ? 'Welcome back' : 'Join the circle'}</p>
                  <h1>{mode === 'signin' ? 'Sign in to your account' : 'Create your account'}</h1>
                  <p>
                    {mode === 'signin'
                      ? 'Access your orders, saved pieces and checkout details.'
                      : 'Save your favourite pieces, check out faster and follow every order.'}
                  </p>
                </div>

                {formError ? (
                  <div className="form-alert" role="alert">
                    {formError}
                  </div>
                ) : null}

                {mode === 'signin' ? (
                  <form className="auth-form" onSubmit={handleSignIn} noValidate>
                    <div className="field">
                      <label htmlFor="auth-email">Email address</label>
                      <input
                        id="auth-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          clearFieldError('email');
                        }}
                        aria-invalid={Boolean(errors.email)}
                        className={cx(errors.email && 'is-invalid')}
                      />
                      {errors.email ? <p className="field__error">{errors.email}</p> : null}
                    </div>
                    <div className="field">
                      <label htmlFor="auth-password">Password</label>
                      <div className="password-field">
                        <input
                          id="auth-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            clearFieldError('password');
                          }}
                          aria-invalid={Boolean(errors.password)}
                          className={cx(errors.password && 'is-invalid')}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowPassword((current) => !current)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                        >
                          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                      {errors.password ? <p className="field__error">{errors.password}</p> : null}
                    </div>

                    <button type="submit" className="btn btn--dark btn--lg btn--block" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="spin" /> Signing in…
                        </>
                      ) : (
                        <>
                          Sign in <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form className="auth-form" onSubmit={handleSignUp} noValidate>
                    <div className="form-grid">
                      <div className="field field--full">
                        <label htmlFor="auth-fullName">Full name</label>
                        <input
                          id="auth-fullName"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          placeholder="e.g. Ayesha Khan"
                          value={fullName}
                          onChange={(event) => {
                            setFullName(event.target.value);
                            clearFieldError('fullName');
                          }}
                          aria-invalid={Boolean(errors.fullName)}
                          className={cx(errors.fullName && 'is-invalid')}
                        />
                        {errors.fullName ? <p className="field__error">{errors.fullName}</p> : null}
                      </div>
                      <div className="field">
                        <label htmlFor="auth-email">Email address</label>
                        <input
                          id="auth-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            clearFieldError('email');
                          }}
                          aria-invalid={Boolean(errors.email)}
                          className={cx(errors.email && 'is-invalid')}
                        />
                        {errors.email ? <p className="field__error">{errors.email}</p> : null}
                      </div>
                      <div className="field">
                        <label htmlFor="auth-phone">Phone number</label>
                        <input
                          id="auth-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="0300 1234567"
                          value={phone}
                          onChange={(event) => {
                            setPhone(event.target.value);
                            clearFieldError('phone');
                          }}
                          aria-invalid={Boolean(errors.phone)}
                          className={cx(errors.phone && 'is-invalid')}
                        />
                        {errors.phone ? <p className="field__error">{errors.phone}</p> : null}
                      </div>
                      <div className="field">
                        <label htmlFor="auth-password">Password</label>
                        <div className="password-field">
                          <input
                            id="auth-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Create a password"
                            value={password}
                            onChange={(event) => {
                              setPassword(event.target.value);
                              clearFieldError('password');
                            }}
                            aria-invalid={Boolean(errors.password)}
                            className={cx(errors.password && 'is-invalid')}
                          />
                          <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword((current) => !current)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                          >
                            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
                        {errors.password ? (
                          <p className="field__error">{errors.password}</p>
                        ) : (
                          <p className="field__hint">
                            At least 8 characters, with a letter and a number.
                          </p>
                        )}
                      </div>
                      <div className="field">
                        <label htmlFor="auth-confirmPassword">Confirm password</label>
                        <input
                          id="auth-confirmPassword"
                          name="confirmPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={(event) => {
                            setConfirmPassword(event.target.value);
                            clearFieldError('confirmPassword');
                          }}
                          aria-invalid={Boolean(errors.confirmPassword)}
                          className={cx(errors.confirmPassword && 'is-invalid')}
                        />
                        {errors.confirmPassword ? (
                          <p className="field__error">{errors.confirmPassword}</p>
                        ) : null}
                      </div>
                    </div>

                    <button type="submit" className="btn btn--dark btn--lg btn--block" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="spin" /> Creating your account…
                        </>
                      ) : (
                        <>
                          Create account <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                    <p className="auth-form__terms">
                      By creating an account you agree to receive order updates by email or
                      WhatsApp. We never share your details.
                    </p>
                  </form>
                )}

                {!isSupabaseConfigured && mode === 'signin' ? (
                  <div className="demo-access">
                    <div className="demo-access__head">
                      <span className="demo-access__title">Demo access</span>
                      <span className="demo-access__badge">Local preview</span>
                    </div>
                    <p className="demo-access__note">
                      This preview runs on demo data stored in your browser. Sign in instantly with
                      one of these accounts, or create your own below.
                    </p>
                    <div className="demo-access__options">
                      <button
                        type="button"
                        className="demo-access__option"
                        onClick={() => void quickSignIn(DEMO_CREDENTIALS.customer, 'customer')}
                        disabled={submitting}
                      >
                        <span className="demo-access__role">Customer</span>
                        <span className="demo-access__creds">
                          {DEMO_CREDENTIALS.customer.email}
                          <span>{DEMO_CREDENTIALS.customer.password}</span>
                        </span>
                        <span className="demo-access__use">
                          Sign in <ArrowRight size={14} />
                        </span>
                      </button>
                      <button
                        type="button"
                        className="demo-access__option demo-access__option--admin"
                        onClick={() => void quickSignIn(DEMO_CREDENTIALS.admin, 'admin')}
                        disabled={submitting}
                      >
                        <span className="demo-access__role">Administrator</span>
                        <span className="demo-access__creds">
                          {DEMO_CREDENTIALS.admin.email}
                          <span>{DEMO_CREDENTIALS.admin.password}</span>
                        </span>
                        <span className="demo-access__use">
                          Sign in <ArrowRight size={14} />
                        </span>
                      </button>
                    </div>
                  </div>
                ) : null}

                <p className="auth-support">
                  <CheckCircle2 size={14} /> Trouble signing in? Write to{' '}
                  <a href="mailto:care@zaria.pk">care@zaria.pk</a> or{' '}
                  <Link to="/contact">contact client care</Link>.
                </p>
              </>
            )}
          </Reveal>
        </div>
      </section>
    </div>
  );
}
