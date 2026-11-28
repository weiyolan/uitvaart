import Link from "next/link";

/* Shared by all three parts of the site, so it carries its own styling. */
export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        background: "#f6f3ec",
        color: "#1f1d18",
        fontFamily: "Georgia, serif",
        margin: 0,
      }}
    >
      <div>
        <p style={{ fontSize: "clamp(40px,8vw,96px)", margin: 0 }}>404</p>
        <p style={{ margin: "12px 0 24px" }}>Deze pagina bestaat niet (meer).</p>
        <Link href="/nl" style={{ color: "inherit" }}>
          Naar de startpagina
        </Link>
      </div>
    </main>
  );
}
