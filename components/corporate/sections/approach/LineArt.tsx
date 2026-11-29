/* svg#zart: the structure of the approach line art (see fx/line-art.ts, which
   sets the geometry and draws it on scroll). Per step: a link stroke from the
   previous scene, then the scene with its fx decorations and pen strokes. */
import { Fragment, type CSSProperties, type ReactNode, type Ref } from "react";
import { ART_SCENES } from "../../fx/line-art";

const v = (o: Record<string, string>) => o as CSSProperties;

/** Decorations (animated by CSS once a scene is .live), per scene. */
const FX: ReactNode[] = [
  <>
    <path className="a wave" d="M300 232C314 250 314 278 300 296" />
    <path className="a wave w2" d="M314 218C336 246 336 282 314 310" />
    <path className="glow" fill="var(--ac)" d="M173 395L166 215L247 199L252 381Z" />
    <circle className="af dot" cx="402" cy="96" r="7" />
    <circle className="af dot d2" cx="438" cy="95" r="7" />
    <circle className="af dot d3" cx="474" cy="94" r="7" />
  </>,
  <>
    <g className="plane" style={v({ "--px": "240px", "--py": "-150px" })}>
      <path className="s" d="M330 110L392 86L356 120L350 104Z" />
      <path className="s" d="M350 104L392 86" />
    </g>
    <path className="s" d="M302 150H338M302 172H332M302 194H340M302 226H322" style={{ opacity: 0.6 }} />
    <circle className="af sun" cx="410" cy="318" r="4" />
  </>,
  <>
    <path className="a chart" pathLength={1} d="M270 124L320 96L360 108L404 72L440 50" />
    <path className="beam" fill="var(--ac)" opacity=".12" d="M232 -60L262 -60L300 208L226 208Z" />
    <g className="flash">
      <path className="a" d="M230 300l0-12M230 316l0 12M222 308l-12 0M238 308l12 0" />
    </g>
    <g className="flash f2">
      <path className="a" d="M470 330l0-12M470 346l0 12M462 338l-12 0M478 338l12 0" />
    </g>
    <g className="flash f3">
      <path className="a" d="M360 250l0-10M360 264l0 10M353 257l-10 0M367 257l10 0" />
    </g>
  </>,
  <>
    <circle className="af sun" cx="300" cy="150" r="10" />
    <circle className="af knob" style={v({ "--kx": "120px" })} cx="300" cy="214" r="6" />
    <circle className="af knob k2" style={v({ "--kx": "-110px" })} cx="440" cy="236" r="6" />
    <circle className="af knob k3" style={v({ "--kx": "100px" })} cx="300" cy="258" r="6" />
    <g className="sd" style={v({ "--sx": "-60px", "--sy": "-50px" })}>
      <path className="a" d="M450 372L486 366L492 370L501 392L458 398Z" />
    </g>
  </>,
  <>
    <path className="dev" fill="var(--ac)" opacity=".14" d="M222 326L214 112L410 96L418 312Z" />
    <circle className="af sun" cx="364" cy="150" r="14" />
    <path className="a spark" d="M480 70l0-14M480 70l0 14M480 70l-14 0M480 70l14 0" />
    <path className="a spark p2" d="M160 180l0-9M160 180l0 9M160 180l-9 0M160 180l9 0" />
    <path className="a spark p3" d="M500 230l0-11M500 230l0 11M500 230l-11 0M500 230l11 0" />
  </>,
];

export function LineArt({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg id="zart" aria-hidden="true" ref={ref}>
      <g>
        {ART_SCENES.map((parts, k) => (
          <Fragment key={k}>
            <g className="sc link">
              <path className="ln" />
            </g>
            <g className="sc">
              <g>
                <g className="fx">{FX[k]}</g>
                {parts.map((p, j) => {
                  const ln = <path key={j} className={p.far ? "ln far" : "ln"} />;
                  return p.g ? (
                    <g key={j} className={"g " + p.g} style={{ transformOrigin: p.o }}>
                      {ln}
                    </g>
                  ) : (
                    ln
                  );
                })}
              </g>
            </g>
          </Fragment>
        ))}
        <rect id="ztip" width="4" height="4" x="-2" y="-2" />
      </g>
    </svg>
  );
}
