import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva("chip", {
  variants: {
    variant: {
      neutral: "chip-neutral",
      info: "chip-info",
      success: "chip-success",
      warning: "chip-warning",
      danger: "chip-danger",
      blue: "chip-blue",
      category: "chip-category",
    },
  },
  defaultVariants: { variant: "neutral" },
})

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
