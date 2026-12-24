import { BookOpen, ChevronDown, ChevronLeft, GraduationCap, MessageCircleQuestionMark, Settings2 } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { useStore } from '../store/store';
import { type Phase, usePhase } from './phase';
import { polar, star } from './polar';

export const APP_NAME = 'Suhayl';

function Star({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true">
      <path d={star(10.5)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle r="3.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Prayer beads. */
function Beads() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
      {Array.from({ length: 9 }, (_, index) => polar(180 + (index + 1) * 36, 7.4, 12, 9.4)).map(({ x, y }) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="1.9" strokeWidth="1.5" />
      ))}
      <path d="M12 15.6v2.6M12 18.2l-2 4M12 18.2l2 4M12 18.2v4" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const AREAS = [
  { href: '/', name: 'Prières', icon: <Star /> },
  { href: '/coran', name: 'Coran', icon: <BookOpen size={24} strokeWidth={1.6} aria-hidden="true" /> },
  { href: '/fatwa', name: 'Fatwa', icon: <MessageCircleQuestionMark size={24} strokeWidth={1.6} aria-hidden="true" /> },
  { href: '/invocations', name: 'Invocations', icon: <Beads /> },
  { href: '/takwin', name: 'Takwin', icon: <GraduationCap size={24} strokeWidth={1.6} aria-hidden="true" /> },
];

/** The five areas. Every page that is not one of the others belongs to the prayers. */
function BottomBar() {
  const [path] = useLocation();
  const current = AREAS.find(({ href }) => href === path)?.href ?? '/';
  return (
    <nav className="areas" aria-label="Rubriques">
      {AREAS.map(({ href, name, icon }) => (
        <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}>
          {icon}
          {name}
        </Link>
      ))}
    </nav>
  );
}

const TABS = [
  { href: '/', name: 'Heures' },
  { href: '/qibla', name: 'Qibla' },
  { href: '/mosquees', name: 'Mosquées' },
];

/** The place, then the three pages about prayer. */
function PrayerHeader() {
  const [path] = useLocation();
  const { place } = useStore();
  return (
    <header>
      <div className="top">
        <Link href="/voyage" className="place" aria-label={`${place.name}, changer de lieu`}>
          <Star size={17} />
          <span>{place.name}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </Link>
        <Link href="/reglages" className="icon-button" aria-label="Réglage des horaires">
          <Settings2 size={21} strokeWidth={1.7} aria-hidden="true" />
        </Link>
      </div>
      <nav className="tabs" aria-label="Prières">
        {TABS.map(({ href, name }) => (
          <Link key={href} href={href} aria-current={href === path ? 'page' : undefined}>
            {name}
          </Link>
        ))}
        <Corner />
      </nav>
    </header>
  );
}

/** The interlaced corner that ends the line of the titles. */
function Corner() {
  return (
    <svg className="corner" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M29.5 0V29.5H0M23.5 6V23.5H6M29.5 11.5H17.5V29.5M29.5 17.5H11.5V29.5" />
    </svg>
  );
}

interface Props {
  title: string;
  action?: ReactNode;
  /** `prayers`: one of the three pages with tabs. `area`: opened by the bottom bar. `inner`: with a way back. */
  kind?: 'prayers' | 'area' | 'inner';
  phase?: Phase;
  children: ReactNode;
}

/** The frame of a screen. Its title takes the focus, so that screen readers say where we are. */
export function Page({ title, action, kind = 'inner', phase: forced, children }: Props) {
  const phase = usePhase(forced);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${title} - ${APP_NAME}`;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [title]);

  const h1 = (
    <h1 ref={heading} tabIndex={-1} className={kind === 'prayers' ? 'hidden' : undefined}>
      {title}
    </h1>
  );
  return (
    <div className={`screen ${phase}`}>
      {kind === 'prayers' && <PrayerHeader />}
      {kind === 'area' && (
        <header className="title">
          {h1}
          <Corner />
        </header>
      )}
      {kind === 'inner' && (
        <header className="title inner">
          <Link href="/" className="icon-button" aria-label="Retour à l'accueil">
            <ChevronLeft size={24} aria-hidden="true" />
          </Link>
          {h1}
          {action ?? <Corner />}
        </header>
      )}
      <main>
        {kind === 'prayers' && h1}
        {children}
      </main>
      <BottomBar />
    </div>
  );
}

/** The home page: its title is the next prayer, so it does not take the focus. */
export function HomeFrame({ children }: { children: ReactNode }) {
  const phase = usePhase();
  useEffect(() => {
    document.title = APP_NAME;
  }, []);
  return (
    <div className={`screen home ${phase}`}>
      <PrayerHeader />
      <main>{children}</main>
      <BottomBar />
    </div>
  );
}
