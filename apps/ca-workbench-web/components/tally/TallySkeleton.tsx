export function TallySkeleton({ label }: { label: string }) {
  return <p className="tally-skeleton muted" role="status">{label}</p>;
}
