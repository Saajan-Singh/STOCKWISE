import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthError from '../components/AuthError.jsx';
import BrandLink from '../components/BrandLink.jsx';
import GaugeStrip from '../components/GaugeStrip.jsx';
import { register } from '../services/api.js';
import useAuthFields, { authErrorMessage, validateWorkEmail } from '../services/useAuthFields.js';
import '../styles/Register.css';

const initialValues = { fullName: '', email: '', businessName: '', role: '', password: '' };
const validators = {
  fullName(value) {
    const name = value.trim();
    if (!name) return 'Full name is required.';
    return name.length >= 2 ? '' : 'Name must be at least 2 characters.';
  },
  email: validateWorkEmail,
  businessName: value => value.trim() ? '' : 'Business name is required.',
  role: value => value ? '' : 'Please select your role.',
  password(value) {
    if (!value.trim()) return 'Password is required.';
    if (Array.from(value).length < 8) return 'Password must be at least 8 characters.';
    return new TextEncoder().encode(value).length <= 72 ? '' : 'Password must fit within 72 UTF-8 bytes.';
  },
};

function PasswordStrength({ password }) {
  const checks = [
    password.length >= 8,
    password.length >= 12,
    /[A-Z]/.test(password) && /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const level = password ? Math.min(4, checks.filter(Boolean).length) : undefined;
  return (
    <>
      <div
        className={password ? 'strength-bar-row visible' : 'strength-bar-row'}
        data-strength={level}
        aria-hidden="true"
      >
        {[1, 2, 3, 4].map(segment => <div className="strength-segment" key={segment} />)}
      </div>
      <span className="strength-label" data-level={level}>{['', 'Weak', 'Fair', 'Good', 'Strong'][level]}</span>
    </>
  );
}

export default function Register({ onAuthenticate }) {
  const navigate = useNavigate();
  const { field, feedback, reset, setFieldError, validate, values } = useAuthFields(initialValues, validators);
  const password = useRef(null);
  const emailInput = useRef(null);
  const request = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [loginEmail, setLoginEmail] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!registered) return;
    const timer = window.setTimeout(() => navigate('/dashboard'), 1000);
    return () => window.clearTimeout(timer);
  }, [registered, navigate]);

  async function submit(event) {
    event.preventDefault();
    if (request.current || registered) return;
    setLoginEmail(null);
    if (!validate(event.currentTarget)) {
      setToast({ type: 'error', message: 'Please fix the errors above.' });
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setSubmitting(true);
    const name = values.fullName.trim();
    const email = values.email.trim();
    const businessName = values.businessName.trim();
    try {
      const data = await register({ name, email, password: values.password, businessName }, controller.signal);
      if (controller.signal.aborted) return;
      if (!data.token) throw new Error('Missing session token');
      onAuthenticate({
        token: data.token,
        name: data.name || name,
        email: data.email || email,
        businessName: data.businessName || businessName,
      });
      setToast({ type: 'success', message: 'Account created successfully! Redirecting...' });
      setRegistered(true);
      reset();
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 400 && error.message === 'User already exists') {
        setFieldError('email', error.message + '.');
        setLoginEmail(email);
        setToast({ type: 'error', message: error.message });
        emailInput.current.focus();
      } else {
        setToast({
          type: 'error',
          message: authErrorMessage(error, 'Unable to reach registration server. Check your connection.'),
        });
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  }

  function onTooltipKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setTooltipOpen(open => !open);
    }
    if (event.key === 'Escape') setTooltipOpen(false);
  }

  const alternateLogin = loginEmail ? '/login?' + new URLSearchParams({ email: loginEmail }) : null;

  return (
    <div className="register-page">
      <div className="page-backdrop" aria-hidden="true" />
      <main className="signup-card">
        <header className="card-header">
          <BrandLink className="wordmark-row" terminal />
          <span className="terminal-label">ACCESS TERMINAL</span>
          <p className="card-subtitle">REQUEST ACCESS</p>
        </header>
        <form className="signup-form" onSubmit={submit} noValidate>
          <div className="details-grid">
            <fieldset className="detail-col">
              <legend className="col-legend">Your Details</legend>
              <div className="field-group">
                <label className="field-label" htmlFor="full-name">Full Name</label>
                <input
                  {...field('fullName', { uppercase: true })}
                  id="full-name"
                  type="text"
                  placeholder="JOHN DOE"
                  autoComplete="name"
                  aria-describedby="full-name-error"
                  required
                />
                <AuthError id="full-name-error" message={feedback.fullName} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="work-email">Work Email</label>
                <input
                  {...field('email', { skipBlur: Boolean(loginEmail), onEdit: () => setLoginEmail(null) })}
                  ref={emailInput}
                  id="work-email"
                  type="email"
                  placeholder="john@company.com"
                  autoComplete="email"
                  aria-describedby="work-email-error"
                  required
                />
                <AuthError id="work-email-error" message={feedback.email}>
                  {alternateLogin && <> <Link className="login-instead" to={alternateLogin}>Log In Instead</Link></>}
                </AuthError>
              </div>
            </fieldset>
            <fieldset className="detail-col">
              <legend className="col-legend">Business Details</legend>
              <div className="field-group">
                <div className="label-row">
                  <label className="field-label" htmlFor="business-name">Business Name</label>
                  <span
                    className={tooltipOpen ? 'tooltip-anchor tooltip-open' : 'tooltip-anchor'}
                    role="button"
                    tabIndex={0}
                    aria-label="About the business name"
                    aria-describedby="biz-tooltip"
                    onBlur={() => setTooltipOpen(false)}
                    onClick={() => setTooltipOpen(open => !open)}
                    onKeyDown={onTooltipKeyDown}
                  >
                    <span className="material-symbols-outlined info-icon" aria-hidden="true">info</span>
                  </span>
                  <div className="tooltip-bubble" id="biz-tooltip" role="tooltip">
                    This becomes your warehouse workspace name
                  </div>
                </div>
                <input
                  {...field('businessName', { uppercase: true })}
                  id="business-name"
                  type="text"
                  placeholder="ACME LOGISTICS"
                  autoComplete="organization"
                  aria-describedby="business-name-error"
                  required
                />
                <AuthError id="business-name-error" message={feedback.businessName} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="role">Role</label>
                <div className="select-wrapper">
                  <select
                    {...field('role', { className: 'field-input field-select', live: true })}
                    id="role"
                    aria-describedby="role-error"
                    required
                  >
                    <option value="" disabled>Select Role</option>
                    <option value="manager">Warehouse Manager</option>
                    <option value="operator">Floor Operator</option>
                    <option value="admin">System Admin</option>
                    <option value="analyst">Inventory Analyst</option>
                    <option value="supervisor">Logistics Supervisor</option>
                  </select>
                  <span className="material-symbols-outlined select-chevron" aria-hidden="true">arrow_drop_down</span>
                </div>
                <AuthError id="role-error" message={feedback.role} />
              </div>
            </fieldset>
          </div>
          <div className="field-group field-group--full">
            <label className="field-label field-label--icon" htmlFor="password">
              <span className="material-symbols-outlined label-icon" aria-hidden="true">lock</span>
              Password
            </label>
            <div className="password-wrapper">
              <input
                {...field('password', { afterBlur: true })}
                ref={password}
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="new-password"
                aria-describedby="password-error"
                minLength={8}
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-label="Toggle password visibility"
                aria-controls="password"
                aria-pressed={showPassword}
                onClick={() => {
                  setShowPassword(visible => !visible);
                  password.current.focus();
                }}
              >
                <span className="material-symbols-outlined">{showPassword ? 'visibility' : 'visibility_off'}</span>
              </button>
            </div>
            <AuthError id="password-error" message={feedback.password} />
            <PasswordStrength password={values.password} />
          </div>
          <div className="form-footer">
            <button
              className={submitting ? 'btn-request loading' : 'btn-request'}
              type="submit"
              disabled={submitting || registered}
            >
              <span className="btn-text">REQUEST ACCESS</span>
              <span className="material-symbols-outlined btn-arrow" aria-hidden="true">arrow_forward</span>
            </button>
            <Link className="login-link" to="/login">Already have access? <strong>Log In</strong></Link>
          </div>
        </form>
        <GaugeStrip />
      </main>
      <div className={'toast' + (toast ? ' toast--' + toast.type + ' toast--visible' : '')} role="status" aria-live="polite">
        <span className="material-symbols-outlined toast-icon">{toast?.type === 'error' ? 'error' : 'check_circle'}</span>
        <span className="toast-msg">{toast?.message}</span>
      </div>
    </div>
  );
}
