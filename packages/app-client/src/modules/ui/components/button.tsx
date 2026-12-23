import type { ButtonRootProps } from '@kobalte/core/button';
import type { PolymorphicProps } from '@kobalte/core/polymorphic';
import type { VariantProps } from 'class-variance-authority';
import type { ValidComponent } from 'solid-js';
import { cn } from '@/modules/shared/style/cn';
import { Button as ButtonPrimitive } from '@kobalte/core/button';
import { cva } from 'class-variance-authority';
import { splitProps } from 'solid-js';

export const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center rounded-full text-sm font-semibold tracking-[-0.01em] transition-all duration-200 focus-visible:(outline-none ring-2 ring-brand/60 ring-offset-2 ring-offset-background) disabled:(pointer-events-none opacity-50) active:scale-[0.98]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-[0_16px_32px_-16px_rgba(12,36,25,0.65)] hover:(bg-primary/90 -translate-y-0.5) active:translate-y-0',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        outline: 'border border-input bg-[var(--field-bg)] text-foreground hover:(border-brand/35 bg-brand-soft text-brand-strong)',
        secondary: 'bg-secondary text-secondary-foreground hover:(bg-brand-soft text-brand-strong)',
        ghost: 'text-muted-foreground hover:(bg-brand-soft text-brand-strong)',
        link: 'h-auto rounded-lg px-1 py-0 text-brand-strong underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-8 px-3.5 text-xs',
        lg: 'h-12 px-7 text-sm',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

type buttonProps<T extends ValidComponent = 'button'> = ButtonRootProps<T> &
  VariantProps<typeof buttonVariants> & {
    class?: string;
  };

export function Button<T extends ValidComponent = 'button'>(props: PolymorphicProps<T, buttonProps<T>>) {
  const [local, rest] = splitProps(props as buttonProps, [
    'class',
    'variant',
    'size',
  ]);

  return (
    <ButtonPrimitive
      class={cn(
        buttonVariants({
          size: local.size,
          variant: local.variant,
        }),
        local.class,
      )}
      {...rest}
    />
  );
}
