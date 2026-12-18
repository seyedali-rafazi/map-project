import * as React from 'react'
import { cn } from '@/shared/lib/utils'

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          'flex h-8.5 w-full rounded-[7px] border border-input bg-surface px-2.5 py-1.5 text-[0.8rem] text-foreground placeholder:text-muted-foreground/80 transition-colors outline-none',
          'hover:border-white/20 focus-visible:border-ring focus-visible:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-ring/20',
          'file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
