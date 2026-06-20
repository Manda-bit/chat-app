// src/hooks/useAutoScroll.js
import { useEffect, useRef, useState, useCallback } from "react";

const NEAR_BOTTOM_PX = 80;

/**
 * Keeps a scroll container pinned to the bottom as new content arrives,
 * unless the user has scrolled up to read history — in which case it shows
 * a "new messages" affordance instead of yanking their view down.
 */
export function useAutoScroll(dependencyList) {
  const containerRef = useRef(null);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const wasNearBottomRef = useRef(true);

  const isNearBottom = (el) =>
    el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;

  const scrollToBottom = useCallback((behavior = "smooth") => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    setShowJumpToBottom(false);
  }, []);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const near = isNearBottom(el);
    wasNearBottomRef.current = near;
    if (near) setShowJumpToBottom(false);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (wasNearBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
    } else {
      setShowJumpToBottom(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencyList);

  return { containerRef, handleScroll, showJumpToBottom, scrollToBottom };
}
