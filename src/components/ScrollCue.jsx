import { useEffect, useState } from 'react';
import { ChevronDown, Mouse } from 'lucide-react';
import './ScrollCue.css';

export default function ScrollCue({ onScrollDown, hidden = false }) {
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    const update = () => setHasMore(window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 12);
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(document.body);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const visible = hasMore && !hidden;
  return <button className="scroll-indicator" type="button" onClick={onScrollDown}
    aria-label="Scroll to your year summary" disabled={!visible} aria-hidden={!visible}>
    <Mouse className="scroll-indicator__mouse" aria-hidden="true" strokeWidth={1.5} />
    <ChevronDown className="scroll-indicator__chevron" aria-hidden="true" strokeWidth={1.5} />
  </button>;
}
