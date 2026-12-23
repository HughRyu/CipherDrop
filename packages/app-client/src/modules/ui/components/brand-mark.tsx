import type { Component } from 'solid-js';
import { cn } from '@/modules/shared/style/cn';

export const BrandMark: Component<{ class?: string }> = (props) => {
  return (
    <span class={cn('brand-mark', props.class)} aria-hidden="true">
      <span class="i-tabler-mail text-[19px]" />
      <span class="brand-mark__lock">
        <span class="i-tabler-lock text-[10px]" />
      </span>
    </span>
  );
};
