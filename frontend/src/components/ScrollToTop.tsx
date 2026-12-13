import { useEffect } from "react";
import { useLocation } from "react-router";

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const scrollToTop = () => {
      // Dashboard main content scroll
      const main = document.querySelector("main");

      if (main) {
        main.scrollTo({
          top: 0,
          left: 0,
          behavior: "smooth",
        });
      }

      // Browser window scroll
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "smooth",
      });

      // HTML and body scroll
      document.documentElement.scrollTo({
        top: 0,
        left: 0,
        behavior: "smooth",
      });

      document.body.scrollTo({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
    };

    const frame = requestAnimationFrame(() => {
      scrollToTop();
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
};

export default ScrollToTop;
