import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronRight, Sparkles, Check, ArrowRight, Download, Smartphone, Quote
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoLesson } from "@/components/demo/DemoLesson";
import { LandingLeo } from "@/components/mascot/LandingLeo";
import leoMascot from "@/assets/mascot/leo-reference.png";
import leoSticker from "@/assets/leo-sticker.png";
import maximePortrait from "@/assets/maxime-lucas-founder.jpg.asset.json";
import sophiaPortrait from "@/assets/sophia-hernandez-cofounder.png.asset.json";
import { APP_STORE_URL, DOWNLOAD_PATH, detectDevice, downloadHref, type VisitorDevice } from "@/lib/appDownload";

/** The phone app's own icon and art, exported to public/app-art from mobile/assets. */
const appIcon = "/app-art/app-icon.webp";
const ART = "/app-art";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  })
};

/** Same names, order and pictures as the app's industry picker (mobile/lib/markets.ts, mobile/assets/illustrations). */
const markets = [
  { name: "Aerospace", id: "aerospace" },
  { name: "Neuroscience", id: "neuroscience" },
  { name: "AI & Machine Learning", id: "ai" },
  { name: "Fintech", id: "fintech" },
  { name: "Electric Vehicles", id: "ev" },
  { name: "Biotech", id: "biotech" },
  { name: "Clean Energy", id: "cleanenergy" },
  { name: "AgTech", id: "agtech" },
  { name: "Climate Tech", id: "climatetech" },
  { name: "Cybersecurity", id: "cybersecurity" },
  { name: "Space Tech", id: "spacetech" },
  { name: "Robotics", id: "robotics" },
  { name: "HealthTech", id: "healthtech" },
  { name: "Logistics Tech", id: "logistics" },
  { name: "Web3 & Crypto", id: "web3" },
];

const features = [
  {
    icon: `${ART}/feature-lessons.webp`,
    title: "Daily Micro-Lessons",
    desc: "6 swipeable slides per day, written like a brilliant professor — not a textbook."
  },
  {
    icon: `${ART}/feature-games.webp`,
    title: "Games & Drills",
    desc: "Flashcards, word match, true/false — make industry jargon stick through play."
  },
  {
    icon: `${ART}/feature-news.webp`,
    title: "Real-Time News",
    desc: "Curated daily industry news with AI summaries. Stay current from day one."
  },
  {
    icon: `${ART}/feature-interview.webp`,
    title: "Interview Lab",
    desc: "Mock interviews with AI feedback. Behavioral, technical, and case study prep."
  },
  {
    icon: `${ART}/feature-investing.webp`,
    title: "Investment Lab",
    desc: "Paper trading, thesis building, portfolio construction — learn to analyze like a pro."
  },
  {
    icon: `${ART}/feature-streaks.webp`,
    title: "Streaks & Leaderboards",
    desc: "XP, levels, achievements, and friends. Stay motivated with daily streaks."
  },
];

