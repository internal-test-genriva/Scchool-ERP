import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-xl border border-[#e6dfd3] bg-white px-3 py-1.5 text-sm text-[#0a0a0a] transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#0a0a0a] placeholder:text-[#9c948a] hover:border-[#d9d2c4] focus-visible:border-brand-500 focus-visible:ring-3 focus-visible:ring-brand-500/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[#f4f0ea] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
