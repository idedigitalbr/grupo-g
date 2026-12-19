import * as React from "react"
import { cn } from "cn"
import { Select as SelectPrimitive } from "radix-ui"

/* Lista suspensa do shadcn/ui (Radix Select) no Premium Gold. O visual vem das classes `gs-*` de `src/components/gselect.css`. */
const Select = SelectPrimitive.Root

function SelectTrigger({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger data-slot="select-trigger" className={className} {...props}>
      {children}
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content data-slot="select-content" position="popper" sideOffset={6} collisionPadding={8} className={cn("gs-select-content", className)} {...props}>
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item data-slot="select-item" className={className} {...props}>
      {children}
    </SelectPrimitive.Item>
  )
}

const SelectItemText = SelectPrimitive.ItemText

export { Select, SelectTrigger, SelectContent, SelectItem, SelectItemText }
