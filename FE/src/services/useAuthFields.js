import { useState } from 'react';

export function validateWorkEmail(value) {
  const email = value.trim();
  if (!email) return 'Work email is required.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address.';
}

export function authErrorMessage(error, networkMessage) {
  if (error.status === 500) return 'Server error (500). Please try again later.';
  return error.status ? error.message + ' (' + error.status + ')' : networkMessage;
}

export default function useAuthFields(initialValues, validators) {
  const [values, setValues] = useState(initialValues);
  const [feedback, setFeedback] = useState({});

  function setFieldError(name, message) {
    setFeedback(previous => ({ ...previous, [name]: message }));
  }

  function field(name, { className = 'field-input', uppercase, live, afterBlur, skipBlur, onEdit } = {}) {
    const error = feedback[name];
    const validationClass = error ? ' is-invalid' : (error === '' ? ' is-valid' : '');
    return {
      name,
      value: values[name],
      className: className + validationClass,
      'aria-invalid': error ? true : undefined,
      onBlur: skipBlur ? undefined : () => setFieldError(name, validators[name](values[name])),
      onChange: event => {
        const input = event.currentTarget;
        const value = uppercase ? input.value.toUpperCase() : input.value;
        if (uppercase && value !== input.value) {
          const caret = input.selectionStart;
          window.requestAnimationFrame(() => {
            if (document.activeElement === input && input.value === value) input.setSelectionRange(caret, caret);
          });
        }
        setValues(previous => ({ ...previous, [name]: value }));
        if (live || error || (afterBlur && error !== undefined)) setFieldError(name, validators[name](value));
        onEdit?.();
      },
    };
  }

  function validate(form) {
    const results = Object.entries(validators).map(([name, validator]) => [name, validator(values[name])]);
    setFeedback(Object.fromEntries(results));
    const firstInvalid = results.find(([, message]) => message);
    if (firstInvalid) form.elements.namedItem(firstInvalid[0])?.focus();
    return !firstInvalid;
  }

  function reset() {
    setValues(initialValues);
    setFeedback({});
  }

  return { field, feedback, reset, setFieldError, validate, values };
}
