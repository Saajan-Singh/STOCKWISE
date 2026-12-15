import { PanelHeader } from '../components/dashboard/PanelControls.jsx';
import styles from '../components/dashboard/dashboard.module.css';

export default function Settings() {
  return (
    <div className={styles.dashboard}>
      <section className={styles.panel} aria-labelledby="settings-heading">
        <PanelHeader id="settings-heading" title="Settings" icon="settings" />
        <p className={styles.panelFooter}>Settings will be available here.</p>
      </section>
    </div>
  );
}
