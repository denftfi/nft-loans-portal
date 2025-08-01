import { useEffect, useState } from "react";

export const useScrollPosition = () => {
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [isNearBottom, setIsNearBottom] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollBottom, setScrollBottom] = useState(0);
  const [debounce, setDebounce] = useState<NodeJS.Timeout>();

  const updateValues = () => {
    const body = document.body;
    const scrollBottom = body.scrollTop + body.clientHeight;
    const bottom = Math.max(body.scrollHeight, body.offsetHeight);
    const _isAtBottom = bottom <= scrollBottom;
    setIsAtBottom(_isAtBottom);

    const _isNearBottom = scrollBottom >= bottom - body.clientHeight * 0.5;
    setIsNearBottom(_isNearBottom);

    setScrollTop(body.scrollTop);
    setScrollBottom(scrollBottom);
  };

  useEffect(() => {
    const handleScroll = () => {
      setDebounce(setTimeout(() => updateValues(), 300));
    };

    document.body.addEventListener("scroll", handleScroll);
    return () => {
      if (debounce) clearTimeout(debounce);
      document.body.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    updateValues();
  }, [document.body.scrollHeight, document.body.offsetHeight]);

  return { isAtBottom, isNearBottom, scrollTop, scrollBottom };
};
