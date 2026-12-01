import type { ComponentProps } from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function NavigationButton({
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button
      variant="outline"
      className={cn(
        "mb-8 min-h-[44px] max-w-full gap-2 rounded-[12px] border-border bg-card px-4 py-3 text-foreground hover:border-input hover:bg-secondary-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
        className
      )}
      {...props}
    >
      <ArrowLeft aria-hidden="true" className="text-foreground" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </Button>
  )
}

export { NavigationButton }
