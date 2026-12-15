import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthError from '../components/AuthError.jsx';
import BrandLink from '../components/BrandLink.jsx';
import GaugeStrip from '../components/GaugeStrip.jsx';
import { login } from '../services/api.js';
import useAuthFields, { authErrorMessage, validateWorkEmail } from '../services/useAuthFields.js';
import '../styles/Login.css';

const validators = {
  email: validateWorkEmail,
  password: value => value ? '' : 'Password is required.',
};

function GoogleLogo() {
  return (
    <svg className="google-logo" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

export default function Login({ onAuthenticate }) {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const initialEmail = search.get('email') ?? '';
  const { field, feedback, setFieldError, validate, values } = useAuthFields({ email: initialEmail, password: '' }, validators);
  const password = useRef(null);
  const request = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!signedIn) return;
    const timer = window.setTimeout(() => navigate('/dashboard'), 800);
    return () => window.clearTimeout(timer);
  }, [signedIn, navigate]);

  async function submit(event) {
    event.preventDefault();
    if (request.current || signedIn) return;
    setMessage(null);
    if (!validate(event.currentTarget)) return;

    const remember = new FormData(event.currentTarget).has('remember');
    const controller = new AbortController();
    request.current = controller;
    setSubmitting(true);
    const email = values.email.trim();
    try {
      const data = await login({ email, password: values.password }, controller.signal);
      if (controller.signal.aborted) return;
      if (!data.token) throw new Error('Missing session token');
      const name = data.name || 'Operator';
      onAuthenticate({
        token: data.token,
        name,
        email: data.email || email,
        businessName: data.businessName || `${data.name || 'StockWise'} Warehouse`,
      }, { remember });
      setMessage({ type: 'success', text: 'Clock in successful. Redirecting...' });
      setSignedIn(true);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 400 || error.status === 401) {
        setFieldError('password', error.message);
        setMessage({ type: 'error', text: error.message });
        password.current.focus();
      } else {
        setMessage({
          type: 'error',
          text: authErrorMessage(error, 'Unable to reach authentication server. Check your connection.'),
        });
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  }

  const onEdit = () => { if (!signedIn) setMessage(null); };

  return (
    <div className="login-page">
      <div className="page-backdrop" aria-hidden="true" />
      <main className="login-card">
        <header className="card-header">
          <BrandLink className="wordmark-row" terminal />
          <span className="terminal-label">ACCESS TERMINAL</span>
        </header>
        <section className="form-canvas">
          <form className="login-form" onSubmit={submit} noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="email">
                <span className="material-symbols-outlined label-icon" aria-hidden="true">badge</span>
                Work Email
              </label>
              <input
                {...field('email', { onEdit })}
                id="email"
                type="email"
                placeholder="operator@warehouse.co"
                autoComplete="email"
                aria-describedby="email-error"
                required
              />
              <AuthError id="email-error" message={feedback.email} />
            </div>
            <div className="field-group">
              <div className="password-label-row">
                <label className="field-label" htmlFor="password">
                  <span className="material-symbols-outlined label-icon" aria-hidden="true">lock</span>
                  Password
                </label>
                <button
                  className="eye-toggle"
                  type="button"
                  aria-label="Toggle password visibility"
                  aria-controls="password"
                  aria-pressed={showPassword}
                  onClick={() => {
                    setShowPassword(visible => !visible);
                    password.current.focus();
                  }}
                >
                  <span className="material-symbols-outlined">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <input
                {...field('password', { onEdit })}
                ref={password}
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="current-password"
                aria-describedby="password-error"
                autoFocus={Boolean(initialEmail)}
                required
              />
              <AuthError id="password-error" message={feedback.password} />
            </div>
            <div className="remember-row">
              <input className="remember-checkbox" type="checkbox" id="remember" name="remember" disabled={submitting || signedIn} />
              <label className="remember-label" htmlFor="remember">Remember this device</label>
            </div>
            <button
              className={submitting ? 'btn-clock-in loading' : 'btn-clock-in'}
              type="submit"
              disabled={submitting || signedIn}
            >
              LOG IN
            </button>
            <div
              className={'login-message' + (message ? ' visible msg--' + message.type : '')}
              role="status"
              aria-live="polite"
            >
              {message?.text}
            </div>
            <div className="or-divider" aria-hidden="true">
              <div className="divider-line" />
              <span className="divider-text">OR</span>
              <div className="divider-line" />
            </div>
            <button
              className="btn-google"
              type="button"
              onClick={() => setMessage({ type: 'error', text: 'Google sign-in not yet connected.' })}
            >
              <GoogleLogo />
              Continue with Google
            </button>
            <div className="signup-row">
              <Link className="signup-link" to="/register">New to the warehouse? <strong>Request Access</strong></Link>
            </div>
          </form>
        </section>
        <GaugeStrip />
      </main>
    </div>
  );
}
