import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HERO_SLIDES, HOME_CATEGORIES } from "../assets/homeData";
import ProductCard from "../components/ProductCard";
import { luxeApi } from "../services/api";

export default function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [arrivals, setArrivals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Home | LUXE.";
    let active = true;
    luxeApi
      .getProducts("collection=new&sort=newest&perPage=4")
      .then((res) => {
        if (active) setArrivals(res.items || []);
      })
      .catch(() => {
        if (active) setError("Unable to load products right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const titleParts = currentSlide.title.split(" ");
  const firstWord = titleParts[0];
  const restWords = titleParts.slice(1).join(" ");

  return (
    <>
      <section className="hero" aria-label="Featured collections">
        <div className="hero-copy">
          <h1 id="hero-title">
            {firstWord}
            {restWords && (
              <>
                <br />
                {restWords}
              </>
            )}
          </h1>
          <p id="hero-subtitle">{currentSlide.subtitle}</p>
          <Link className="btn" id="hero-cta" to={currentSlide.ctaHref}>
            {currentSlide.ctaText} &rarr;
          </Link>
        </div>
        <div className="hero-media">
          <img id="hero-image" src={currentSlide.image} alt={currentSlide.alt} />
          <div className="hero-controls">
            <span id="hero-counter">
              0{slideIdx + 1} / 0{HERO_SLIDES.length}
            </span>
            <button
              type="button"
              id="hero-prev"
              aria-label="Previous slide"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
            >
              &larr;
            </button>
            <button
              type="button"
              id="hero-next"
              aria-label="Next slide"
              onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
            >
              &rarr;
            </button>
          </div>
        </div>
      </section>

      <ul className="perks">
        <li>
          <svg viewBox="0 0 24 24">
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          <div>
            <b>Free Shipping</b>On all orders
          </div>
        </li>
        <li>
          <svg viewBox="0 0 24 24">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <div>
            <b>Easy Returns</b>Hassle-free 30 days
          </div>
        </li>
        <li>
          <svg viewBox="0 0 24 24">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <polyline points="9 12 11 14 15 10" />
          </svg>
          <div>
            <b>Secure Payment</b>100% encrypted checkout
          </div>
        </li>
      </ul>

      <div className="section-head">
        <h2>Shop by Category</h2>
        <Link to="/products">View All &rarr;</Link>
      </div>
      <section className="grid three" id="home-categories">
        {HOME_CATEGORIES.map((c) => (
          <Link className="cat-card" to={c.href} key={c.name}>
            <img src={c.image} alt={`${c.name} fashion collection`} />
            <b>{c.name}</b>
          </Link>
        ))}
      </section>

      <div className="section-head">
        <h2>New Arrivals</h2>
        <Link to="/products?sort=newest">View All &rarr;</Link>
      </div>
      <section className="grid four" id="home-arrivals">
        {loading ? (
          <p className="muted">Loading new arrivals...</p>
        ) : error ? (
          <p className="muted">{error}</p>
        ) : (
          arrivals.map((p) => <ProductCard key={p.id} product={p} />)
        )}
      </section>

      <section className="banner">
        <div className="banner-copy">
          <h2>
            Winter Collection
            <br />
            Up to 50% Off
          </h2>
          <p>Warm cashmere layers, ribbed knits, and tailored coats for the season.</p>
          <Link className="btn" to="/products?collection=winter">
            Shop Now &rarr;
          </Link>
        </div>
        <img
          src="/images/banner-winter.jpg"
          alt="Woman wearing an oatmeal ribbed turtleneck sweater"
        />
      </section>
    </>
  );
}
