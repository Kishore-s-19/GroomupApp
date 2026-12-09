import { useLocation } from "react-router-dom";
import Header from "./Header/Header";

const HeaderSwitcher = () => {
  const location = useLocation();
  const isProductDetailPage = location.pathname.startsWith("/product/");

  return <Header variant={isProductDetailPage ? "product" : "default"} />;
};

export default HeaderSwitcher;
