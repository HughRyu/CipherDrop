import { useI18n } from '@/modules/i18n/i18n.provider';
import { Button } from '@/modules/ui/components/button';
import { TextField } from '@/modules/ui/components/textfield';
import { type Component, createSignal } from 'solid-js';
import { createRandomPassword } from '../notes.models';

export const NotePasswordField: Component<{ getPassword: () => string; setPassword: (value: string) => void; dataTestId?: string } > = (props) => {
  const [getShowPassword, setShowPassword] = createSignal(false);
  const { t } = useI18n();

  const generateRandomPassword = () => {
    const password = createRandomPassword({ length: 16 });

    setShowPassword(true);
    props.setPassword(password);
  };

  return (
    <div class="field-surface flex items-center gap-0.5 rounded-2xl border border-input pr-1 transition-all duration-200 focus-within:(border-brand/50 ring-4 ring-brand/10)">
      <TextField placeholder={t('create.settings.password.placeholder')} value={props.getPassword()} onInput={e => props.setPassword(e.currentTarget.value)} class="h-11 min-w-0 flex-1 border-0 bg-transparent px-3.5 shadow-none focus-visible:(border-0 ring-0)" type={getShowPassword() ? 'text' : 'password'} autocomplete="new-password" data-test-id={props.dataTestId} />

      <Button variant="ghost" onClick={() => setShowPassword(!getShowPassword())} class="size-8 shrink-0 rounded-full p-0 text-base text-muted-foreground" aria-label={getShowPassword() ? t('create.settings.password.hide-password') : t('create.settings.password.show-password')}>
        <div classList={{ 'i-tabler-eye': !getShowPassword(), 'i-tabler-eye-off': getShowPassword() }}></div>
      </Button>

      <Button variant="ghost" onClick={generateRandomPassword} class="size-8 shrink-0 rounded-full p-0 text-base text-muted-foreground" aria-label={t('create.settings.password.generate-random-password')}>
        <div class="i-tabler-refresh"></div>
      </Button>
    </div>
  );
};
