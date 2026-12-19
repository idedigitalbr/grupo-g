import * as React from "react"
import { cn } from "cn"
import { Slider as SliderPrimitive } from "radix-ui"

/* Barra deslizante do shadcn/ui (Radix Slider). O visual base fica em `src/shadcn.css` (`.ui-slider`). O rótulo vai no controle, não na barra. */
function Slider({ className, "aria-label": ariaLabel, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root data-slot="slider" className={cn("ui-slider", className)} {...props}>
      <SliderPrimitive.Track data-slot="slider-track" className="ui-slider-track">
        <SliderPrimitive.Range data-slot="slider-range" className="ui-slider-range" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb data-slot="slider-thumb" className="ui-slider-thumb" aria-label={ariaLabel} />
    </SliderPrimitive.Root>
  )
}

export { Slider }
