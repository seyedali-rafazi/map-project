import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    data-slot="switch"
    className={cn(
      'peer inline-flex h-[18px] w-[34px] shrink-0 cursor-pointer items-center rounded-full border-0 p-[2px] transition-colors outline-none',
      'bg-slate-600/80 data-[state=checked]:bg-[#1d75d8]',
      'focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      data-slot="switch-thumb"
      className={cn(
        'pointer-events-none block size-[14px] rounded-full bg-white shadow-sm ring-0 transition-transform duration-200',
        'translate-x-0 data-[state=checked]:translate-x-4 rtl:data-[state=checked]:-translate-x-4'
      )}
    />
  </SwitchPrimitive.Root>
))
Switch.displayName = 'Switch'

export { Switch }
