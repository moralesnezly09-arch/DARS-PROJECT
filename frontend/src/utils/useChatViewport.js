import { useCallback, useEffect } from "react";

/**
 * Keeps full-screen chat views sized to the active visual viewport so mobile
 * keyboards push the compose bar up and keep the latest messages in view.
 */
export function useChatViewport(bottomRef) {
  const scrollToBottom = useCallback(
    (behavior = "smooth") => {
      if (typeof window === "undefined") return;
      window.requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior, block: "end" });
      });
    },
    [bottomRef]
  );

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
      scrollToBottom("auto");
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
  }, [scrollToBottom]);

  return scrollToBottom;
}
