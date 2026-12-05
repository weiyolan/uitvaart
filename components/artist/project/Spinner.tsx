/* Port of the old Spinner, cube variant only (the one the thumbnails use). */
const FACE = {
  backgroundColor: "color-mix(in srgb, var(--aw-foreground) 20%, transparent)",
  borderColor: "var(--aw-foreground)",
  borderWidth: 1.5,
  borderStyle: "solid",
} as const;

export default function Spinner({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="cubeSpinner w-4 h-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={FACE} />
        ))}
      </div>
    </div>
  );
}
