import * as React from "react"
import { cn } from "cn"

/* Campo do shadcn/ui no Premium Gold. `bare` tira o visual padrão (`input-control`) quando a tela dá o estilo pela classe (buscas dentro de barras). */
function Input({ className, type, bare = false, ...props }: React.ComponentProps<"input"> & { bare?: boolean }) {
  return <input type={type} data-slot="input" className={cn(!bare && "input-control", className)} {...props} />
}

export { Input }
