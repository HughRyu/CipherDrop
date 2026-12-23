import { authStore } from '@/modules/auth/auth.store';
import { buildTimeConfig } from '@/modules/config/config.constants';
import { getConfig } from '@/modules/config/config.provider';
import { buildDocUrl } from '@/modules/docs/docs.models';
import { useI18n } from '@/modules/i18n/i18n.provider';
import { useNoteContext } from '@/modules/notes/notes.context';
import { cn } from '@/modules/shared/style/cn';
import { useThemeStore } from '@/modules/theme/theme.store';
import { BrandMark } from '@/modules/ui/components/brand-mark';
import { Button } from '@/modules/ui/components/button';
import { DropdownMenu } from '@kobalte/core/dropdown-menu';

import { A, useNavigate } from '@solidjs/router';
import { type Component, type ParentComponent, Show } from 'solid-js';
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '../components/dropdown-menu';

const ThemeSwitcher: Component = () => {
  const themeStore = useThemeStore();
  const { t } = useI18n();

  return (
    <>
      <DropdownMenuItem onClick={() => themeStore.setColorMode({ mode: 'light' })} class="flex items-center gap-2.5 cursor-pointer">
        <div class="i-tabler-sun text-lg"></div>
        {t('navbar.theme.light-mode')}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => themeStore.setColorMode({ mode: 'dark' })} class="flex items-center gap-2.5 cursor-pointer">
        <div class="i-tabler-moon text-lg"></div>
        {t('navbar.theme.dark-mode')}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => themeStore.setColorMode({ mode: 'system' })} class="flex items-center gap-2.5 cursor-pointer">
        <div class="i-tabler-device-laptop text-lg"></div>
        {t('navbar.theme.system-mode')}
      </DropdownMenuItem>
    </>
  );
};

const LanguageSwitcher: Component = () => {
  const { t, getLocale, setLocale, locales } = useI18n();
  const languageName = new Intl.DisplayNames(getLocale(), {
    type: 'language',
    languageDisplay: 'standard',
  });

  return (
    <>
      {locales.map(locale => (
        <DropdownMenuItem onClick={() => setLocale(locale.key)} class={cn('cursor-pointer', { 'font-bold text-brand-strong': getLocale() === locale.key })}>
          <span translate="no" lang={getLocale() === locale.key ? undefined : locale.key}>
            {locale.name}
          </span>
          <Show when={getLocale() !== locale.key}>
            <span class="text-muted-foreground pl-1">
              (
              {languageName.of(locale.key)}
              )
            </span>
          </Show>
        </DropdownMenuItem>
      ))}

      <DropdownMenuSeparator />

      <DropdownMenuItem as="a" class="flex items-center gap-2 cursor-pointer" target="_blank" rel="noopener noreferrer" href="https://github.com/HughRyu/CipherDrop/tree/main/packages/app-client/src/locales">
        {t('navbar.settings.contribute-to-i18n')}
        <div class="i-tabler-external-link text-lg text-muted-foreground"></div>
      </DropdownMenuItem>
    </>
  );
};

