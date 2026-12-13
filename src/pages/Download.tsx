import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Smartphone } from "lucide-react";
import { DemoLesson } from "@/components/demo/DemoLesson";
import { LandingLeo, WEBSITE_LEO } from "@/components/mascot/LandingLeo";
import { APP_STORE_URL, adventIsLive, detectDevice, type VisitorDevice } from "@/lib/appDownload";

/** The real first-open flow of the iPhone app, in order (screens recorded from build 1.2.4). */
const FIRST_OPEN = [
  { img: "/download/screen-hello.webp", title: "Meet Leo", text: "He coaches every lesson and keeps your streak honest." },
  { img: "/download/screen-industry.webp", title: "Pick your industry", text: "Fifteen to choose from. You can switch any time." },
  { img: "/download/screen-goal.webp", title: "Say why you're here", text: "Join an industry, invest, build a startup, or just get curious." },
  { img: "/download/screen-plan.webp", title: "Get your plan", text: "One lesson a day, aimed at your goal." },
  { img: "/download/screen-lesson.webp", title: "Start lesson one", text: "Right away. The account can wait until you're done." },
];

/** Same order, names and pictures as the app's industry picker (mobile/lib/markets.ts, mobile/assets/illustrations). */
const INDUSTRIES: [id: string, name: string][] = [
  ["aerospace", "Aerospace"], ["neuroscience", "Neuroscience"], ["ai", "AI & Machine Learning"], ["fintech", "Fintech"],
  ["ev", "Electric Vehicles"], ["biotech", "Biotech"], ["cleanenergy", "Clean Energy"], ["agtech", "AgTech"],
  ["climatetech", "Climate Tech"], ["cybersecurity", "Cybersecurity"], ["spacetech", "Space Tech"], ["robotics", "Robotics"],
  ["healthtech", "HealthTech"], ["logistics", "Logistics Tech"], ["web3", "Web3 & Crypto"],
];

const FAQ = [
  { q: "Is it really free?", a: "Yes. Every lesson, game, lab and Leo himself are free. The shop runs on the XP you earn by learning, never on money." },
  { q: "Which phones does it run on?", a: "Any iPhone on iOS 15.1 or later." },
  { q: "Is there an Android version?", a: "Not yet. MarketLingo is iPhone-only for now. You can still try a full demo lesson in your browser." },
  { q: "Do I need an account to start?", a: "No. You pick your industry and finish your first lesson first. You only make an account to keep your streak and XP." },
  { q: "How long does it take each day?", a: "About five minutes for the daily lesson. Games, cases and the news feed are there when you want more." },
];

const STEP_MS = 3400;

