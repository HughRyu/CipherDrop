import { getConfig } from '@/modules/config/config.provider';
import { useI18n } from '@/modules/i18n/i18n.provider';
import { isHttpErrorWithStatusCode } from '@/modules/shared/http/http-errors';
import { Alert, AlertDescription } from '@/modules/ui/components/alert';
import { BrandMark } from '@/modules/ui/components/brand-mark';
import { Button } from '@/modules/ui/components/button';
import { TextField, TextFieldLabel, TextFieldRoot } from '@/modules/ui/components/textfield';
import { safely } from '@corentinth/chisels';
import { useNavigate } from '@solidjs/router';
import { castArray, sample } from 'lodash-es';
import { type Component, createSignal, onMount, Show } from 'solid-js';
import { login } from '../auth.services';
import { authStore } from '../auth.store';

const quotations = [
  {
    text: 'It\'s so secret, even I forgot what I wrote.',
    author: 'Anonymous',
  },
  {
    text: 'If this note self-destructs, you probably typed something important.',
    author: 'The Server, probably',
  },
  {
    text: 'Why write a love letter when you can send an encrypted one?',
    author: 'Cupid',
  },
  {
    text: 'Your secrets are safe. Seriously, I’m not even able to peek.',
    author: 'The Database',
  },
  {
    text: 'Even Sherlock can’t crack this code.',
    author: 'Dr. Watson, probably',
  },
  {
    text: 'Writing something you’ll regret? At least it’ll disappear.',
    author: 'The Note Timer',
  },
];

