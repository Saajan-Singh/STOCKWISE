import React from 'react';
import styles from './dashboard.module.css';

export function Icon({ name, className = '' }) {
  return <span className={`material-symbols-outlined ${styles.icon} ${className}`} aria-hidden="true">{name}</span>;
}

export function PanelHeader({ icon, id, title, children }) {
  return (
    <header className={styles.panelHeader}>
      <h2 id={id}><Icon name={icon} />{title}</h2>
      {children}
    </header>
  );
}

export function SegmentedControl({ label, options, selected, onChange, className = styles.segmented }) {
  return (
    <div className={className} role="group" aria-label={label}>
      {options.map(({ value, text, tone }) => (
        <button
          key={value}
          type="button"
          data-tone={tone}
          aria-pressed={selected === value}
          onClick={() => onChange(value)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function RequestError({ message, onRetry }) {
  return (
    <div className={styles.requestError} role="alert">
      <span>{message}</span>
      <button type="button" className={styles.darkButton} onClick={onRetry}>Retry</button>
    </div>
  );
}
