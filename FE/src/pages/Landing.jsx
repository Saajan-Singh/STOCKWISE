import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import BrandLink from '../components/BrandLink.jsx';
import logo from '../assets/logo-icon.png';
import '../styles/Landing.css';

const sections = [
  ['features', 'FEATURES'],
  ['how-it-works', 'HOW IT WORKS'],
  ['pricing', 'PRICING'],
  ['faq', 'FAQ'],
];

const inventory = [
  { sku: 'SKU-A892', name: 'Industrial Bearings', stock: 25, status: 'critical' },
  { sku: 'SKU-B441', name: 'Hydraulic Fluid (5G)', stock: 50, status: 'reorder' },
  { sku: 'SKU-C990', name: 'Safety Goggles', stock: 75, status: 'healthy' },
  { sku: 'SKU-D217', name: 'Packing Tape (48mm)', stock: 40, status: 'reorder' },
  { sku: 'SKU-E654', name: 'Steel Fasteners M8', stock: 88, status: 'healthy' },
];

const questions = [
  {
    ref: 'REF: FAQ-001 // DATA PRIVACY',
    question: 'Is my sales data private?',
    answer: 'You must sign in to access your sales records. StockWise uses the sales recorded in your account to calculate demand and reorder points.',
  },
  {
    ref: 'REF: FAQ-002 // ACCOUNTING',
    question: 'Do I need accounting experience?',
    answer: "Not at all. StockWise is built for warehouse managers and small business owners, not accountants. If you know your product SKUs and can enter a sales number, you're ready to go.",
  },
  {
    ref: 'REF: FAQ-003 // DATA IMPORT',
    question: 'Can I import existing sales history?',
    answer: 'Yes. You can import up to 24 months of historical sales data via a simple CSV upload. Our system will immediately use that history to calculate your first set of reorder points.',
  },
  {
    ref: 'REF: FAQ-004 // ALERTS',
    question: 'How are alerts sent?',
    answer: 'StockWise sends alerts via email on all plans. Pro users also receive SMS alerts and can configure webhook integrations for custom pipelines and third-party tools.',
  },
];

function StockBar({ stock, status }) {
  const bar = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { threshold: 0.3 });
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={bar}
      className="stock-bar"
      role="progressbar"
      aria-valuenow={stock}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={stock + '% stock remaining'}
    >
      <div className={'stock-bar__fill stock-bar__fill--' + status} style={{ width: visible ? stock + '%' : 0 }} />
    </div>
  );
}

