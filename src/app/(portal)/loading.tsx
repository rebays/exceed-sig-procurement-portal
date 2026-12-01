export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-4">
      <div className="h-8 w-64 rounded bg-border/70" />
      <div className="h-4 w-96 max-w-full rounded bg-border/50" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-border/40" />
        ))}
      </div>
      <div className="h-64 rounded-lg bg-border/40" />
    </div>
  );
}
