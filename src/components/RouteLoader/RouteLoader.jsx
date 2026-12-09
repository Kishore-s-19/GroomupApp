import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./RouteLoader.css";

const RouteLoader = ({ children }) => {
  const location = useLocation();
  const [transitioning, setTransitioning] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setTransitioning(true);
    const timer = setTimeout(() => {
      setTransitioning(false);
    }, 320);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      {transitioning && (
        <div className="hm-route-loader" aria-live="polite" aria-label="Loading page">
          <div className="hm-route-progress" />
          <div className="hm-route-logo">GROOMUP</div>
        </div>
      )}
      {children}
    </>
  );
};

export default RouteLoader;
