/* Port of the old src/components/Line.jsx */
export default function Line({ className }: { className?: string }) {
  return <div className={`h-0 border rounded-xl ${className ? className : "border-foreground w-full"} `} />;
}
