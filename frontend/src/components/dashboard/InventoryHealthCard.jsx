import React, { useState } from 'react';
import { PanelHeader } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const healthStatuses = [
  { key: 'healthy', label: 'Healthy', color: '#2e784b' },
  { key: 'reorder', label: 'Reorder', color: '#c58232' },
  { key: 'critical', label: 'Critical', color: '#b64430' },
  { key: 'noData', label: 'No Data', color: '#8298ad' },
];

export default function InventoryHealthCard({ health }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isTotalSelected, setIsTotalSelected] = useState(false);
  const { totalItems: total = 0, healthyPct: healthy, counts } = health ?? {};
  const segments = healthStatuses.map((status, index) => ({
    ...status,
    length: total ? counts[status.key] / total * 100 : 0,
    offset: total ? healthStatuses.slice(0, index).reduce((sum, previous) => sum + counts[previous.key], 0) / total * 100 : 0,
  }));

  return (
    <section className={styles.panel} aria-labelledby="health-heading">
      <PanelHeader id="health-heading" icon="donut_large" title="Inventory health" />
      <div className={styles.healthBody}>
        <div className={styles.donutArea}>
          <div className={styles.donut}>
            <svg viewBox="0 0 100 100" role="img" aria-label={health ? `${healthy}% of tracked inventory items are healthy` : 'Inventory health unavailable'}>
              <circle cx="50" cy="50" r="41" fill="none" stroke="#e5ecf3" strokeWidth="14" />
              {segments.filter(segment => segment.length > 0).map(segment => (
                <circle key={segment.key} cx="50" cy="50" r="41" stroke={segment.color} strokeWidth="14" fill="none"
                  pathLength="100" strokeDasharray={`${segment.length} ${100 - segment.length}`}
                  strokeDashoffset={-segment.offset} transform="rotate(-90 50 50)" />
              ))}
            </svg>
            <button
              type="button"
              className={styles.donutLabel}
              disabled={!health}
              aria-label={`Show total items (${total})`}
              aria-pressed={isTotalSelected}
              data-show-total={isHovered || isTotalSelected}
              onPointerEnter={event => {
                if (event.pointerType !== 'touch') setIsHovered(true);
              }}
              onPointerLeave={() => setIsHovered(false)}
              onClick={() => setIsTotalSelected(selected => !selected)}
            >
              <span className={styles.donutValue} aria-hidden="true"><strong>{health ? `${healthy}%` : '—'}</strong><small>Healthy</small></span>
              <span className={styles.donutValue} aria-hidden="true"><strong>{total}</strong><small>Total items</small></span>
            </button>
          </div>
        </div>
        <ul className={styles.healthLegend}>
          {healthStatuses.map(({ key, label }) => (
            <li key={key} data-tone={key}>
              <span className={styles.statusDot} aria-hidden="true" />
              <span>{label}</span>
              <strong>{counts?.[key] ?? '—'}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
