import * as React from "react"
import { cn } from "cn"
import { Dialog as DialogPrimitive } from "radix-ui"

/* Dialog do shadcn/ui com o fundo e o cartão dos modais do G+. */
const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogClose = DialogPrimitive.Close
const DialogTitle = DialogPrimitive.Title
const DialogDescription = DialogPrimitive.Description

/** Os menus do GSelect abrem fora da janela; clicar neles não pode fechá-la. */
const insideFloatingMenu = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest(".gs-panel, .gs-modal-layer"))

function DialogContent({ className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="modal-backdrop" onClick={(event) => event.stopPropagation()}>
        <DialogPrimitive.Content
          data-slot="dialog-content"
          className={cn("modal-card", className)}
          onClick={(event) => event.stopPropagation()}
          onInteractOutside={(event) => { if (insideFloatingMenu(event.target)) event.preventDefault() }}
          {...props}
        >
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  )
}

export { Dialog, DialogTrigger, DialogClose, DialogTitle, DialogDescription, DialogContent }
