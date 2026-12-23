import type { PolymorphicProps } from '@kobalte/core/polymorphic';
import type {
  SwitchControlProps,
  SwitchThumbProps,
} from '@kobalte/core/switch';
import type { ParentProps, ValidComponent, VoidProps } from 'solid-js';
import { cn } from '@/modules/shared/style/cn';
import { Switch as SwitchPrimitive } from '@kobalte/core/switch';
import { splitProps } from 'solid-js';

export const SwitchLabel = SwitchPrimitive.Label;
export const Switch = SwitchPrimitive;
export const SwitchErrorMessage = SwitchPrimitive.ErrorMessage;
export const SwitchDescription = SwitchPrimitive.Description;

type switchControlProps<T extends ValidComponent = 'input'> = ParentProps<SwitchControlProps<T> & { class?: string }>;

export function SwitchControl<T extends ValidComponent = 'input'>(props: PolymorphicProps<T, switchControlProps<T>>) {
  const [local, rest] = splitProps(props as switchControlProps, [
    'class',
    'children',
  ]);

  return (
    <>
      <SwitchPrimitive.Input class="[&:focus-visible+div]:(outline-none ring-1.5 ring-ring ring-offset-2 ring-offset-background)" />
      <SwitchPrimitive.Control
        class={cn(
          'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-foreground/12 shadow-inner transition-all duration-200 data-[disabled]:(cursor-not-allowed opacity-50) data-[checked]:bg-brand',
          local.class,
        )}
        {...rest}
      >
        {local.children}
      </SwitchPrimitive.Control>
    </>
  );
}

type switchThumbProps<T extends ValidComponent = 'div'> = VoidProps<SwitchThumbProps<T> & { class?: string }>;

export function SwitchThumb<T extends ValidComponent = 'div'>(props: PolymorphicProps<T, switchThumbProps<T>>) {
  const [local, rest] = splitProps(props as switchThumbProps, ['class']);

  return (
    <SwitchPrimitive.Thumb
      class={cn(
        'pointer-events-none block size-5 translate-x-0 rounded-full bg-white shadow-[0_4px_12px_rgba(9,50,32,0.22)] transition-transform duration-200 data-[checked]:translate-x-5',
        local.class,
      )}
      {...rest}
    />
  );
}
