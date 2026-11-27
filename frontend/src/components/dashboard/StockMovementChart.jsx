import React, { useId, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PanelHeader, SegmentedControl } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const ranges = [{ value: '7D', text: '7D' }, { value: '30D', text: '30D' }];
const movementSeries = [
  { key: 'sold', name: 'Units Sold', color: '#C27803', fillOpacity: 0.18 },
  { key: 'restocked', name: 'Units Restocked', color: '#131A22', fillOpacity: 0.14 },
];
const units = new Intl.NumberFormat('en-IN');
const signedUnits = new Intl.NumberFormat('en-IN', { signDisplay: 'exceptZero' });

function MovementTooltip({ active, payload }) {
  const day = payload?.[0]?.payload;
  if (!active || !day) return null;

  return (
    <div className={styles.chartTooltip} role="status">
      <p>{day.label}</p>
      <dl>
        {movementSeries.map(({ key, name }) => (
          <div key={key}>
            <dt>{name}</dt>
            <dd>{units.format(day[key])} u</dd>
          </div>
        ))}
        <div>
          <dt>Net Change</dt>
          <dd>{signedUnits.format(day.restocked - day.sold)} u</dd>
        </div>
      </dl>
    </div>
  );
}

export default function StockMovementChart({ datasets }) {
  const [range, setRange] = useState('7D');
  const gradientId = useId();
  const series = datasets[range];
  const totals = useMemo(() => series.reduce((sum, day) => ({
    sold: sum.sold + day.sold,
    restocked: sum.restocked + day.restocked,
  }), { sold: 0, restocked: 0 }), [series]);
  const today = series.at(-1)?.label;
  const ticks = range === '7D' ? series.map(day => day.label) : series.filter((_, index) => index % 5 === 0 || index === series.length - 1).map(day => day.label);
  const maximum = Math.max(1, ...series.map(day => Math.max(day.sold, day.restocked)));
  const step = maximum <= 125 ? 25 : Math.ceil(maximum / 100) * 25;
  const chartTop = Math.ceil(maximum / step) * step;
  const unitTicks = Array.from({ length: chartTop / step + 1 }, (_, index) => index * step);
  const velocity = series.length ? (totals.sold / series.length).toFixed(1) : '0.0';

  return (
    <section className={styles.panel} aria-labelledby="movement-heading">
      <PanelHeader id="movement-heading" icon="monitoring" title="Stock movement trend">
        <SegmentedControl label="Stock movement date range" options={ranges} selected={range} onChange={setRange} />
      </PanelHeader>
      <div className={styles.chartSummary}>
        <div className={styles.chartLegend}>
          {movementSeries.map(({ key, name, color }) => (
            <span key={key}>
              <i className={styles.chartSwatch} style={{ backgroundColor: color }} />
              {name} ({units.format(totals[key])} total)
            </span>
          ))}
        </div>
        <p>Avg Velocity: <strong>{velocity} units/day</strong></p>
      </div>
      <div className={styles.chart} role="group" aria-label={`Stock movement for the last ${range === '7D' ? 7 : 30} days. ${totals.sold} units sold and ${totals.restocked} units restocked. Today: ${series.at(-1)?.sold ?? 0} sold and ${series.at(-1)?.restocked ?? 0} restocked.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 153 }}>
          <AreaChart data={series} margin={{ top: 12, right: 8, bottom: 2, left: 0 }}>
            <defs>
              {movementSeries.map(({ key, color, fillOpacity }) => (
                <linearGradient key={key} id={`${gradientId}-${key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="0" />
            <XAxis dataKey="label" ticks={ticks} interval={0} axisLine={false} tickLine={false} tickMargin={10} height={25} padding={{ left: 10, right: 14 }}
              tick={({ x, y, payload }) => <text x={x} y={y} dy={4} textAnchor="middle" className={payload.value === today ? styles.todayTick : styles.chartTick}>{payload.value}</text>}
            />
            <YAxis width={42} axisLine={false} tickLine={false} tick={{ className: styles.chartTick }} tickFormatter={value => `${value} u`} domain={[0, chartTop]} ticks={unitTicks} interval={0} />
            <Tooltip content={<MovementTooltip />} cursor={{ stroke: '#a8b8c8', strokeDasharray: '3 3' }} />
            {movementSeries.map(({ key, name, color }) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                name={name}
                stroke={color}
                strokeWidth={2.5}
                fill={`url(#${gradientId}-${key})`}
                fillOpacity={1}
                dot={{ r: 4, fill: color, stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: color, stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
