import { Toaster as Sonner } from 'solid-sonner';

export { toast } from 'solid-sonner';

export function Toaster(props: Parameters<typeof Sonner>[0]) {
  return (
    <Sonner
      class="toaster group"
      toastOptions={{
        classes: {
          toast: 'group toast group-[.toaster]:(rounded-2xl bg-card text-foreground border border-[var(--line-soft)] shadow-[var(--shadow-card)])',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:(bg-primary text-primary-foreground)',
          cancelButton: 'group-[.toast]:(bg-muted text-muted-foreground)',
        },
      }}
      {...props}
    />
  );
}
