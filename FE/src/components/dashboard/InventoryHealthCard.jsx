import React, { useState } from 'react';
import { PanelHeader } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const healthStatuses = [
  { key: 'healthy', label: 'Healthy', color: '#2e784b' },
  { key: 'reorder', label: 'Reorder', color: '#c58232' },
  { key: 'critical', label: 'Critical', color: '#b64430' },
  { key: 'noData', label: 'No Data', color: '#8298ad' },
];
const radius = 43;
const circumference = 2 * Math.PI * radius;

export default function InventoryHealthCard({ health }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isTotalSelected, setIsTotalSelected] = useState(false);
  const counts = health?.counts;
  const healthyPct = Number.isFinite(health?.healthyPct) ? health.healthyPct : 0;
  const totalItems = Number.isFinite(health?.totalItems) && health.totalItems > 0 ? health.totalItems : 0;
  const segments = healthStatuses.map(status => {
    const value = counts?.[status.key];
    const count = Number.isFinite(value) && value > 0 ? value : 0;
    const share = totalItems ? count / totalItems * 100 : 0;
    return { ...status, count, share };
  });
  const activeSegments = totalItems > 0 ? segments.filter(({ count }) => count > 0) : [];
  let cumulativeCount = 0;
  const arcs = activeSegments.map(({ key, color, count }) => {
    const start = circumference * (cumulativeCount / totalItems);
    cumulativeCount += count;
    const end = circumference * (cumulativeCount / totalItems);
    return { key, color, start, length: end - start };
  });

  return (
    <section className={styles.panel} aria-labelledby="health-heading">
      <PanelHeader id="health-heading" icon="donut_large" title="Inventory health" />
      <div className={styles.healthBody}>
        <div className={styles.donutArea}>
          <div className={styles.donut}>
            <svg viewBox="-2 -2 104 104" role="img" aria-label={health ? `${healthyPct}% of tracked inventory items are healthy` : 'Inventory health unavailable'}>
              <circle cx="50" cy="50" r="51" fill="none" stroke="#cbd5e1" strokeWidth="1"
                strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
              <circle cx="50" cy="50" r={radius} fill="none" stroke="#e5ecf3" strokeWidth="12" />
              {arcs.map(({ key, color, start, length }) => (
                <circle key={key} cx="50" cy="50" r={radius} stroke={color} strokeWidth="12" strokeLinecap="butt" fill="none"
                  pathLength={circumference}
                  strokeDasharray={length === circumference ? undefined : `${length} ${circumference - length}`}
                  strokeDashoffset={-start} transform="rotate(-90 50 50)" />
              ))}
            </svg>
            <button
              type="button"
              className={styles.donutLabel}
              disabled={!health}
              aria-label={`Show total items (${totalItems})`}
              aria-pressed={isTotalSelected}
              data-show-total={isHovered || isTotalSelected}
              onPointerEnter={event => {
                if (event.pointerType !== 'touch') setIsHovered(true);
              }}
              onPointerLeave={() => setIsHovered(false)}
              onClick={() => setIsTotalSelected(selected => !selected)}
            >
              <span className={styles.donutValue} aria-hidden="true"><strong>{health ? `${healthyPct}%` : '—'}</strong><small>Healthy</small></span>
              <span className={styles.donutValue} aria-hidden="true"><strong>{totalItems}</strong><small>Total items</small></span>
            </button>
          </div>
        </div>
        <ul className={styles.healthBreakdown}>
          {segments.map(({ key, label, count, share }) => (
            <li className={styles.healthCell} key={key} data-tone={key} data-active={count > 0}>
              <span className={styles.healthStatusLabel}>
                <span className={styles.healthSwatch} aria-hidden="true" />
                {label}
              </span>
              <span className={styles.healthStatusValues}>
                <strong>{health ? count : '—'}</strong>
                <span>{health ? `${Math.round(share)}%` : '—'}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
