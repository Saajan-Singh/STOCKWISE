import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, PanelHeader, SegmentedControl } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const options = [{ value: 'activity', text: 'Activity' }, { value: 'shipments', text: 'Shipments' }];

export default function RecentActivityCard({ feeds, drafts }) {
  const [selected, setSelected] = useState('activity');
  const [params] = useSearchParams();
  const audit = params.get('view') === 'audit-log';
  const events = selected === 'activity' ? [...drafts, ...feeds.activity] : feeds.shipments;

  return (
    <section className={styles.panel} id="audit-log" aria-labelledby="activity-heading">
      <PanelHeader id="activity-heading" icon="history" title={audit ? 'Complete audit log' : 'Recent activity & shipments'}>
        <SegmentedControl label="Activity feed" options={options} selected={selected} onChange={setSelected} />
      </PanelHeader>
      <ul className={styles.activityFeed} aria-live="polite">
        {(audit ? events : events.slice(0, 4)).map(event => (
          <li key={event.id} data-tone={event.tone}>
            <span className={styles.eventTime}>{event.time}</span>
            <div>
              <p><strong className={!event.highlight ? styles.eventHighlight : undefined}>{event.title}{event.highlight ? ': ' : ''}</strong>{event.highlight && <strong className={styles.eventHighlight}>{event.highlight}</strong>}</p>
              <small>{event.detail}</small>
            </div>
          </li>
        ))}
      </ul>
      <footer className={styles.panelFooter}>
        <Link className={styles.activityLink} to={audit ? '?' : '?view=audit-log'} onClick={() => setSelected('activity')}>
          <Icon name="receipt_long" />
          {audit ? 'Show recent activity' : 'View complete audit log'} <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </section>
  );
}
