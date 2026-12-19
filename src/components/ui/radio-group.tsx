import * as React from "react"
import { cn } from "cn"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

/* Opção redonda do shadcn/ui no Premium Gold (visual base em `src/shadcn.css`, `.ui-radio`). Substitui o <input type="radio"> nativo. */
function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={className} {...props} />
}

/* Sem `children`, mostra a bolinha dourada; com `children` (ex.: escala de 0 a 10), o conteúdo é o próprio botão. */
function RadioGroupItem({ className, children, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item data-slot="radio-group-item" className={cn("ui-radio", className)} {...props}>
      {children ?? <RadioGroupPrimitive.Indicator data-slot="radio-group-indicator" className="ui-radio-mark" />}
    </RadioGroupPrimitive.Item>
  )
}

export { RadioGroup, RadioGroupItem }
