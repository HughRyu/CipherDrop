import type { PolymorphicProps } from '@kobalte/core/polymorphic';
import type { TextFieldTextAreaProps } from '@kobalte/core/text-field';
import type { ValidComponent, VoidProps } from 'solid-js';
import { cn } from '@/modules/shared/style/cn';
import { TextArea as TextFieldPrimitive } from '@kobalte/core/text-field';
import { splitProps } from 'solid-js';

type textAreaProps<T extends ValidComponent = 'textarea'> = VoidProps<
  TextFieldTextAreaProps<T> & {
    class?: string;
  }
>;

export function TextArea<T extends ValidComponent = 'textarea'>(props: PolymorphicProps<T, textAreaProps<T>>) {
  const [local, rest] = splitProps(props as textAreaProps, ['class']);

  return (
    <TextFieldPrimitive
      class={cn(
        'flex min-h-[60px] w-full rounded-2xl border border-input bg-[var(--field-bg)] px-4 py-3 text-[15px] leading-relaxed text-foreground transition-all duration-200 placeholder:text-muted-foreground/60 focus-visible:(border-brand/45 outline-none ring-4 ring-brand/10) disabled:(cursor-not-allowed opacity-50)',
        local.class,
      )}
      {...rest}
    />
  );
}