export const LoginPage: Component = () => {
  const randomQuotation = sample(quotations)!;
  const [getError, setError] = createSignal<{ message: string; details?: string } | null>(null);
  const [getEmail, setEmail] = createSignal('');
  const [getPassword, setPassword] = createSignal('');
  const [getIsSubmitting, setIsSubmitting] = createSignal(false);
  const { t } = useI18n();

  const config = getConfig();
  const navigate = useNavigate();

  onMount(() => {
    if (!config.isAuthenticationRequired || authStore.getIsAuthenticated()) {
      navigate('/');
    }
  });

  const onSubmit = async () => {
    if (getIsSubmitting()) {
      return;
    }

    setIsSubmitting(true);
    const [loginResponse, error] = await safely(login({
      email: getEmail(),
      password: getPassword(),
    }));
    setIsSubmitting(false);

    if (isHttpErrorWithStatusCode({ error, statusCode: 401 })) {
      setError({ message: t('login.errors.invalid-credentials') });
      return;
    }

    if (error) {
      setError({ message: t('login.errors.unknown') });
      return;
    }

    const { accessToken } = loginResponse;

    authStore.setAccessToken({ accessToken });
    window.location.href = authStore.getRedirectUrl() ?? '/';
  };

  return (
    <div class="relative mx-auto flex min-h-screen w-full max-w-[1320px] items-center px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
      <div class="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(390px,0.78fr)] xl:gap-20">
        <section class="page-reveal hidden min-h-[680px] flex-col justify-between px-2 py-3 lg:flex xl:px-4">
          <div class="flex items-center gap-3">
            <BrandMark />
            <div>
              <div class="text-[18px] font-extrabold leading-tight tracking-[-0.04em]">{t('app.title')}</div>
              <div class="text-[11px] font-medium text-muted-foreground">{t('app.description')}</div>
            </div>
          </div>

          <div class="aura-stage relative py-10">
            <h1 class="max-w-[680px] text-balance text-[56px] font-extrabold leading-[0.98] tracking-[-0.058em] text-foreground xl:text-[68px]">
              {t('login.hero.title')}
            </h1>
            <p class="mt-7 max-w-[560px] text-pretty text-[16px] leading-7 text-muted-foreground">
              {t('login.hero.description')}
            </p>

            <div class="mt-8 flex flex-wrap gap-2.5">
              <span class="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft/75 px-3.5 py-2 text-[12px] font-semibold text-brand-strong">
                <span class="i-tabler-shield-check text-[15px]"></span>
                {t('login.hero.points.encrypted')}
              </span>
              <span class="inline-flex items-center gap-2 rounded-full border border-[var(--line-soft)] bg-white/55 px-3.5 py-2 text-[12px] font-semibold text-foreground/75 dark:bg-white/5">
                <span class="i-tabler-hourglass-high text-[15px] text-brand"></span>
                {t('login.hero.points.ephemeral')}
              </span>
              <span class="inline-flex items-center gap-2 rounded-full border border-[var(--line-soft)] bg-white/55 px-3.5 py-2 text-[12px] font-semibold text-foreground/75 dark:bg-white/5">
                <span class="i-tabler-link text-[15px] text-brand"></span>
                {t('login.hero.points.shortLink')}
              </span>
            </div>
          </div>

          <blockquote class="max-w-[560px] border-l-2 border-brand/35 pl-5">
            <p class="font-serif text-[22px] italic leading-snug text-foreground/80">
              “
              {randomQuotation.text}
              ”
            </p>
            <footer class="mt-2 text-[12px] font-semibold text-muted-foreground">
              —
              {' '}
              {randomQuotation.author}
            </footer>
          </blockquote>
        </section>

        <section class="page-reveal mx-auto w-full max-w-[470px]">
          <div class="mb-7 flex items-center justify-center gap-3 lg:hidden">
            <BrandMark />
            <div>
              <div class="text-[18px] font-extrabold leading-tight tracking-[-0.04em]">{t('app.title')}</div>
              <div class="text-[11px] font-medium text-muted-foreground">{t('app.description')}</div>
            </div>
          </div>

          <div class="panel rounded-[36px] p-7 sm:p-10">
            <div class="mb-8">
              <h2 class="text-[26px] font-extrabold leading-tight tracking-[-0.045em] text-foreground">
                {t('login.title')}
              </h2>
              <p class="mt-2.5 text-pretty text-[14px] leading-6 text-muted-foreground">
                {t('login.description')}
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
            >
              <TextFieldRoot class="space-y-2">
                <TextFieldLabel>
                  {t('login.email')}
                </TextFieldLabel>
                <TextField
                  type="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  onInput={(e) => {
                    setEmail(e.currentTarget.value);
                    setError(null);
                  }}
                  value={getEmail()}
                />
              </TextFieldRoot>

              <TextFieldRoot class="mt-5 space-y-2">
                <TextFieldLabel>
                  {t('login.password')}
                </TextFieldLabel>
                <TextField
                  type="password"
                  autocomplete="current-password"
                  placeholder="••••••••••••"
                  onInput={(e) => {
                    setPassword(e.currentTarget.value);
                    setError(null);
                  }}
                  value={getPassword()}
                />
              </TextFieldRoot>

              <Show when={getError()}>
                {error => (
                  <Alert variant="destructive" class="mt-5">
                    <AlertDescription>
                      {error().message}
                    </AlertDescription>
                  </Alert>
                )}
              </Show>

              <Button class="mt-6 h-12 w-full text-sm" variant="default" type="submit" disabled={getIsSubmitting()}>
                <Show when={getIsSubmitting()}>
                  <div class="i-tabler-loader-2 mr-2 animate-spin text-lg"></div>
                </Show>
                {t('login.submit')}
              </Button>
            </form>

            <div class="mt-7 border-t border-[var(--line-soft)] pt-5 text-center text-[12px] leading-5 text-muted-foreground">
              {castArray(t('login.footer')).map(text => (<div>{text}</div>))}
            </div>
          </div>

          <p class="mt-5 text-center font-serif text-[15px] italic leading-relaxed text-muted-foreground/80 lg:hidden">
            “
            {randomQuotation.text}
            ”
          </p>
        </section>
      </div>
    </div>
  );
};
