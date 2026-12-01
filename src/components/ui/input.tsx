import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "min-h-12 h-auto w-full min-w-0 rounded-lg border border-input bg-card p-3 text-[16px] leading-[1.6] [&[lang=ar]]:leading-[1.8] text-foreground transition-colors duration-150 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:bg-disabled aria-invalid:border-danger",
        className
      )}
      {...props}
    />
  )
}

export { Input }
