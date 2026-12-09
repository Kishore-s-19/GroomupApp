import { Link } from "react-router-dom";
import { FaGooglePlay, FaApple } from "react-icons/fa";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="hm-footer">
      <div className="hm-footer-grid">
        {/* SHOP */}
        <div className="hm-footer-col">
          <h3>SHOP</h3>
          <ul>
            <li><Link to="/">Collections</Link></li>
            <li><Link to="/category/tshirts">T-Shirts</Link></li>
            <li><Link to="/category/shirts">Shirts</Link></li>
            <li><Link to="/category/bottoms">Bottoms</Link></li>
            <li><Link to="/category/serum">Serum</Link></li>
            <li><Link to="/category/accessories">Accessories</Link></li>
            <li><Link to="/favorites">Favourites</Link></li>
          </ul>
        </div>

        {/* CORPORATE INFO */}
        <div className="hm-footer-col">
          <h3>CORPORATE INFO</h3>
          <ul>
            <li><Link to="/store-locator">Find a Store</Link></li>
            <li><Link to="/contact">About Groomup</Link></li>
            <li><a href="#newsletter">Groomup Membership</a></li>
            <li><a href="#">Sustainability</a></li>
            <li><a href="#">Press &amp; Media</a></li>
          </ul>
        </div>

        {/* HELP */}
        <div className="hm-footer-col">
          <h3>HELP</h3>
          <ul>
            <li><Link to="/contact">Customer Service</Link></li>
            <li><Link to="/track-order">Track Order</Link></li>
            <li><Link to="/profile">My Account</Link></li>
            <li><a href="#">Returns &amp; Exchange</a></li>
            <li><a href="#">Shipping Policy</a></li>
          </ul>
        </div>

        {/* JOIN / APP / SUPPORT */}
        <div className="hm-footer-col">
          <h3>JOIN GROOMUP</h3>
          <p className="hm-footer-perk">
            Become a Groomup member to enjoy 10% off your first order, priority dispatch, and curated drops.
          </p>
          <div className="hm-footer-apps">
            <a href="#" className="hm-app-btn">
              <FaGooglePlay />
              <span>Google Play</span>
            </a>
            <a href="#" className="hm-app-btn">
              <FaApple />
              <span>App Store</span>
            </a>
          </div>
          <div className="hm-footer-support">
            <p>support@groomup.in</p>
            <p>+91 9696333000 (Mon–Sat, 10:30–18:00)</p>
          </div>
        </div>
      </div>

      <div className="hm-footer-bottom">
        <div className="hm-footer-payments">
          <span>VISA</span>
          <span>MASTERCARD</span>
          <span>UPI</span>
          <span>RAZORPAY</span>
        </div>
        <div className="hm-footer-logo">GROOMUP</div>
        <div className="hm-footer-region">INDIA | Rs. (INR)</div>
        <p className="hm-footer-disclaimer">
          The content of this site is copyright-protected and is the property of Groomup Apparels Pvt Ltd.
          Lotus Corporate Park Wing 002 - 1502, Goregaon, Mumbai - 400063. Demo/portfolio storefront.
        </p>
        <div className="hm-footer-copy">
          &copy; {new Date().getFullYear()} Groomup. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
