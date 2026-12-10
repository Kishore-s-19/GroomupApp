import { useEffect, useState, useRef } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./HeroSlider.css";

const SLIDE_INTERVAL = 5500;

const slides = [
  {
    id: 0,
    type: "video",
    src: "/hero-section-video/1613171d-8635-49ca-8c0e-0dea9eb8f5bb.mp4",
    title: "Premium Hair & Skin Care",
    description:
      "Discover our advanced serums for healthier hair and glowing skin",
    cta: "Shop Serum",
    align: "left",
    category: "serum",
  },
  {
    id: 1,
    type: "image",
    src: "https://www.maincharacterindia.com/cdn/shop/files/Artboard_1_2x_2e728aff-0c23-42c7-9ce0-2956f8154cec.jpg?v=1756897634&width=1920",
    title: "Easy T-Shirts for Every Mood",
    description: "Laid-back comfort meets effortless charm",
    cta: "Shop T-Shirts",
    align: "left",
    objectPosition: "center center",
    category: "tshirts",
  },
  {
    id: 2,
    type: "image",
    src: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=1920",
    title: "Stylish Shirts for Every Occasion",
    description: "From casual to formal, find your perfect style",
    cta: "Shop Shirts",
    align: "left",
    objectPosition: "center 20%",
    category: "shirts",
  },
  {
    id: 3,
    type: "image",
    src: "https://prod-img.thesouledstore.com/public/theSoul/storage/mobile-cms-media-prod/banner-images/Cohesive-banners-Mens-bottoms_mZZni03.jpg?w=768",
    title: "Stylish Bottoms for Every Occasion",
    description: "From casual to formal, find your perfect fit",
    cta: "Shop Bottoms",
    align: "right",
    objectPosition: "center 20%",
    category: "bottoms",
  },
];

const HeroSlider = ({ onCategoryChange }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const intervalRef = useRef(null);
  const touchStartXRef = useRef(null);
  const touchStartYRef = useRef(null);
  const didSwipeRef = useRef(false);

  const startAutoSlide = () => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL);
  };

  const goToSlide = (index) => {
    clearInterval(intervalRef.current);
    setCurrentSlide(index);
    startAutoSlide();
  };

  const goToPrevSlide = (e) => {
    if (e) e.stopPropagation();
    goToSlide((currentSlide - 1 + slides.length) % slides.length);
  };

  const goToNextSlide = (e) => {
    if (e) e.stopPropagation();
    goToSlide((currentSlide + 1) % slides.length);
  };

  const handleSlideClick = (slide) => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (slide.category && typeof onCategoryChange === "function") {
      onCategoryChange(slide.category);
    }
  };

  useEffect(() => {
    startAutoSlide();
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const update = () => setIsMobile(media.matches);
    update();

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    }

    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  const handleTouchStart = (e) => {
    if (!isMobile || !e.touches || e.touches.length !== 1) return;
    didSwipeRef.current = false;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (!isMobile || touchStartXRef.current == null || touchStartYRef.current == null) return;
    const changed = e.changedTouches && e.changedTouches[0];
    if (!changed) return;

    const dx = changed.clientX - touchStartXRef.current;
    const dy = changed.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) < 45 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
    didSwipeRef.current = true;
    if (dx < 0) goToNextSlide();
    else goToPrevSlide();
  };

  return (
    <section className="hero">
      <div
        className="hero-slider"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`hero-slide ${index === currentSlide ? "active" : ""}`}
            onClick={() => handleSlideClick(slide)}
          >
            {slide.type === "video" ? (
              <div className="video-container">
                <video autoPlay muted loop playsInline>
                  <source src={slide.src} />
                </video>
              </div>
            ) : (
              <div className="hero-media">
                <img
                  src={slide.src}
                  alt={slide.title}
                  className="hero-slide-img"
                  style={{ objectPosition: slide.objectPosition || "center 20%" }}
                />
              </div>
            )}

            <div
              className={`hero-scrim ${
                slide.align === "right" ? "hero-scrim-right" : "hero-scrim-left"
              }`}
            />

            <div
              className={`hero-content ${
                slide.align === "right"
                  ? "hero-content-right"
                  : "hero-content-left"
              }`}
            >
              <h1>{slide.title}</h1>
              <p>{slide.description}</p>
              <button
                type="button"
                className="cta-button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSlideClick(slide);
                }}
              >
                {slide.cta}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* PREV / NEXT ARROWS */}
      <button
        type="button"
        className="hero-arrow prev"
        onClick={goToPrevSlide}
        aria-label="Previous slide"
      >
        <FiChevronLeft />
      </button>
      <button
        type="button"
        className="hero-arrow next"
        onClick={goToNextSlide}
        aria-label="Next slide"
      >
        <FiChevronRight />
      </button>

      {/* SLIDER INDICATORS */}
      <div className="slider-indicators">
        {slides.map((_, index) => (
          <div
            key={index}
            className={`indicator ${index === currentSlide ? "active" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(index);
            }}
          >
            {index === currentSlide && (
              <span
                className="indicator-progress"
                style={{ animationDuration: `${SLIDE_INTERVAL}ms` }}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default HeroSlider;
