import { Skeleton } from "@/ui/base/skeleton";

export default function PrivateLoading() {
  return (
    <div role="status" aria-label="Loading" className="max-w-3xl mx-auto">
      <Skeleton className="h-9 w-48 mb-7" />
      <Skeleton className="h-40 rounded-2xl mb-6" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}
