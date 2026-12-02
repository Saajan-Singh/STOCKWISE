import React from 'react';
import { Icon } from './dashboard/PanelControls.jsx';
import styles from './PageHeader.module.css';

export default function PageHeader({ id, icon, title, subtitle, children, controlsClassName = '', feedback, printable = false }) {
  return (
    <header className={`${styles.header} ${printable ? styles.printable : ''}`}>
      <div className={styles.title}>
        <h1 id={id}><Icon name={icon} /> {title}</h1>
        {subtitle && <p className={styles.subtitle} aria-live="polite">{subtitle}</p>}
      </div>
      {children && <div className={`${styles.controls} ${controlsClassName}`}>{children}</div>}
      {feedback}
    </header>
  );
}

export function PageSearch({ label, placeholder, value, onChange }) {
  return (
    <label className={styles.search}>
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
      <Icon name="search" />
    </label>
  );
}
