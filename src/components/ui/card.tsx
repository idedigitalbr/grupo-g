import * as React from "react"
import { cn } from "cn"

/* Card do shadcn/ui com o acabamento `panel` do Premium Gold. */
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return <section data-slot="card" className={cn("panel", className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("panel-head", className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="card-title" className={cn("panel-title", className)} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("panel-subtitle", className)} {...props} />
}

export { Card, CardHeader, CardTitle, CardDescription }
