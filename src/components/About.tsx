import { motion } from 'framer-motion'

export function About() {
  return <section id="about" className="about-section content-width reveal-section">
    <div className="section-label">01 — Тоглоомын тухай</div>
    <div className="about-grid"><motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>Өв соёлоо<br /><i>гартаа атга.</i></motion.h2><div className="about-text"><p>“Оньсон хүү” бол монгол нүүдэлчдийн оньсого, ухаалаг сэтгэлгээнээс сэдэвлэсэн модон тоглоом.</p><p>Хүүхэд бүр өөрийн хурдаар туршиж, алдаж, дахин оролдсоор тайлах явцдаа асуудлыг өөр өнцгөөс харж сурна.</p><p>Гэр бүлээрээ хамтдаа тоглож, яриа хөөрөө, тэвчээр, өөртөө итгэх итгэлийг нэгэн зэрэг хөгжүүлэхэд зориулагдсан.</p><a className="text-link" href="#product-guide">Бүтээгдэхүүнтэй танилцах <span aria-hidden="true">-&gt;</span></a></div></div>
    <div className="about-stamp" aria-hidden="true">♡<br /><small>TOY WITH<br />A STORY</small></div>
  </section>
}