import { useEffect, useState } from 'react';
import { localDateKey } from './localDate.js';

export default function useLocalToday() {
  const [today, setToday] = useState(() => localDateKey(new Date()));

  useEffect(() => {
    let timer;
    function update() {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(localDateKey(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(update, midnight - now);
    }
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return today;
}
