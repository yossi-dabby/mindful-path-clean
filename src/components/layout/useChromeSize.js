import { useLayoutEffect, useRef } from 'react';

// Text resizing can grow the fixed mobile bars. Keep content and support-link
// offsets synchronized with their rendered size, including safe-area padding.
// When a header slot changes, reserve the new height before the next paint.
// A ResizeObserver callback can arrive after the page has aligned its first control.
export function useChromeSize(property, layoutKey = null) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const height = element.getBoundingClientRect().height;
      if (height > 0) {
        document.documentElement.style.setProperty(property, `${height}px`);
        if (property === '--mobile-header-height') document.documentElement.toggleAttribute('data-expanded-mobile-chrome', height > 100);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    // Native insets change padding while the content box can stay the same.
    // Observe the same outer box that we measure so content clearance follows it.
    observer.observe(element, { box: 'border-box' });
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty(property);
      if (property === '--mobile-header-height') document.documentElement.removeAttribute('data-expanded-mobile-chrome');
    };
  }, [property, layoutKey]);
  return ref;
}
