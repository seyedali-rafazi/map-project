import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold whitespace-nowrap shrink-0 gap-1 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-white/10 bg-white/10 text-foreground/90',
        destructive:
          'border-destructive/40 bg-destructive/15 text-red-300',
        outline: 'border-border text-foreground',
        info: 'border-sky-400/35 bg-sky-400/15 text-sky-300',
        success: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-300',
        amber: 'border-amber-400/35 bg-amber-400/15 text-amber-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
