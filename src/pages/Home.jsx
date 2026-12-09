import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import HeroSlider from "../components/HeroSlider/HeroSlider";
import ProductGrid from "../components/ProductGrid/ProductGrid";
import NewsletterPopup from "../components/NewsletterPopup/NewsletterPopup";
import { hasScrollPosition } from "../utils/scrollRestore";

import "../assets/styles/homepage.css";

const EDITORIAL_TILES = [
  {
    title: "T-SHIRTS",
    subtitle: "Relaxed & Everyday Cuts",
    category: "tshirts",
    to: "/category/tshirts",
  },
  {
    title: "SHIRTS",
    subtitle: "Tailored & Linen Staples",
    category: "shirts",
    to: "/category/shirts",
  },
  {
    title: "SERUMS",
    subtitle: "Hair & Skin Essentials",
    category: "serum",
    to: "/category/serum",
  },
  {
    title: "BOTTOMS",
    subtitle: "Chinos, Trousers & Denim",
    category: "bottoms",
    to: "/category/bottoms",
  },
];

const Home = () => {
  const { category: categoryParam } = useParams();
  const [showPopup, setShowPopup] = useState(false);
  const [subscriberEmail, setSubscriberEmail] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    categoryParam ?? "all"
  );
  const [categoryChangeSource, setCategoryChangeSource] = useState(null);
  const [isRestoring, setIsRestoring] = useState(hasScrollPosition());

  useEffect(() => {
    setSelectedCategory(categoryParam ?? "all");
  }, [categoryParam]);

  useEffect(() => {
    if (isRestoring) {
      const interval = setInterval(() => {
        if (!hasScrollPosition()) {
          setIsRestoring(false);
          clearInterval(interval);
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [isRestoring]);

  const handleCategoryChange = (nextCategory, source = "filters") => {
    setCategoryChangeSource(source);
    setSelectedCategory(nextCategory || "all");
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    if (email) {
      setSubscriberEmail(email);
      setShowPopup(true);
      e.target.reset();
    }
  };

  const closePopup = () => {
    setShowPopup(false);
  };

  return (
    <main className={`home-page ${isRestoring ? "restoring-scroll" : ""}`}>
      <HeroSlider onCategoryChange={(c) => handleCategoryChange(c, "hero")} />

      {/* H&M Editorial Department Strip */}
      <section className="hm-editorial-strip" aria-label="Featured departments">
        <div className="hm-editorial-grid">
          {EDITORIAL_TILES.map((tile) => (
            <Link
              key={tile.category}
              to={tile.to}
              className="hm-editorial-tile"
              onClick={() => handleCategoryChange(tile.category, "editorial")}
            >
              <span className="hm-editorial-kicker">DEPARTMENT</span>
              <h2>{tile.title}</h2>
              <p>{tile.subtitle}</p>
              <span className="hm-editorial-cta">SHOP NOW →</span>
            </Link>
          ))}
        </div>
      </section>

      <ProductGrid
        selectedCategory={selectedCategory}
        onCategoryChange={(c) => handleCategoryChange(c, "filters")}
        categoryChangeSource={categoryChangeSource}
      />

      {/* Minimalist H&M Service Highlights */}
      <section className="services">
        <div className="services-container">
          <div className="service-item">
            <i className="fas fa-shipping-fast" aria-hidden="true"></i>
            <h3>FREE SHIPPING</h3>
            <p>ON ORDERS ABOVE RS. 999</p>
          </div>

          <div className="service-item">
            <i className="fas fa-clock" aria-hidden="true"></i>
            <h3>2-HOUR DISPATCH</h3>
            <p>EXPRESS FULFILLMENT</p>
          </div>

          <div className="service-item">
            <i className="fas fa-users" aria-hidden="true"></i>
            <h3>TRUSTED BY 2M+</h3>
            <p>CUSTOMERS ACROSS INDIA</p>
          </div>
        </div>
      </section>

      {/* H&M Membership & Newsletter Band */}
      <section className="newsletter" id="newsletter">
        <span className="hm-newsletter-kicker">GROOMUP MEMBERSHIP</span>
        <h2>Become a member &amp; get 10% off</h2>
        <p>
          Sign up for exclusive drops, member-only pricing, and early access to seasonal edits.
        </p>

        <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Enter your email address"
            required
            aria-label="Email address for newsletter"
          />
          <button type="submit">JOIN NOW</button>
        </form>
      </section>

      {showPopup && (
        <NewsletterPopup email={subscriberEmail} onClose={closePopup} />
      )}
    </main>
  );
};

export default Home;