function InventoryPreview() {
  return (
    <div className="hero__widget-wrapper">
      <div className="inventory-widget" role="region" aria-label="Active Inventory preview">
        <div className="inventory-widget__header">
          <span className="label-caps">ACTIVE INVENTORY</span>
          <span className="material-symbols-outlined" aria-hidden="true">more_horiz</span>
        </div>
        <div className="inventory-widget__rows">
          {inventory.map(({ sku, name, stock, status }) => (
            <div key={sku} className={status === 'healthy' ? 'inventory-row' : 'inventory-row inventory-row--' + status}>
              <div className="inventory-row__info">
                <span className="inventory-row__sku">{sku}</span>
                <span className="inventory-row__name">{name}</span>
              </div>
              <div className="inventory-row__status-area">
                <StockBar stock={stock} status={status} />
                <span className={'status-badge status-badge--' + status}>{status.toUpperCase()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="reorder-alert-card" aria-label="Reorder alert">
        <span className="material-symbols-outlined reorder-alert-card__icon" aria-hidden="true">warning</span>
        <span className="reorder-alert-card__text">3 items need reordering</span>
      </div>
    </div>
  );
}

function LandingFaq({ sectionRef }) {
  const [active, setActive] = useState(0);
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (active === displayed) return;
    const timer = window.setTimeout(() => setDisplayed(active), 150);
    return () => window.clearTimeout(timer);
  }, [active, displayed]);

  const { ref, question, answer } = questions[displayed];
  const panelStyle = { opacity: active === displayed ? 1 : 0, transition: 'opacity 200ms ease' };

  return (
    <section className="faq grid-bg" id="faq" ref={sectionRef}>
      <div className="faq__container">
        <h2 className="section-headline">Frequently Asked Questions</h2>
        <div className="faq__layout">
          <nav className="faq__tabs" role="tablist" aria-label="FAQ categories">
            {questions.map((item, index) => (
              <button
                key={item.ref}
                className={index === active ? 'faq-tab faq-tab--active' : 'faq-tab'}
                id={'faq-tab-' + index}
                role="tab"
                aria-selected={index === active}
                aria-controls="faq-panel"
                type="button"
                onClick={() => setActive(index)}
              >
                {item.question}
                {index === active && <div className="faq-tab__arrow" aria-hidden="true" />}
              </button>
            ))}
          </nav>
          <div className="faq__panel kraft-texture" id="faq-panel" role="tabpanel" aria-labelledby={'faq-tab-' + active}>
            <div className="faq__panel-ref" style={panelStyle}>{ref}</div>
            <h3 className="faq__panel-question" style={panelStyle}>{question}</h3>
            <p className="faq__panel-answer" style={panelStyle}>{answer}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const nav = useRef(null);
  const sectionNodes = useRef(Object.create(null));
  const { hash } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('features');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function updateNavbar() {
      setScrolled(window.scrollY > 10);
      const current = sections.findLast(([id]) => {
        const bounds = sectionNodes.current[id]?.getBoundingClientRect();
        return bounds && bounds.top <= 100;
      });
      setActiveSection(current?.[0]);
    }
    window.addEventListener('scroll', updateNavbar, { passive: true });
    return () => window.removeEventListener('scroll', updateNavbar);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutside(event) {
      if (!nav.current.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener('click', closeOutside);
    return () => document.removeEventListener('click', closeOutside);
  }, [menuOpen]);

  function scrollToSection(id, behavior = 'smooth') {
    const bounds = sectionNodes.current[id]?.getBoundingClientRect();
    if (!bounds) return;
    window.scrollTo({ top: bounds.top + window.scrollY - nav.current.offsetHeight, behavior });
  }

  useEffect(() => {
    if (hash) scrollToSection(hash.slice(1), 'instant');
  }, [hash]);

  function registerSection(id) {
    return node => { sectionNodes.current[id] = node; };
  }

  return (
    <div className="landing-page">
      <nav ref={nav} className={scrolled ? 'navbar scrolled' : 'navbar'} aria-label="Main navigation">
        <BrandLink className="navbar__brand" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })} />
        <div className={menuOpen ? 'navbar__links is-open' : 'navbar__links'} id="nav-links">
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={'#' + id}
              className={activeSection === id ? 'nav-link nav-link--active' : 'nav-link'}
              onClick={event => {
                event.preventDefault();
                scrollToSection(id);
                setMenuOpen(false);
              }}
            >
              {label}
            </a>
          ))}
        </div>
        <div className="navbar__actions">
          <Link className="btn btn--ghost" to="/login">LOG IN</Link>
          <Link className="btn btn--primary-action" to="/register">SIGN UP</Link>
        </div>
        <button
          className="navbar__hamburger"
          type="button"
          aria-label="Toggle menu"
          aria-controls="nav-links"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(open => !open)}
        >
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
        </button>
      </nav>
      <main className="main-content">
        <section className="hero grid-bg" id="hero">
          <div className="hero__container">
            <div className="hero__copy">
              <div className="badge badge--amber">DEMAND-BASED LOGISTICS</div>
              <h1 className="hero__headline">Know What To Reorder Before You Run Out</h1>
              <p className="hero__subtext">
                Stop guessing. We calculate your reorder point based on real demand
                patterns. Maintain optimal safety stock without tying up cash in
                dead inventory.
              </p>
              <div className="hero__ctas">
                <Link className="btn btn--cta-primary" to="/register">
                  GET STARTED FREE
                  <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                </Link>
                <button className="btn btn--cta-secondary" type="button" onClick={() => scrollToSection('how-it-works')}>
                  SEE HOW IT WORKS
                </button>
              </div>
            </div>
            <InventoryPreview />
          </div>
        </section>
        <section className="built-for-band" aria-label="Built for these business types">
          <div className="built-for__container">
            <span className="built-for__label">BUILT FOR BUSINESSES THAT MOVE REAL STOCK</span>
            <div className="built-for__chips">
              <div className="built-for__chip">
                <span className="material-symbols-outlined built-for__chip-icon" aria-hidden="true">shopping_bag</span>
                <span className="built-for__chip-text">RETAIL &amp; APPAREL</span>
              </div>
              <div className="built-for__chip">
                <span className="material-symbols-outlined built-for__chip-icon" aria-hidden="true">coffee</span>
                <span className="built-for__chip-text">CAFÉS &amp; FOOD</span>
              </div>
              <div className="built-for__chip">
                <span className="material-symbols-outlined built-for__chip-icon" aria-hidden="true">build</span>
                <span className="built-for__chip-text">AUTO PARTS</span>
              </div>
              <div className="built-for__chip">
                <span className="material-symbols-outlined built-for__chip-icon" aria-hidden="true">package_2</span>
                <span className="built-for__chip-text">E-COMMERCE FULFILLMENT</span>
              </div>
              <div className="built-for__chip">
                <span className="material-symbols-outlined built-for__chip-icon" aria-hidden="true">warehouse</span>
                <span className="built-for__chip-text">WHOLESALE &amp; DISTRIBUTION</span>
              </div>
            </div>
          </div>
        </section>
        <section className="features grid-bg" id="features" ref={registerSection('features')}>
          <div className="features__container">
            <div className="features__header">
              <span className="badge badge--amber-outline">WHAT'S INSIDE</span>
              <h2 className="features__headline">Built For How Small Businesses Actually Sell.</h2>
            </div>

            <div className="manifest-card perforated-top">
              <div className="manifest-card__header">
                <div className="manifest-card__title-group">
                  <h3 className="manifest-card__title">SHIPPING MANIFEST</h3>
                  <p className="manifest-card__docno">DOC. NO. 492-B // STOCKWISE</p>
                </div>
                <div className="manifest-card__qty">QTY: 03</div>
              </div>

              <article className="manifest-item">
                <div className="manifest-item__left">
                  <span className="material-symbols-outlined manifest-item__check" aria-hidden="true">check_box</span>
                  <div className="manifest-item__details">
                    <div className="manifest-item__title-row">
                      <span className="manifest-item__number">ITEM-01</span>
                      <h4 className="manifest-item__name">Real Demand Forecasting</h4>
                    </div>
                    <p className="manifest-item__desc">Automatically analyze historical sales data to predict future needs.</p>
                  </div>
                </div>
                <div className="manifest-item__stamp manifest-item__stamp--rot-pos" aria-label="Verified">VERIFIED</div>
              </article>

              <article className="manifest-item">
                <div className="manifest-item__left">
                  <span className="material-symbols-outlined manifest-item__check" aria-hidden="true">check_box</span>
                  <div className="manifest-item__details">
                    <div className="manifest-item__title-row">
                      <span className="manifest-item__number">ITEM-02</span>
                      <h4 className="manifest-item__name">Smart Safety Stock</h4>
                    </div>
                    <p className="manifest-item__desc">Keep enough buffer without tying up cash in dead inventory.</p>
                  </div>
                </div>
                <div className="manifest-item__stamp manifest-item__stamp--rot-neg" aria-label="Verified">VERIFIED</div>
              </article>

              <article className="manifest-item manifest-item--last">
                <div className="manifest-item__left">
                  <span className="material-symbols-outlined manifest-item__check" aria-hidden="true">check_box</span>
                  <div className="manifest-item__details">
                    <div className="manifest-item__title-row">
                      <span className="manifest-item__number">ITEM-03</span>
                      <h4 className="manifest-item__name">Critical Stock Alerts</h4>
                    </div>
                    <p className="manifest-item__desc">Get notified immediately when items hit their reorder point.</p>
                  </div>
                </div>
                <div className="manifest-item__stamp manifest-item__stamp--rot-sm" aria-label="Verified">VERIFIED</div>
              </article>
            </div>

          </div>
        </section>
        <section className="how-it-works paper-bg" id="how-it-works" ref={registerSection('how-it-works')}>
          <div className="how-it-works__container">
            <h2 className="section-headline">How It Works</h2>

            <div className="route-map">
              <svg className="route-map__svg" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
                <path className="route-line" d="M 200 60 L 800 240 L 200 440" fill="none" stroke="var(--ink-navy)"
                  strokeWidth="4" />
              </svg>

              <div className="route-step route-step--left route-step--top">
                <div className="route-step__card">
                  <div className="route-step__icon-node" aria-hidden="true">
                    <span className="material-symbols-outlined">local_shipping</span>
                  </div>
                  <div className="route-step__header">
                    <span className="route-step__number">01</span>
                    <h3 className="route-step__title">Log Your Sales</h3>
                  </div>
                  <p className="route-step__desc">Input your historical and current sales data.</p>
                </div>
              </div>

              <div className="route-step route-step--right route-step--mid">
                <div className="route-step__card">
                  <div className="route-step__icon-node route-step__icon-node--left" aria-hidden="true">
                    <span className="material-symbols-outlined">inventory</span>
                  </div>
                  <div className="route-step__header">
                    <span className="route-step__number">02</span>
                    <h3 className="route-step__title">Calculate Reorder Point</h3>
                  </div>
                  <p className="route-step__desc">Our system determines exactly when you need more stock.</p>
                </div>
              </div>

              <div className="route-step route-step--left route-step--bottom">
                <div className="route-step__card">
                  <div className="route-step__icon-node" aria-hidden="true">
                    <span className="material-symbols-outlined">warning</span>
                  </div>
                  <div className="route-step__header">
                    <span className="route-step__number">03</span>
                    <h3 className="route-step__title">Get Flagged</h3>
                  </div>
                  <p className="route-step__desc">Receive alerts before your inventory hits zero.</p>
                </div>
              </div>
            </div>

          </div>
        </section>
        <section className="testimonial grid-bg">
          <div className="testimonial__container">
            <div className="packing-slip">
              <div className="packing-slip__staple" aria-hidden="true"></div>

              <div className="packing-slip__header">
                <span className="packing-slip__label">PACKING SLIP / TESTIMONIAL</span>
                <div className="packing-slip__meta">
                  <span className="mono-text">DATE: 2024-10-24</span>
                  <span className="mono-text">TRACKING: 1Z99999999</span>
                </div>
              </div>

              <blockquote className="packing-slip__quote">
                "Since switching to StockWise, we haven't had a single out-of-stock
                event on our critical components. It's like having a full-time logistics
                manager on staff, but for a fraction of the cost."
              </blockquote>

              <div className="packing-slip__author">
                <span className="material-symbols-outlined packing-slip__avatar" aria-hidden="true">person</span>
                <div className="packing-slip__author-info">
                  <span className="packing-slip__author-name">JOHN DOE</span>
                  <span className="packing-slip__author-company">JD MANUFACTURING</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="pricing paper-bg" id="pricing" ref={registerSection('pricing')}>
          <div className="pricing__container">
            <h2 className="section-headline">Pricing Plans</h2>

            <div className="pricing__cards">

              <div className="pricing-card pricing-card--free">
                <h3 className="pricing-card__plan">Free</h3>
                <p className="pricing-card__description">Perfect for getting started and testing the waters.</p>
                <div className="pricing-card__price">
                  <span className="pricing-card__amount">$0</span>
                  <span className="pricing-card__period">/mo</span>
                </div>
                <div className="pricing-card__divider"></div>
                <ul className="pricing-card__features" role="list">
                  <li className="pricing-feature">
                    <span className="pricing-feature__check" aria-hidden="true">[X]</span>
                    Up to 25 Items
                  </li>
                  <li className="pricing-feature">
                    <span className="pricing-feature__check" aria-hidden="true">[X]</span>
                    Basic Forecasting
                  </li>
                  <li className="pricing-feature">
                    <span className="pricing-feature__check" aria-hidden="true">[X]</span>
                    Email Alerts
                  </li>
                </ul>
                <Link className="btn btn--pricing-ghost" to="/register">GET STARTED</Link>
              </div>

              <div className="pricing-card pricing-card--pro die-cut">
                <div className="pricing-card__recommended" aria-label="Recommended plan">RECOMMENDED</div>
                <h3 className="pricing-card__plan pricing-card__plan--pro">Pro</h3>
                <p className="pricing-card__description">For growing businesses with complex inventory needs.</p>
                <div className="pricing-card__price">
                  <span className="pricing-card__amount pricing-card__amount--pro">$49</span>
                  <span className="pricing-card__period">/mo</span>
                </div>
                <div className="pricing-card__divider"></div>
                <ul className="pricing-card__features pricing-card__features--lg" role="list">
                  <li className="pricing-feature pricing-feature--lg">
                    <span className="pricing-feature__check pricing-feature__check--lg" aria-hidden="true">[X]</span>
                    Unlimited Items
                  </li>
                  <li className="pricing-feature pricing-feature--lg">
                    <span className="pricing-feature__check pricing-feature__check--lg" aria-hidden="true">[X]</span>
                    Advanced Forecasting
                  </li>
                  <li className="pricing-feature pricing-feature--lg">
                    <span className="pricing-feature__check pricing-feature__check--lg" aria-hidden="true">[X]</span>
                    SMS &amp; Email Alerts
                  </li>
                  <li className="pricing-feature pricing-feature--lg">
                    <span className="pricing-feature__check pricing-feature__check--lg" aria-hidden="true">[X]</span>
                    API Access
                  </li>
                </ul>
                <Link className="btn btn--pricing-amber" to="/register">UPGRADE TO PRO</Link>
              </div>

            </div>
          </div>
        </section>
        <LandingFaq sectionRef={registerSection('faq')} />
        <section className="final-cta ink-navy" id="final-cta">
          <div className="final-cta__container">
            <div className="final-cta__copy">
              <h2 className="final-cta__headline">
                Stop Guessing.<br />
                Start Tracking.
              </h2>
              <p className="final-cta__status">STATUS: AWAITING DEPLOYMENT</p>
            </div>
            <div className="final-cta__action">
              <Link className="btn btn--cta-amber" to="/register">
                GET STARTED FREE
              </Link>
            </div>
          </div>

          <div className="cta-seal" aria-hidden="true">
            <div className="cta-seal__inner">
              <span className="cta-seal__text">CLEARED<br />FOR<br />SHIPMENT</span>
            </div>
          </div>
        </section>
      </main>
      <footer className="footer ink-navy" role="contentinfo">
        <div className="footer__container">
          <div className="footer__brand">
          <img src={logo} alt="StockWise Logo" />
          </div>
          <nav className="footer__nav" aria-label="Footer navigation">
            <a className="footer__link" href="#">Privacy</a>
            <a className="footer__link" href="#">Terms</a>
            <a className="footer__link" href="#">Contact</a>
            <span className="footer__copy">&copy; 2024 StockWise</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
