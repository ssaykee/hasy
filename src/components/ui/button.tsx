import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex min-h-11 h-auto shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm leading-[1.6] font-semibold whitespace-normal transition-colors duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground aria-invalid:border-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border-border bg-card text-foreground hover:bg-secondary-hover hover:border-input",
        secondary: "border-border bg-secondary text-secondary-foreground hover:bg-secondary-hover hover:border-input",
        ghost: "bg-transparent text-foreground hover:bg-secondary-hover",
        destructive: "bg-transparent text-danger hover:bg-danger-hover",
        success: "bg-success text-success-foreground hover:bg-success-hover",
        text: "bg-transparent text-muted-foreground hover:bg-secondary-hover hover:text-foreground",
        link: "bg-transparent text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "gap-1.5 px-[17px] py-[11px]",
        xs: "gap-1 px-2 py-1 text-xs",
        sm: "gap-1 px-3 py-2",
        lg: "gap-2 px-5 py-3",
        icon: "w-11 p-2",
        "icon-xs": "w-11 p-2",
        "icon-sm": "w-11 p-2",
        "icon-lg": "min-h-12 w-12 p-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
