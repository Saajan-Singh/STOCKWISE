import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { PanelHeader, SegmentedControl } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const ranges = [{ value: '7D', text: '7D' }, { value: '30D', text: '30D' }];

function TodayValue({ x, y, width, value, index, lastIndex, color }) {
  if (index !== lastIndex) return null;
  return <text x={x + width / 2} y={y - 5} textAnchor="middle" fill={color} className={styles.chartValue}>{value}</text>;
}

export default function StockMovementChart({ datasets }) {
  const [range, setRange] = useState('7D');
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
          <span><i className={styles.soldSwatch} />Units Sold ({totals.sold.toLocaleString('en-IN')} total)</span>
          <span><i className={styles.restockedSwatch} />Units Restocked ({totals.restocked.toLocaleString('en-IN')} total)</span>
        </div>
        <p>Avg Velocity: <strong>{velocity} units/day</strong></p>
      </div>
      <div className={styles.chart} role="img" aria-label={`Grouped bar chart for the last ${range === '7D' ? 7 : 30} days. ${totals.sold} units sold and ${totals.restocked} units restocked. Today: ${series.at(-1)?.sold ?? 0} sold and ${series.at(-1)?.restocked ?? 0} restocked.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 153 }}>
          <BarChart data={series} margin={{ top: 14, right: 2, bottom: 0, left: 0 }} barGap={4} barCategoryGap={range === '7D' ? '27%' : '13%'} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="#dce4ed" />
            <XAxis dataKey="label" ticks={ticks} interval={0} tickSize={0} tickMargin={7} height={21}
              tick={({ x, y, payload }) => <text x={x} y={y} dy={4} textAnchor="middle" className={payload.value === today ? styles.todayTick : styles.chartTick}>{payload.value}</text>}
            />
            <YAxis width={42} axisLine={false} tickLine={false} tick={{ className: styles.chartTick }} tickFormatter={value => `${value} u`} domain={[0, chartTop]} ticks={unitTicks} interval={0} />
            {today && <ReferenceArea x1={today} x2={today} ifOverflow="visible" fill="#fff2e1" fillOpacity={0.75} stroke="#c58232" strokeDasharray="3 2" strokeOpacity={0.85} />}
            <Bar dataKey="sold" fill="#c58232" stroke="#80501a" maxBarSize={17} isAnimationActive={false}>
              <LabelList content={props => <TodayValue {...props} lastIndex={series.length - 1} color="#8a5014" />} />
            </Bar>
            <Bar dataKey="restocked" fill="#131a22" maxBarSize={17} isAnimationActive={false}>
              <LabelList content={props => <TodayValue {...props} lastIndex={series.length - 1} color="#131a22" />} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
