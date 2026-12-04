export const PORTFOLIO_URL = "https://ajaychoudhary.netlify.app/";

/** "Crafted with ♥ by Ajay Choudhary", as in the other apps. */
export function Credit({ className = "" }: { className?: string }) {
  return (
    <p className={`credit ${className}`}>
      Crafted with{" "}
      <span className="credit-heart" aria-label="love">
        ♥
      </span>{" "}
      by{" "}
      <a href={PORTFOLIO_URL} target="_blank" rel="noopener">
        Ajay Choudhary
      </a>
    </p>
  );
}

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-main">
        <div className="site-footer-brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <strong>Live Radio</strong>
            <span>Thousands of live stations from around the world, free.</span>
          </div>
        </div>
        <Credit />
      </div>
      <p className="site-footer-legal">
        Station directory by{" "}
        <a href="https://www.radio-browser.info" target="_blank" rel="noreferrer">
          radio-browser.info
        </a>
        <span aria-hidden="true"> · </span>
        Streams belong to their broadcasters.
      </p>
    </footer>
  );
}
