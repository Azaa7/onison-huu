import { motion } from 'framer-motion'
import heroImg from '../assets/hero.png'

export function Hero() {
  return <section id="top" className="hero-section">
    <div className="hero-copy">
      <motion.p className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>Уламжлалтай тоглоом · Ирээдүйтэй сэтгэлгээ</motion.p>
      <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, delay: .1 }}>Гараар бүтээгдсэн<br /><span>ухаалаг тоглоом.</span></motion.h1>
      <motion.p className="hero-lede" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, delay: .2 }}>Монгол ахуйг хүүхдийн гарт ойртуулж, тоглоомоор дамжуулан сэтгэх ур чадварыг нээе.</motion.p>
      <motion.a className="button button--blue" href="#contact" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .35 }}>Худалдаж авах <span aria-hidden="true">-&gt;</span></motion.a>
    </div>
    <motion.div className="hero-object" initial={{ opacity: 0, scale: .85, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1, delay: .15, ease: 'easeOut' }}>
    <div className="object-ring" /><img src={heroImg} width="337" height="355" alt="Оньсон хүүгийн модон тоглоом" /><span className="object-note">01 / 04<br /><b>Ухаан<br />гарын аясаар.</b></span>
    </motion.div>
    <div className="hero-meta"><span>UJI ORGIL</span><span>EST. 2010</span><span>MADE IN MONGOLIA</span></div>
  </section>
}