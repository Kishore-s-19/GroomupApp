import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import HeroSlider from "../components/HeroSlider/HeroSlider";
import ProductGrid from "../components/ProductGrid/ProductGrid";
import NewsletterPopup from "../components/NewsletterPopup/NewsletterPopup";
import { hasScrollPosition } from "../utils/scrollRestore";

import "../assets/styles/homepage.css";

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
