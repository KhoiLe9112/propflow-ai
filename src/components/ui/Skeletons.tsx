export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line-subtle bg-card shadow-card">
      <div className="pf-skeleton aspect-[16/10] w-full" />
      <div className="space-y-2.5 p-4">
        <div className="pf-skeleton h-5 w-2/5 rounded-md" />
        <div className="pf-skeleton h-3.5 w-3/5 rounded-md" />
        <div className="pf-skeleton h-3.5 w-4/5 rounded-md" />
        <div className="pf-skeleton h-3 w-1/2 rounded-md" />
      </div>
    </div>
  );
}

export function CrmSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line-subtle bg-card p-5">
            <div className="pf-skeleton h-3.5 w-24 rounded-md" />
            <div className="pf-skeleton mt-3 h-8 w-16 rounded-md" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-line-subtle bg-card p-5">
        <div className="pf-skeleton h-4 w-40 rounded-md" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="pf-skeleton h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
