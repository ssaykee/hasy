/** Whole curved petals morph continuously; no raster fragments or frame swap. */
export function HomepageLily() {
  return <span className="hero-art hero-lily-frame home-interactive-lily" aria-hidden="true">
    <img className="home-lily-mobile" src={`${import.meta.env.BASE_URL}hasy-lily.png`} alt="" width="1536" height="1024"/>
    <svg className="home-lily-drawing" viewBox="0 0 602 697" focusable="false">
      <g fill="none" stroke="#ac8cb5" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
        <path d="M213 692 C256 615 301 547 301 400"/>
        <path fill="#f5ebf6" d="M275 566 C339 477 418 412 576 410 C522 470 501 561 275 566Z"/>
        <path strokeWidth="5" d="M275 566 Q396 508 468 465"/>
      </g>
      <g className="home-lily-petals" fill="#f7eef7" stroke="#ac8cb5" strokeWidth="8" strokeLinejoin="round">
        <path className="lily-shape lily-shape-top"/>
        <path className="lily-shape lily-shape-left"/>
        <path className="lily-shape lily-shape-right"/>
        <path className="lily-shape lily-shape-low-left"/>
        <path className="lily-shape lily-shape-low-right"/>
      </g>
      <g className="home-lily-stamens" fill="#ac8cb5" stroke="#ac8cb5" strokeWidth="6" strokeLinecap="round">
        <path fill="none" d="M301 332 Q265 275 226 260 M301 332 Q264 250 227 216 M301 332 Q280 248 280 200 M301 332 Q299 266 320 228"/>
        <ellipse cx="226" cy="260" rx="11" ry="8"/><ellipse cx="227" cy="216" rx="9" ry="12"/>
        <ellipse cx="280" cy="200" rx="9" ry="12"/><ellipse cx="320" cy="228" rx="9" ry="11"/>
      </g>
    </svg>
  </span>;
}
