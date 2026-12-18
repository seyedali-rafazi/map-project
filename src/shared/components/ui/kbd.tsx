import * as React from 'react'
import { cn } from '@/shared/lib/utils'

function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex h-5.5 min-w-6 items-center justify-center rounded-[5px] border border-border bg-white/12 px-1.5 font-mono text-[0.72rem] font-bold text-foreground shadow-[0_1px_0_rgba(0,0,0,0.25)]',
        className
      )}
      {...props}
    />
  )
}

export { Kbd }
