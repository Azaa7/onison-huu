import { motion } from 'framer-motion'

const details = [
  ['01', 'Хэнд зориулав?', '5-аас дээш насны хүүхэд, гэр бүлээрээ тоглох дуртай хүн бүрт.'],
  ['02', 'Багцад юу багтах вэ?', 'Гараар өнгөлсөн модон оньсон тоглоом, хадгалах уут, тоглох заавар.'],
  ['03', 'Ямар модоор хийдэг вэ?', 'Байгалийн шинж чанараа хадгалсан, хүүхдэд ээлтэй модон материал.'],
  ['04', 'Хэр удаан тоглох вэ?', 'Нэг шийдэлд хүрэх хугацаа хүн бүрт өөр. Дахин тоглох бүрд шинэ арга олно.'],
]

export function ProductGuide() {
  return <section id="product-guide" className="about-section content-width"><div className="section-label">01.5 — Бүтээгдэхүүний дэлгэрэнгүй</div><div className="about-grid"><motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>Тоглоомын цаана<br /><i>нэг түүх бий.</i></motion.h2><div className="about-text"><p>Оньсон хүү нь зөвхөн тайлдаг тоглоом биш. Хүүхэд өөрийн гараар монгол ахуйн нэг хэсгийг мэдэрч, аливааг яаран бус тэвчээртэйгээр шийдэх дадалтай болно.</p><p>Дэлгэцгүй, батарейгүй, нас дамжин хадгалагдах тоглоом. Төрсөн өдөр, шинэ гэр, баяр ёслолд утгатай бэлэг болж чадна.</p></div></div><div className="feature-grid">{details.map(([number, title, text], index) => <motion.article className="feature-card" key={number} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }}><span className="feature-number">{number}</span><h3>{title}</h3><p>{text}</p></motion.article>)}</div></section>
}