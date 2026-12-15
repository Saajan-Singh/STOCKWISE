export default function GaugeStrip() {
  return (
    <div className="gauge-strip" aria-hidden="true">
      <div className="gauge-segment gauge-segment--sage" />
      <div className="gauge-segment gauge-segment--amber" />
      <div className="gauge-segment gauge-segment--rust" />
    </div>
  );
}
