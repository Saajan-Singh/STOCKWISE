import React, { useState } from 'react';
import { PanelHeader, SegmentedControl } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const options = [{ value: 'fast', text: 'Fast moving' }, { value: 'slow', text: 'Slow stock' }];

export default function TopMoversCard({ datasets }) {
  const [selected, setSelected] = useState('fast');
  const { items, revenueShare } = datasets[selected];
  const maxUnits = Math.max(1, ...items.map(item => item.units));

  return (
    <section className={styles.panel} aria-labelledby="movers-heading">
      <PanelHeader id="movers-heading" icon="local_fire_department" title="Top movers & slow stock">
        <SegmentedControl label="Stock movers" options={options} selected={selected} onChange={setSelected} />
      </PanelHeader>
      <ol className={styles.movers}>
        {items.map((item, index) => (
          <li key={item.sku}>
            <div>
              <strong>{index + 1}. {item.name} ({item.sku})</strong>
              <span><b>{item.units} sold</b> this week</span>
            </div>
            <span className={styles.progressTrack} aria-hidden="true"><i style={{ width: `${item.units / maxUnits * 92}%` }} /></span>
          </li>
        ))}
      </ol>
      <footer className={styles.panelFooter}>{selected === 'fast' ? 'Fast movers' : 'Slow stock'} contribute:<strong>{revenueShare}% of weekly revenue</strong></footer>
    </section>
  );
}
