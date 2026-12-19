import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/* Botão do shadcn/ui vestido com o Premium Gold (classes `pill-*` de assets/css). */
const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "pill-btn pill-primary",
      outline: "pill-btn pill-outline",
      secondary: "pill-btn pill-dark",
      soft: "pill-btn pill-soft",
      destructive: "pill-btn pill-danger",
      link: "text-link",
      /* Sem visual próprio: a tela dá o estilo pela classe (botões de cards, abas, ícones). */
      bare: "",
    },
  },
  defaultVariants: { variant: "default" },
})

function Button({ className, variant = "default", asChild = false, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return <Comp data-slot="button" data-variant={variant} className={cn(buttonVariants({ variant }), className)} {...props} />
}

export { Button, buttonVariants }
