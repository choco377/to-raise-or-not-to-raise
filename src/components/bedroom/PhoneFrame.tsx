import type { ReactNode } from 'react';
import './Phone.css';

interface PhoneFrameProps {
  /** Turn the screen down (e.g. putting the phone aside). */
  dimmed?: boolean;
  className?: string;
  children: ReactNode;
}

/** The phone's case and screen. What's on the screen is passed in as children. */
export default function PhoneFrame({ dimmed = false, className, children }: PhoneFrameProps) {
  return (
    <div className={['phone', className].filter(Boolean).join(' ')} data-dimmed={dimmed || undefined}>
      <div className="phone__body">
        <div className="phone__screen">
          {children}
          <div className="phone__dim" />
        </div>
      </div>
    </div>
  );
}

/** Signal bars and battery for a status bar. `battery` is 0–1; low battery turns red. */
export function StatusIcons({ battery = 0.55 }: { battery?: number }) {
  const low = battery <= 0.15;
  return (
    <svg className="phone__status-icons" viewBox="0 0 40 14" aria-hidden="true">
      <path d="M2 12 V9 M6 12 V7 M10 12 V5 M14 12 V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <rect x="20" y="3" width="16" height="9" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="22" y="5" width={Math.max(1.2, 12 * battery)} height="5" rx="1" fill={low ? '#e5484d' : 'currentColor'} />
      <path d="M37.5 6 V9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
