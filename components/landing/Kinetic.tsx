/* Kinetic per-letter title (SWISSBRUT). Letters blur-in via CSS once an
   ancestor gains `.is-ready` (see .lp-kin in globals.css). Letters are grouped
   per word (.w, no wrap inside) so a long title only breaks between words. */
export function Kinetic({
  text,
  start = 0,
  step = 34,
  className = "",
}: {
  text: string;
  start?: number;
  step?: number;
  className?: string;
}) {
  let i = 0;
  const words = String(text).split(/\s+/).filter(Boolean);
  return (
    <span className={`lp-kin ${className}`}>
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          <span className="w">
            {[...word].map((ch, k) => {
              const d = start + i * step;
              i += 1;
              return (
                <span className="ch" key={k} style={{ transitionDelay: `${d}ms` }}>
                  {ch}
                </span>
              );
            })}
          </span>
        </span>
      ))}
    </span>
  );
}
