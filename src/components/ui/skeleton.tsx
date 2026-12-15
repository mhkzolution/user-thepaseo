import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("paseo-shimmer rounded-md bg-gray-200", className)}
      {...props}
    />
  )
}

function TicketCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-square w-full rounded-b-none rounded-t-xl" />
      <div className="paseo-card-body flex flex-col gap-2 bg-gray-100 p-2">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-7 w-full rounded-full" />
      </div>
    </div>
  )
}

export { Skeleton, TicketCardSkeleton }
