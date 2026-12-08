import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

/**
 * Keeps full-screen chat views sized to the active visual viewport so mobile
 * keyboards push the compose bar up, and opens directly at the latest message.
 */
export function useChatViewport(bottomRef, containerRef, itemCount = 0, loading = false) {
  const hasInitialSnapRef = useRef(false);
  const prevCountRef = useRef(0);

  const snapToBottom = useCallback(() => {
    const el = containerRef?.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    bottomRef?.current?.scrollIntoView({ behavior: "auto", block: "end" });
  }, [bottomRef, containerRef]);

  const scrollToBottom = useCallback(
    (behavior = "smooth") => {
      if (typeof window === "undefined") return;
      if (behavior === "auto") {
        snapToBottom();
        window.requestAnimationFrame(snapToBottom);
        return;
      }
      window.requestAnimationFrame(() => {
        bottomRef?.current?.scrollIntoView({ behavior, block: "end" });
      });
    },
    [bottomRef, snapToBottom]
  );

  useLayoutEffect(() => {
    if (loading) {
      hasInitialSnapRef.current = false;
      prevCountRef.current = 0;
      return;
    }
    if (itemCount <= 0) {
      prevCountRef.current = 0;
      return;
    }

    if (!hasInitialSnapRef.current) {
      hasInitialSnapRef.current = true;
      prevCountRef.current = itemCount;
      snapToBottom();
      window.requestAnimationFrame(snapToBottom);
      return;
    }

    if (itemCount > prevCountRef.current) {
      prevCountRef.current = itemCount;
      scrollToBottom("smooth");
    } else {
      prevCountRef.current = itemCount;
    }
  }, [itemCount, loading, snapToBottom, scrollToBottom]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const root = document.documentElement;
    const vv = window.visualViewport;

    const syncViewport = () => {
      if (!vv) {
        root.style.removeProperty("--chat-vvh");
        return;
      }
      root.style.setProperty("--chat-vvh", `${Math.round(vv.height)}px`);
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
      snapToBottom();
    };

    syncViewport();

    if (vv) {
      vv.addEventListener("resize", syncViewport);
      vv.addEventListener("scroll", syncViewport);
    }

    return () => {
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
      }
      root.style.removeProperty("--chat-vvh");
    };
  }, [snapToBottom]);

  return scrollToBottom;
}
