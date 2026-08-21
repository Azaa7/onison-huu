import { motion } from 'framer-motion'

const items = [['01', 'Логик сэтгэлгээ', 'Асуудлыг задлан бодож, шийдэл олох бүтээлч тоглоом.'], ['02', 'Гар урлал', 'Мод бүрийн онцлогийг мэдэрсэн, нэг бүрчлэн өнгөлсөн.'], ['03', 'Байгальд ээлтэй', 'Бат бөх, байгалийн мод. Дараагийн үед үлдэх чанар.'], ['04', 'Өв соёл', 'Монгол ахуй, нүүдэлчдийн ухааныг тоглоомоор өвлүүлнэ.']]

export function Features() {
  return <section id="features" className="features-section"><div className="content-width"><div className="section-label section-label--light">02 — Яагаад Оньсон хүү вэ?</div><div className="features-heading"><h2>Жижигхэн мод.<br /><i>Том ертөнц.</i></h2><p>Тоглох бүрд шинэ нууц илэрнэ. Хүүхдийн гар, ухаан, төсөөлөл гурав нэг дор ажиллана.</p></div><div className="feature-grid">{items.map(([number, title, text], index) => <motion.article className="feature-card" key={number} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }}><span className="feature-number">{number}</span><h3>{title}</h3><p>{text}</p><span className="feature-arrow" aria-hidden="true">-&gt;</span></motion.article>)}</div></div></section>
}