const steps = [
  {
    num: "01",
    title: "Pick your industry",
    desc: "Choose from 15 markets — aerospace, EVs, biotech, and more.",
    icon: `${ART}/icon-globe.webp`,
  },
  {
    num: "02",
    title: "Learn 5 min/day",
    desc: "Swipe through lessons, play games, and read curated news.",
    icon: `${ART}/icon-stopwatch.webp`,
  },
  {
    num: "03",
    title: "Become an insider",
    desc: "Walk into your next interview speaking the industry's language.",
    icon: `${ART}/icon-briefcase.webp`,
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const [showDemo, setShowDemo] = useState(false);
  const [device, setDevice] = useState<VisitorDevice>("other");
  useEffect(() => { setDevice(detectDevice()); }, []);
  /** iPhone visitors go straight to the App Store; everyone else gets the download page with its QR code. */
  const openDownload = () => {
    if (device === "ios") window.open(APP_STORE_URL, "_blank", "noopener");
    else navigate(DOWNLOAD_PATH);
  };

  return (
    <div className="landing-site min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <nav className="landing-nav fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-b border-border pt-safe sm:pt-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="landing-nav-brand flex items-center gap-2.5">
            <img src={appIcon} alt="" width={36} height={36} className="w-9 h-9 rounded-[22%] shadow-sm" />
            <span className="landing-heading font-bold text-lg text-foreground">MarketLingo</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground ml-8">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#markets" className="hover:text-foreground transition-colors">Markets</a>
            <a href="#about" className="hover:text-foreground transition-colors">About</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Free</a>
            <Link to="/download" className="hover:text-foreground transition-colors">Download</Link>
          </div>
          <div className="landing-nav-actions flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")} className="hidden sm:inline-flex">
              Sign in
            </Button>
            <Button size="sm" onClick={() => setShowDemo(true)} className="bg-primary hover:bg-primary/90 rounded-full px-4 sm:rounded-md">
              <span className="sm:hidden">Try demo</span><span className="hidden sm:inline">Try a Demo Lesson</span>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="landing-mobile-hero sm:hidden">
        <div className="landing-mobile-copy">
          <span className="landing-eyebrow">YOUR DAILY INDUSTRY EDGE</span>
          <h1 className="landing-display">Become an<br /><span>insider.</span></h1>
          <p>Get fluent in the industries shaping tomorrow, five minutes at a time.</p>
          <Button onClick={() => setShowDemo(true)} className="landing-primary-cta">
            Try a Demo Lesson <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </Button>
          <div className="landing-secondary-actions">
            <a href={downloadHref(device)} target={device === "ios" ? "_blank" : undefined} rel="noopener noreferrer">Get the iPhone app <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></a>
            <span aria-hidden="true">·</span>
            <Button variant="link" onClick={() => navigate("/auth")}>Sign in</Button>
          </div>
        </div>
        <div className="landing-mobile-art" aria-label="Preview of the MarketLingo app">
          <LandingLeo className="landing-leo-mobile" />
          <div className="landing-phone"><img src="/download/screen-lesson.webp" alt="A MarketLingo lesson on the iPhone app" width={600} height={1207} /></div>
          <span className="landing-art-caption">LESSON ONE</span>
        </div>
      </section>

      <section className="hidden sm:block pt-32 pb-20 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-6xl mx-auto relative">
          <div className="text-center max-w-3xl mx-auto">
            {/* Leo mascot */}
            <LandingLeo className="landing-leo-desktop" />

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6"
            >
              <Link
                to="/download#new"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold hover:bg-primary/15 transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                New in 1.2.4: streak goals, Leo's shop and widgets
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="landing-hero-title text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6"
            >
              Talk like an insider by your next interview.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
            >
              Five-minute daily lessons, real industry news and practice that feels like a game.
              For interviews, investing, or just being curious.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <button type="button" onClick={() => setShowDemo(true)} className="dl-btn dl-btn-primary">
                Try a Demo Lesson
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={openDownload} className="dl-btn dl-btn-quiet">
                <Download className="w-5 h-5" aria-hidden="true" />
                Download the App
              </button>
            </motion.div>

            {/* Available on iOS badge */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-sm text-muted-foreground mt-4 flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              Free on iPhone.
              <Link to="/download" className="font-semibold text-primary hover:underline">On a computer? Scan the QR code</Link>
            </motion.p>
          </div>
        </div>
      </section>

      {/* Social proof strip */}
      <section className="landing-proof py-8 border-y border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center gap-8 text-muted-foreground text-sm">
          {[
            { icon: "icon-globe", label: "15 Industries" },
            { icon: "icon-book", label: "180 Days of Content" },
            { icon: "icon-brief", label: "AI-Powered Feedback" },
            { icon: "icon-medal", label: "University-Grade Curriculum" },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-2">
              <img src={`${ART}/${item.icon}.webp`} alt="" width={28} height={28} className="landing-proof-icon" />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              Three steps to insider status
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              No boring textbooks. No 40-hour courses. Just 5 minutes a day.
            </motion.p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i + 1}
                className="relative p-8 rounded-3xl bg-card border border-border hover:border-primary/30 transition-colors group"
              >
                <div className="text-5xl font-black text-primary/15 mb-4 group-hover:text-primary/25 transition-colors">
                  {step.num}
                </div>
                <img src={step.icon} alt="" loading="lazy" width={64} height={64} className="landing-step-icon" />
                <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                <p className="text-muted-foreground">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Meet Leo section */}
      <section className="hidden sm:block py-20 px-4 sm:px-6 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="flex flex-col md:flex-row items-center gap-10"
          >
            <motion.div
              variants={fadeUp}
              custom={0}
              className="flex-shrink-0"
            >
              <LandingLeo clip="jump" className="landing-leo-companion" />
            </motion.div>
            <div>
              <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-bold mb-4">
                Meet Leo, your AI companion
              </motion.h2>
              <motion.p variants={fadeUp} custom={2} className="text-muted-foreground text-lg mb-4">
                Leo guides you through every lesson, celebrates your wins, and keeps you motivated with streaks and XP.
                He's not just a mascot — he's your personal industry tutor.
              </motion.p>
              <motion.div variants={fadeUp} custom={3} className="flex flex-wrap gap-3">
                {["Voice chat", "Quiz feedback", "Daily tips", "Streak reminders"].map((tag) => (
                  <span key={tag} className="text-sm bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium">
                    {tag}
                  </span>
                ))}
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-4 sm:px-6 bg-secondary/20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              Everything you need to master an industry
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              Lessons, games, news, mock interviews, investment simulations — all in one app.
            </motion.p>
          </motion.div>

          <div className="landing-features">
            {features.map((feat, i) => (
              <motion.div
                key={feat.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="landing-feature"
              >
                <img src={feat.icon} alt="" loading="lazy" width={640} height={400} className="landing-feature-art" />
                <div className="landing-feature-copy">
                  <h3>{feat.title}</h3>
                  <p>{feat.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* App Screenshots Preview */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-12"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              See it in action
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              Real screens from the iPhone app, version 1.2.4.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex gap-3 overflow-x-auto pb-4 px-4 snap-x snap-mandatory scrollbar-hide lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0"
          >
            {[
              { src: "/download/screen-hello.webp", label: "Meet Leo" },
              { src: "/download/screen-industry.webp", label: "Pick your industry" },
              { src: "/download/screen-plan.webp", label: "Your plan" },
              { src: "/download/screen-lesson.webp", label: "Daily lessons" },
              { src: "/download/screen-streak.webp", label: "Streak goals" },
              { src: "/download/screen-dress.webp", label: "Leo's shop" },
            ].map((shot, i) => (
              <motion.div
                key={shot.label}
                variants={fadeUp}
                custom={i}
                className="flex-shrink-0 snap-center"
              >
                <div className="w-48 sm:w-56 lg:w-auto rounded-2xl overflow-hidden border border-border shadow-xl bg-card">
                  <img src={shot.src} alt={shot.label} loading="lazy" width={600} height={1207} className="w-full aspect-[600/1207] object-cover object-top" />
                </div>
                <p className="text-sm text-muted-foreground text-center mt-3 font-medium">{shot.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Markets */}
      <section id="markets" className="py-24 px-4 sm:px-6 bg-secondary/20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              15 industries. One app.
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              Each market has 180 days of curated content — lessons, news, drills, and more.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="landing-markets"
          >
            {markets.map((m, i) => (
              <motion.div
                key={m.name}
                variants={fadeUp}
                custom={i * 0.5}
                className="landing-market"
              >
                <img src={`${ART}/industries/${m.id}.webp`} alt="" loading="lazy" width={160} height={160} />
                <p>{m.name}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* About / Founder story */}
      <section id="about" className="py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              Why we built MarketLingo
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              Three different takes. One obsession: helping you speak your industry like an insider.
            </motion.p>
          </motion.div>

          <div className="space-y-10">
            {/* Maxime post */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              custom={0}
              className="rounded-3xl bg-card border border-border p-8 sm:p-10 overflow-hidden relative"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
              <div className="relative flex flex-col md:flex-row items-center gap-8 md:gap-10">
                <div className="flex-shrink-0">
                  <img
                    src={maximePortrait.url}
                    alt="Maxime Lucas, Founder & CEO of MarketLingo"
                    className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-background shadow-xl ring-2 ring-primary/10"
                  />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <Quote className="w-8 h-8 text-blue-500 mb-3 mx-auto md:mx-0" />
                  <p className="text-lg sm:text-xl leading-relaxed text-foreground font-medium mb-4">
                    "How do we find the idea for a startup? There are so many of them already."
                  </p>
                  <p className="text-muted-foreground mb-5">
                    Newspace Economy class, at Berkeley. The professor's answer was simple: speak, breathe, eat and sleep your industry until you become fluent enough to come up with your own idea.
                  </p>
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                    <span className="font-bold text-foreground">Maxime Lucas</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-sm text-muted-foreground">Founder & CEO</span>
                    <span className="text-xs bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full">Aerospace, UC Berkeley</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Sophia post */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              custom={1}
              className="rounded-3xl bg-card border border-border p-8 sm:p-10 overflow-hidden relative"
            >
              <div className="absolute top-0 left-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/3" />
              <div className="relative flex flex-col md:flex-row-reverse items-center gap-8 md:gap-10">
                <div className="flex-shrink-0">
                  <img
                    src={sophiaPortrait.url}
                    alt="Sophia Hernández, Co-founder of MarketLingo"
                    className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-background shadow-xl ring-2 ring-primary/10"
                  />
                </div>
                <div className="flex-1 text-center md:text-right">
                  <Quote className="w-8 h-8 text-purple-500 mb-3 mx-auto md:ml-auto" />
                  <p className="text-lg sm:text-xl leading-relaxed text-foreground font-medium mb-4">
                    "Right after our Newspace Economy class, Maxime came up to me and told me he had an idea. He pitched it to me, and I was in!"
                  </p>
                  <p className="text-muted-foreground mb-5">
                    A premed neuroscience student and an aerospace engineer walked out of the same class with the same problem. So we decided to build the tool we wished we'd had.
                  </p>
                  <div className="flex flex-wrap items-center justify-center md:justify-end gap-3">
                    <span className="text-xs bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2.5 py-1 rounded-full">Premed Neuroscience, UC Berkeley</span>
                    <span className="text-sm text-muted-foreground">Co-founder</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="font-bold text-foreground">Sophia Hernández</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Leo post */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              custom={2}
              className="hidden sm:block rounded-3xl bg-card border border-border p-8 sm:p-10 overflow-hidden relative"
            >
              <div className="absolute bottom-0 left-1/2 w-72 h-72 bg-orange-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
              <div className="relative flex flex-col md:flex-row items-center gap-8 md:gap-10">
                <div className="flex-shrink-0">
                  <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/20 border-4 border-background shadow-xl ring-2 ring-primary/10 flex items-center justify-center p-2">
                    <img
                      src={leoSticker}
                      alt="Leo, Chief Fluency Officer of MarketLingo"
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <Quote className="w-8 h-8 text-orange-500 mb-3 mx-auto md:mx-0" />
                  <p className="text-lg sm:text-xl leading-relaxed text-foreground font-medium mb-4">
                    "Fox. I speak, breathe, eat and sleep all 15 industries so you don't have to. (Kidding — you do.)"
                  </p>
                  <p className="text-muted-foreground mb-5">
                    Leo is your AI companion inside the app: he coaches every lesson, reacts to your answers, celebrates streaks, and nudges you back when you slip. He's basically the fox version of that professor.
                  </p>
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                    <span className="font-bold text-foreground">Leo</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-sm text-muted-foreground">Chief Fluency Officer</span>
                    <span className="text-xs bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2.5 py-1 rounded-full">Fox mascot & AI tutor</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Free */}
      <section id="pricing" className="py-24 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="text-center mb-12"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              Completely free.
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground text-lg max-w-xl mx-auto">
              Every lesson, lab and feature is included. No subscriptions, no paid tiers, nothing to buy.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="p-8 rounded-3xl bg-card border border-border max-w-md mx-auto"
          >
            <h3 className="text-xl font-bold mb-1">Everything included</h3>
            <p className="text-muted-foreground text-sm mb-6">For every learner</p>
            <div className="text-4xl font-extrabold mb-8">
              $0<span className="text-lg font-normal text-muted-foreground">/mo</span>
            </div>
            <ul className="space-y-3 mb-8">
              {[
                "All industry markets",
                "Daily micro-lessons, games & drills",
                "Interview Lab with AI feedback",
                "Investment Lab & simulations",
                "AI mentor chat (Leo)",
                "News feed, streaks & XP",
                "Leo's shop, paid for with the XP you earn",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <button type="button" onClick={openDownload} className="dl-btn dl-btn-primary w-full">
              <Download className="w-5 h-5" aria-hidden="true" />
              Download Free
            </button>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 sm:px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          custom={0}
          className="max-w-3xl mx-auto text-center p-12 rounded-3xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20"
        >
          <img src={leoMascot} alt="Leo" className="hidden sm:block w-20 h-20 mx-auto mb-6 drop-shadow-lg" />
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to become an industry insider?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Join professionals, students, and curious minds mastering new industries — 5 minutes at a time.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button type="button" onClick={() => setShowDemo(true)} className="dl-btn dl-btn-primary">
                Try a Demo Lesson
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            <button type="button" onClick={openDownload} className="dl-btn dl-btn-quiet">
                <Download className="w-5 h-5" aria-hidden="true" />
                Download on iOS
              </button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <img src={appIcon} alt="" width={32} height={32} className="w-8 h-8 rounded-[22%] shadow-sm" />
              <span className="font-bold text-foreground">MarketLingo</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm text-muted-foreground">
              <Link to="/download" className="hover:text-foreground transition-colors">Download</Link>
              <a href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</a>
              <a href="/terms" className="hover:text-foreground transition-colors">Terms of Service</a>
              <a href="mailto:contactus@marketlingo.net" className="hover:text-foreground transition-colors">Contact</a>
              <span className="hidden sm:inline">•</span>
              <span>© {new Date().getFullYear()} MarketLingo. All rights reserved.</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Demo Lesson Overlay */}
      <AnimatePresence>
        {showDemo && (
          <DemoLesson
            onSignUp={() => {
              setShowDemo(false);
              openDownload();
            }}
            onClose={() => setShowDemo(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
