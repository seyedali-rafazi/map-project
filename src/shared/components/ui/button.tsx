import * as React from 'react'
import { Slot as SlotPrimitive } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] text-[0.8rem] font-semibold transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
        destructive:
          'bg-destructive/15 text-red-400 border border-destructive/30 hover:bg-destructive/25 hover:text-red-300',
        'destructive-ghost':
          'bg-transparent text-red-400 hover:bg-red-500/15 hover:text-red-300',
        outline:
          'border border-white/15 bg-transparent text-foreground hover:bg-white/10 hover:border-white/25',
        secondary:
          'border border-white/10 bg-secondary text-secondary-foreground hover:bg-white/15 hover:text-white',
        ghost:
          'bg-transparent text-muted-foreground hover:bg-white/10 hover:text-foreground',
        link: 'text-sky-400 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-8.5 px-3.5 py-1.5',
        sm: 'h-7 px-2.5 text-xs rounded-md',
        xs: 'h-6 px-2 text-[0.7rem] rounded-md',
        icon: 'size-9 rounded-lg',
        'icon-sm': 'size-8 rounded-lg',
        'icon-xs': 'size-6.5 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? SlotPrimitive.Root : 'button'
    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
