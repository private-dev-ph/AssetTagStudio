import { useLayoutEffect, useRef } from 'react';

export function SiteFooter() {
  const privacyRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const paragraph = privacyRef.current;
    const footer = paragraph?.parentElement;
    if (!paragraph || !footer) return;
    const sentences = Array.from(paragraph.children);

    const fitSentences = () => {
      const available = paragraph.getBoundingClientRect().width;
      if (!available) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      let low = rem * 0.625;
      let high = rem * 0.75;
      const setSize = (size: number) => footer.style.setProperty('--footer-privacy-size', size + 'px');
      const fits = () => sentences.every(span => span.getBoundingClientRect().width <= available);

      // Measure both sentences on single lines, then restore wrapping before the next paint.
      paragraph.setAttribute('data-measuring', '');
      setSize(high);
      if (!fits()) {
        while (high - low > 0.05) {
          const size = (low + high) / 2;
          setSize(size);
          if (fits()) low = size;
          else high = size;
        }
        setSize(low);
      }
      paragraph.removeAttribute('data-measuring');
    };

    const resize = new ResizeObserver(fitSentences);
    resize.observe(paragraph);
    const typography = new MutationObserver(fitSentences);
    const changes = { attributes: true, attributeFilter: ['style', 'class'] };
    typography.observe(document.documentElement, changes);
    typography.observe(paragraph, changes);
    document.fonts.addEventListener('loadingdone', fitSentences);
    fitSentences();

    return () => {
      resize.disconnect();
      typography.disconnect();
      document.fonts.removeEventListener('loadingdone', fitSentences);
    };
  }, []);

  return <footer className="site-footer">
    <p ref={privacyRef} className="footer-privacy"><span>Your data stays on your device.</span>{' '}<span>We do not store or collect any data :)</span></p>
    <p className="footer-brand">AssetTag Studio</p>
    <nav aria-label="Project links">
      <a href="https://github.com/private-dev-ph/AssetTagStudio" target="_blank" rel="noopener noreferrer">GitHub Repo</a>
      <a href="https://zachcodes.dev" target="_blank" rel="noopener noreferrer">zachcodes.dev</a>
      <a href="/LICENSE.txt" target="_blank" rel="noopener noreferrer">Apache License 2.0</a>
    </nav>
  </footer>;
}