export default function Download() {
  const [device, setDevice] = useState<VisitorDevice>("other");
  const [showDemo, setShowDemo] = useState(false);
  const advent = adventIsLive();

  useEffect(() => {
    setDevice(detectDevice());
    const previous = document.title;
    document.title = "Download MarketLingo for iPhone";
    return () => { document.title = previous; };
  }, []);

  return (
    <div className="landing-site dl-page">
      <header className="dl-bar">
        <Link to="/" className="dl-brand" aria-label="MarketLingo home">
          <img src="/app-art/app-icon.webp" alt="" width={36} height={36} />
          <span>MarketLingo</span>
        </Link>
        <Link to="/" className="dl-back"><ArrowLeft size={16} aria-hidden="true" /> Website</Link>
      </header>

      <main>
        <section className="dl-hero" aria-labelledby="dl-title">
          <div className="dl-hero-copy">
            <p className="dl-kicker"><Smartphone size={16} aria-hidden="true" /> Free on iPhone</p>
            <h1 id="dl-title">Talk like an insider by your next interview.</h1>
            <p className="dl-lede">Five-minute lessons on the industry you want to work in, with Leo keeping you on track every day.</p>
            <GetApp device={device} onDemo={() => setShowDemo(true)} />
          </div>
          <FirstOpenTour />
        </section>

        <section id="new" className="dl-new" aria-labelledby="dl-new-title">
          <div className="dl-section-head">
            <h2 id="dl-new-title">New in 1.2.4</h2>
            <p>A fresh start for new learners, and more reasons to come back tomorrow.</p>
          </div>

          <div className={`dl-bento${advent ? "" : " dl-bento-no-advent"}`}>
            <article className="dl-tile dl-tile-streak">
              <div className="dl-tile-copy">
                <h3>Streak goals</h3>
                <p>Pick a target of 7, 14, 30, 60 or 100 days. Leo keeps count and reminds you before the day runs out.</p>
              </div>
              <div className="dl-streak-art">
                <LandingLeo source={WEBSITE_LEO.flame} alt="Leo next to his streak fire" className="dl-leo-flame" />
                <img className="dl-art" src="/download/streak-sheet.webp" alt="The streak goal sheet, showing 1 of 7 days" loading="lazy" width={700} height={727} />
              </div>
            </article>

            <article className="dl-tile dl-tile-shop">
              <div className="dl-tile-copy">
                <h3>Leo's shop</h3>
                <p>Spend the XP you earn on hats, glasses, capes and outfits for Leo. Nothing in it costs money.</p>
              </div>
              <div className="dl-shot"><img className="dl-art" src="/download/screen-dress.webp" alt="Dress Leo screen with hats to choose from" loading="lazy" width={600} height={1224} /></div>
            </article>

            <article className="dl-tile dl-tile-widgets">
              <div className="dl-tile-copy">
                <h3>Home screen widgets</h3>
                <p>Today's path, the term of the day and your streak, one glance from your home screen.</p>
              </div>
              <div className="dl-widgets">
                <img className="dl-art dl-widget-wide" src="/download/wbig.webp" alt="Term of the day widget" loading="lazy" width={1037} height={492} />
                <img className="dl-art" src="/download/wl.webp" alt="Today's path widget" loading="lazy" width={490} height={490} />
                <img className="dl-art" src="/download/wr.webp" alt="Streak reminder widget" loading="lazy" width={490} height={490} />
              </div>
            </article>

            {advent && (
              <article className="dl-tile dl-tile-advent">
                <div className="dl-tile-copy">
                  <h3>Advent calendar, Dec 12 to 24</h3>
                  <p>Finish the day's lesson to open a door: XP, Leo outfits, and the angel wings on the 24th.</p>
                </div>
                <img className="dl-art" src="/download/advent-card.webp" alt="Advent calendar card in the shop" loading="lazy" width={888} height={437} />
              </article>
            )}

            <article className="dl-tile dl-tile-perks">
              <div className="dl-tile-copy">
                <h3>Perks, coming soon</h3>
                <p>Trade XP for things that help your career, like a CV review from someone who hires or a call with a startup founder.</p>
              </div>
              <div className="dl-perks">
                <img className="dl-art" src="/download/perk2.webp" alt="Perk: your CV reviewed by someone who hires" loading="lazy" width={1018} height={1024} />
                <img className="dl-art" src="/download/perk3.webp" alt="Perk: a 30-minute call with a startup founder" loading="lazy" width={1018} height={1025} />
              </div>
            </article>
          </div>
        </section>

        <section className="dl-industries" aria-labelledby="dl-ind-title">
          <div className="dl-section-head">
            <h2 id="dl-ind-title">Fifteen industries to choose from</h2>
            <p>Each one has its own daily lessons, news feed, games and interview practice.</p>
          </div>
          <ul className="dl-chips">
            {INDUSTRIES.map(([id, name]) => (
              <li key={id}><img src={`/app-art/industries/${id}.webp`} alt="" width={32} height={32} loading="lazy" />{name}</li>
            ))}
          </ul>
        </section>

        <section className="dl-faq" aria-labelledby="dl-faq-title">
          <h2 id="dl-faq-title">Before you download</h2>
          <div className="dl-faq-list">
            {FAQ.map(item => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="dl-final" aria-labelledby="dl-final-title">
          <LandingLeo source={WEBSITE_LEO.wave} alt="Leo waving" className="dl-leo-wave" />
          <div className="dl-final-copy">
            <h2 id="dl-final-title">Your first lesson is waiting.</h2>
            <p>Download MarketLingo, pick an industry, and you're learning a minute later.</p>
            <GetApp device={device} onDemo={() => setShowDemo(true)} compact />
          </div>
        </section>
      </main>

      <footer className="dl-footer">
        <span>© {new Date().getFullYear()} MarketVerse LLC</span>
        <nav aria-label="Legal">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <span className="dl-mail">contactus@marketlingo.net</span>
        </nav>
      </footer>

      <AnimatePresence>
        {showDemo && (
          <DemoLesson
            onSignUp={() => {
              setShowDemo(false);
              if (device !== "android") window.open(APP_STORE_URL, "_blank", "noopener");
            }}
            onClose={() => setShowDemo(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** The download block: App Store button everywhere it helps, the QR code away from phones, an honest note on Android. */
function GetApp({ device, onDemo, compact = false }: { device: VisitorDevice; onDemo: () => void; compact?: boolean }) {
  if (device === "android") {
    return (
      <div className="dl-get">
        <p className="dl-android">MarketLingo is on iPhone only for now. Android is on our list.</p>
        <div className="dl-actions">
          <button type="button" className="dl-btn dl-btn-primary" onClick={onDemo}>Try a lesson in your browser</button>
        </div>
      </div>
    );
  }
  return (
    <div className={`dl-get${compact ? " dl-get-compact" : ""}`}>
      <div className="dl-actions">
        <a className="dl-btn dl-btn-primary" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
          Download on the App Store
        </a>
        <button type="button" className="dl-btn dl-btn-quiet" onClick={onDemo}>Try a lesson in your browser</button>
      </div>
      {device === "other" && (
        <div className="dl-qr">
          <img src="/download/app-store-qr.svg" alt="QR code that opens MarketLingo on the App Store" width={112} height={112} />
          <div>
            <strong>On your computer?</strong>
            <span>Point your iPhone camera here to open the App Store page.</span>
          </div>
        </div>
      )}
      {!compact && (
        <ul className="dl-promises">
          <li><Check size={15} aria-hidden="true" /> Free, nothing to buy</li>
          <li><Check size={15} aria-hidden="true" /> No account needed for lesson one</li>
        </ul>
      )}
    </div>
  );
}

/** The phone plays the real first-open flow; the list beside it names each screen and lets visitors jump. */
function FirstOpenTour() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);
  const [inView, setInView] = useState(true);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMoving(!motion.matches);
    update();
    motion.addEventListener("change", update);
    const observer = new IntersectionObserver(entries => setInView(entries.some(e => e.isIntersecting)));
    if (stage.current) observer.observe(stage.current);
    return () => { motion.removeEventListener("change", update); observer.disconnect(); };
  }, []);

  useEffect(() => {
    if (!moving || paused || !inView) return;
    const timer = window.setTimeout(() => setActive(i => (i + 1) % FIRST_OPEN.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [active, moving, paused, inView]);

  return (
    <div
      className="dl-tour"
      ref={stage}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="dl-stage">
        <div className="dl-phone" aria-hidden="true">
          <div className="dl-island" />
          <div className="dl-screen">
            {FIRST_OPEN.map((step, i) => (
              <img
                key={step.img}
                src={step.img}
                alt=""
                width={600}
                height={1207}
                loading={i === 0 ? "eager" : "lazy"}
                className={i === active ? "is-on" : undefined}
              />
            ))}
          </div>
        </div>
        <LandingLeo source={WEBSITE_LEO.wave} alt="Leo waving hello" className="dl-leo-hero" />
      </div>

      <div className="dl-steps">
        <p className="dl-steps-label">What the first minute looks like</p>
        <ol>
          {FIRST_OPEN.map((step, i) => (
            <li key={step.title}>
              <button
                type="button"
                className={i === active ? "is-on" : undefined}
                aria-current={i === active ? "step" : undefined}
                onClick={() => setActive(i)}
              >
                <span className="dl-step-num">{i + 1}</span>
                <span className="dl-step-text">
                  <strong>{step.title}</strong>
                  <span>{step.text}</span>
                </span>
                {i === active && moving && !paused && <span className="dl-step-timer" key={active} />}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
