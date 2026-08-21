import './App.css'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { About } from './components/About'
import { ProductGuide } from './components/ProductGuide'
import { Features } from './components/Features'
import { Gallery } from './components/Gallery'
import { AboutMaker } from './components/AboutMaker'
import { Testimonials } from './components/Testimonials'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'

function App() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Үндсэн хэсэг рүү очих</a>
      <Navbar />
      <main id="main-content">
        <Hero />
        <About />
        <ProductGuide />
        <Features />
        <Gallery />
        <AboutMaker />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}

export default App
