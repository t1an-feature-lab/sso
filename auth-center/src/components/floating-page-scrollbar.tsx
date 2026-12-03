"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { usePathname } from "next/navigation";
import "./floating-page-scrollbar.css";

interface ScrollbarState {
  canScroll: boolean;
  trackTop: number;
  trackHeight: number;
  thumbHeight: number;
  thumbTop: number;
}

const initialState: ScrollbarState = {
  canScroll: false,
  trackTop: 4,
  trackHeight: 0,
  thumbHeight: 36,
  thumbTop: 0,
};

function findPageScroller(): HTMLElement | null {
  if (typeof document === "undefined") return null;

  const mainScroller = document.querySelector<HTMLElement>(
    '.astryx-layout-content[role="main"]',
  );
  if (mainScroller) {
    const overflowY = getComputedStyle(mainScroller).overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      mainScroller.scrollHeight > mainScroller.clientHeight + 1
    ) {
      return mainScroller;
    }
  }

  if (document.body.scrollHeight > document.body.clientHeight + 1) {
    return document.body;
  }

  return mainScroller ?? document.body;
}

/**
 * Renders a floating overlay scrollbar that occupies zero layout space.
 */
export function FloatingPageScrollbar() {
  const pathname = usePathname();
  const [state, setState] = useState<ScrollbarState>(initialState);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isEdgeHovered, setIsEdgeHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const scrollerRef = useRef<HTMLElement | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startScrollTop: number;
    maxScroll: number;
    maxThumbTop: number;
  } | null>(null);

  useEffect(() => {
    const observedElements = new Set<Element>();
    const resizeObserver = new ResizeObserver(() => {
      scheduleMeasure();
    });

    function observeTarget(el: Element | null) {
      if (!el || observedElements.has(el)) return;
      observedElements.add(el);
      resizeObserver.observe(el);
    }

    function measure() {
      rafRef.current = null;
      const scroller = findPageScroller();
      scrollerRef.current = scroller;

      observeTarget(document.body);
      if (scroller && scroller !== document.body) {
        observeTarget(scroller);
        observeTarget(scroller.firstElementChild);
      }

      if (!scroller) {
        setState((prev) => (prev.canScroll ? initialState : prev));
        return;
      }

      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 1) {
        setState((prev) => (prev.canScroll ? initialState : prev));
        return;
      }

      const rect =
        scroller === document.body
          ? { top: 0, bottom: window.innerHeight }
          : scroller.getBoundingClientRect();
      const trackTop = Math.max(0, Math.round(rect.top)) + 4;
      const trackBottom = Math.min(window.innerHeight, Math.round(rect.bottom)) - 4;
      const trackHeight = Math.max(0, trackBottom - trackTop);

      if (trackHeight <= 0) {
        setState((prev) => (prev.canScroll ? initialState : prev));
        return;
      }

      const thumbHeight = Math.min(
        trackHeight,
        Math.max(36, Math.round((scroller.clientHeight / scroller.scrollHeight) * trackHeight)),
      );
      const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
      const thumbTop =
        maxThumbTop > 0 ? (scroller.scrollTop / maxScroll) * maxThumbTop : 0;

      setState((prev) => {
        if (
          prev.canScroll &&
          prev.trackTop === trackTop &&
          prev.trackHeight === trackHeight &&
          prev.thumbHeight === thumbHeight &&
          Math.abs(prev.thumbTop - thumbTop) < 0.5
        ) {
          return prev;
        }
        return {
          canScroll: true,
          trackTop,
          trackHeight,
          thumbHeight,
          thumbTop,
        };
      });
    }

    function scheduleMeasure() {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(measure);
    }

    function handleScroll(event: Event) {
      const target = event.target;
      const active = scrollerRef.current;
      if (
        target !== document &&
        target !== document.body &&
        target !== active
      ) {
        if (
          !(target instanceof HTMLElement) ||
          !target.matches('.astryx-layout-content[role="main"]')
        ) {
          return;
        }
      }

      scheduleMeasure();
      setIsScrolling(true);
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        setIsScrolling(false);
      }, 900);
    }

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const nearEdge = event.clientX >= window.innerWidth - 20;
      setIsEdgeHovered((prev) => (prev === nearEdge ? prev : nearEdge));
    }

    function handlePointerLeave() {
      setIsEdgeHovered(false);
    }

    scheduleMeasure();
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [pathname]);

  function handleThumbPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const scroller = scrollerRef.current ?? findPageScroller();
    if (!scroller) return;

    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    const maxThumbTop = Math.max(0, state.trackHeight - state.thumbHeight);
    if (maxScroll <= 0 || maxThumbTop <= 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startScrollTop: scroller.scrollTop,
      maxScroll,
      maxThumbTop,
    };
    setIsDragging(true);
  }

  function handleThumbPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const scroller = scrollerRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !scroller) return;

    const deltaY = event.clientY - drag.startY;
    const nextScrollTop =
      drag.startScrollTop + (deltaY / drag.maxThumbTop) * drag.maxScroll;
    scroller.scrollTop = Math.max(0, Math.min(drag.maxScroll, nextScrollTop));
  }

  function handleThumbPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  }

  if (!state.canScroll) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="floating-scrollbar"
      data-visible={isScrolling || isEdgeHovered ? "true" : "false"}
      data-dragging={isDragging ? "true" : "false"}
      style={{
        position: "fixed",
        insetInlineEnd: 2,
        top: state.trackTop,
        height: state.trackHeight,
        width: 12,
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      <div
        className="floating-scrollbar-thumb"
        style={{
          position: "absolute",
          top: 0,
          insetInlineEnd: 2,
          height: state.thumbHeight,
          transform: `translate3d(0, ${state.thumbTop}px, 0)`,
        }}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={handleThumbPointerEnd}
        onPointerCancel={handleThumbPointerEnd}
      />
    </div>
  );
}