export const Navbar: Component = () => {
  const themeStore = useThemeStore();
  const { triggerResetNoteForm } = useNoteContext();
  const navigate = useNavigate();
  const { t } = useI18n();

  const config = getConfig();

  const newNoteClicked = () => {
    triggerResetNoteForm();
    navigate('/');
  };

  // Only show the "New Note" button if the user is authenticated or if authentication is not required
  const getShouldShowNewNoteButton = () => config.isAuthenticationRequired ? authStore.getIsAuthenticated() : true;

  return (
    <div class="site-nav">
      <div class="nav-shell">
        <button
          type="button"
          onClick={newNoteClicked}
          class="group flex min-w-0 cursor-pointer items-center gap-3 rounded-full pr-2 text-left outline-none focus-visible:(ring-2 ring-brand/60 ring-offset-2 ring-offset-background)"
          aria-label={t('app.title')}
        >
          <BrandMark />
          <span class="min-w-0">
            <span class="block truncate text-[17px] font-extrabold leading-tight tracking-[-0.04em] text-foreground">
              {t('app.title')}
            </span>
            <span class="hidden truncate text-[11px] font-medium tracking-[0.005em] text-muted-foreground sm:block">
              {t('app.description')}
            </span>
          </span>
        </button>

        <div class="flex items-center gap-1 sm:gap-1.5">
          {getShouldShowNewNoteButton() && (
            <Button variant="default" class="h-10 px-3.5 sm:px-5 text-[13px]" onClick={newNoteClicked}>
              <div class="i-tabler-plus mr-1 text-base"></div>
              <span class="hidden sm:inline">{t('navbar.new-note')}</span>
            </Button>
          )}

          <Button variant="ghost" class="hidden size-10 rounded-full px-0 text-lg md:inline-flex" as={A} href="https://github.com/HughRyu/CipherDrop" target="_blank" rel="noopener noreferrer" aria-label={t('navbar.github-repository')}>
            <div class="i-tabler-brand-github"></div>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger as={Button} class="hidden size-10 rounded-full px-0 text-lg md:inline-flex" variant="ghost" aria-label={t('navbar.change-theme')}>
              <div classList={{ 'i-tabler-moon': themeStore.getColorMode() === 'dark', 'i-tabler-sun': themeStore.getColorMode() === 'light' }}></div>
            </DropdownMenuTrigger>
            <DropdownMenuContent class="w-44">
              <ThemeSwitcher />
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger as={Button} class="hidden size-10 rounded-full px-0 text-lg md:inline-flex" variant="ghost" aria-label={t('navbar.language')}>
              <div class="i-custom-language size-4"></div>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <LanguageSwitcher />
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger as={Button} class="size-10 rounded-full px-0 text-lg" variant="ghost" aria-label={t('navbar.menu-icon')}>
              <div class="i-tabler-dots-vertical hidden md:block"></div>
              <div class="i-tabler-menu-2 block md:hidden"></div>
            </DropdownMenuTrigger>

            <DropdownMenuContent class="w-52">
              {/* Mobile only items */}
              <DropdownMenuItem as="a" class="flex items-center gap-2.5 cursor-pointer md:hidden" target="_blank" href="https://github.com/HughRyu/CipherDrop" rel="noopener noreferrer">
                <div class="i-tabler-brand-github text-lg"></div>
                {t('navbar.github')}
              </DropdownMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger as="a" class="flex items-center gap-2.5 md:hidden" aria-label={t('navbar.change-theme')}>
                  <div class="text-lg" classList={{ 'i-tabler-moon': themeStore.getColorMode() === 'dark', 'i-tabler-sun': themeStore.getColorMode() === 'light' }}></div>
                  {t('navbar.theme.theme')}
                </DropdownMenuSubTrigger>

                <DropdownMenuSubContent>
                  <ThemeSwitcher />
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger as="a" class="flex items-center gap-2.5 md:hidden" aria-label={t('navbar.change-language')}>
                  <div class="i-custom-language size-4"></div>
                  {t('navbar.language')}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <LanguageSwitcher />
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              {/* Default items */}
              <DropdownMenuItem as="a" class="flex items-center gap-2.5 cursor-pointer" target="_blank" href={buildDocUrl({ path: '/#readme' })}>
                <div class="i-tabler-file-text text-lg"></div>
                {t('navbar.settings.documentation')}
              </DropdownMenuItem>

              <DropdownMenuItem as="a" class="flex items-center gap-2.5 cursor-pointer" target="_blank" href={buildDocUrl({ path: '/blob/main/packages/cli/README.md' })}>
                <div class="i-tabler-terminal text-lg"></div>
                {t('navbar.settings.cli')}
              </DropdownMenuItem>

              <DropdownMenuItem as="a" class="flex items-center gap-2.5 cursor-pointer" target="_blank" href="https://github.com/HughRyu/CipherDrop/issues/new/choose" rel="noopener noreferrer">
                <div class="i-tabler-bug text-lg"></div>
                {t('navbar.settings.report-bug')}
              </DropdownMenuItem>

              {config.isAuthenticationRequired && authStore.getIsAuthenticated() && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem class="flex items-center gap-2.5 cursor-pointer text-red-600 dark:text-red-300 focus:(bg-red-500/8 text-red-600)" onClick={() => authStore.logout()}>
                    <div class="i-tabler-logout text-lg"></div>
                    {t('navbar.settings.logout')}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};

export const Footer: Component = () => {
  const { t } = useI18n();

  return (
    <footer class="mt-8 px-6 pb-9 pt-3 text-center text-[11px] font-medium text-muted-foreground/75">
      <div class="mx-auto flex max-w-4xl flex-col items-center justify-center gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-4">
        <div>
          {t('footer.crafted-by')}
          {' '}
          <a href="https://corentin.tech" target="_blank" rel="noopener noreferrer" class="text-muted-foreground transition-colors hover:text-brand-strong">Corentin Thomasset</a>
        </div>
        <span class="hidden text-border sm:inline">/</span>
        <div>
          {t('footer.source-code')}
          {' '}
          <a href="https://github.com/HughRyu/CipherDrop" target="_blank" rel="noopener noreferrer" class="text-muted-foreground transition-colors hover:text-brand-strong">{t('footer.github')}</a>
        </div>
        <span class="hidden text-border sm:inline">/</span>
        <a href={`https://github.com/HughRyu/CipherDrop/tree/v${buildTimeConfig.cipherdropVersion}`} target="_blank" rel="noopener noreferrer" class="text-muted-foreground transition-colors hover:text-brand-strong">
          {t('footer.version')}
          {' '}
          v
          {buildTimeConfig.cipherdropVersion}
        </a>
      </div>
    </footer>
  );
};

export const AppLayout: ParentComponent = (props) => {
  const getIsSecureContext = () => {
    return window.isSecureContext ?? window.location.protocol === 'https:';
  };

  const { t } = useI18n();

  return (
    <div class="flex min-h-screen flex-col">
      <Show when={!getIsSecureContext()}>
        <div class="relative z-40 bg-warning/15 px-6 py-2.5 text-center text-xs font-medium text-warning">
          <div class="i-tabler-alert-triangle mr-1.5 hidden text-base align-middle lg:inline-block"></div>
          {t('insecureContextWarning.description')}
          {' '}
          <a href={buildDocUrl({ path: '/blob/main/packages/docs/src/self-hosting/troubleshooting.md#why-do-i-see-a-warning-about-insecure-connexion' })} target="_blank" rel="noopener noreferrer" class="underline decoration-warning/40 underline-offset-2 hover:text-primary">
            {t('insecureContextWarning.learn-more')}
          </a>
        </div>
      </Show>

      <Navbar />

      <main class="relative flex-1 pb-4">{props.children}</main>

      <Footer />
    </div>
  );
};
