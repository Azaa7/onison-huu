import { useEffect, useState } from 'react'

const links = [['Тоглоом', '#about'], ['Онцлог', '#features'], ['Бидний тухай', '#maker'], ['Холбогдох', '#contact']]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
    <a className="brand" href="#top" aria-label="Оньсон хүү нүүр хуудас"><span className="brand-mark">О</span><span>ОНЬСОН<br /><em>ХҮҮ</em></span></a>
    <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}><span aria-hidden="true">{open ? 'x' : '≡'}</span><span className="sr-only">Цэс</span></button>
    <nav id="site-nav" className={`nav-links ${open ? 'nav-links--open' : ''}`} aria-label="Үндсэн навигаци">
      {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
      <a className="nav-order" href="#contact" onClick={() => setOpen(false)}>Захиалах <span aria-hidden="true">-&gt;</span></a>
    </nav>
  </header>
}