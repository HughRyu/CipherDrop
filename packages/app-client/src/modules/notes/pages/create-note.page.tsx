import { getUploadLimitBytesFromAccessToken } from '@/modules/auth/auth.models';
import { authStore } from '@/modules/auth/auth.store';
import { getConfig } from '@/modules/config/config.provider';
import { getFileIcon } from '@/modules/files/files.models';
import { useI18n } from '@/modules/i18n/i18n.provider';
import { svgToBase64Png } from '@/modules/shared/files/convert';
import { downloadBase64File, downloadSvgFile } from '@/modules/shared/files/download';
import { isHttpErrorWithCode, isHttpErrorWithStatusCode, isRateLimitError } from '@/modules/shared/http/http-errors';
import { cn } from '@/modules/shared/style/cn';
import { CopyButton, useCopy } from '@/modules/shared/utils/copy';
import { Alert, AlertDescription } from '@/modules/ui/components/alert';
import { Button } from '@/modules/ui/components/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/modules/ui/components/dropdown-menu';
import { toast } from '@/modules/ui/components/sonner';
import { SwitchControl, SwitchLabel, SwitchThumb, Switch as SwitchUiComponent } from '@/modules/ui/components/switch';
import { Tabs, TabsIndicator, TabsList, TabsTrigger } from '@/modules/ui/components/tabs';
import { TextArea } from '@/modules/ui/components/textarea';
import { TextField, TextFieldLabel, TextFieldRoot } from '@/modules/ui/components/textfield';
import { formatBytes, safely } from '@corentinth/chisels';
import { useNavigate } from '@solidjs/router';
import { type Component, createSignal, Match, onCleanup, onMount, Show, Switch } from 'solid-js';
import { renderSVG as renderQrCodeSvg } from 'uqr';
import { FileUploaderButton } from '../components/file-uploader';
import { NotePasswordField } from '../components/note-password-field';
import { useNoteContext } from '../notes.context';
import { getRawUploadSizeBytes, getShortSlugValidationError, normalizeShortSlug, SHORT_SLUG_MAX_LENGTH } from '../notes.models';
import { encryptAndCreateNote } from '../notes.usecases';

const QrCodeCard: Component<{ noteUrl: string }> = (props) => {
  const getNoteUrl = () => props.noteUrl;
  const { t } = useI18n();
  const { copy } = useCopy();

  const downloadSvgQrCode = () => {
    downloadSvgFile({ svg: renderQrCodeSvg(getNoteUrl()), fileName: 'note-qr-code.svg' });
    toast.success(t('create.qr-code.download-success'));
  };

  const downloadPngQrCode = async () => {
    const svg = renderQrCodeSvg(getNoteUrl());
    const base64 = await svgToBase64Png({ svg, width: 512, height: 512 });

    downloadBase64File({ base64, fileName: 'note-qr-code.png' });
    toast.success(t('create.qr-code.download-success'));
  };

  const copyQrCodeSvg = () => {
    copy({ text: renderQrCodeSvg(getNoteUrl()) });
    toast.success(t('create.qr-code.copy-success'));
  };

  return (
    <div class="mint-panel rounded-[28px] p-5 sm:p-6">
      <div>
        <div class="text-[15px] font-extrabold tracking-[-0.025em] text-foreground">
          {t('create.qr-code.title')}
        </div>
        <p class="mt-1.5 text-pretty text-[12px] leading-5 text-muted-foreground">
          {t('create.qr-code.description')}
        </p>
      </div>

      <div class="mx-auto mt-5 flex max-w-[190px] items-center justify-center rounded-[24px] bg-white p-4 shadow-[0_18px_38px_-24px_rgba(11,88,58,0.45)]">
        <div class="w-full [&>svg]:(block h-auto w-full)" innerHTML={renderQrCodeSvg(getNoteUrl(), { blackColor: '#0d1b15', whiteColor: 'transparent' })} />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger as={Button} variant="outline" size="sm" class="mt-5 w-full">
          {t('create.qr-code.export')}
          <div class="i-tabler-chevron-down ml-1.5 text-base"></div>
        </DropdownMenuTrigger>

        <DropdownMenuContent class="w-48">
          <DropdownMenuItem onClick={downloadPngQrCode} class="cursor-pointer">
            <div class="i-tabler-photo mr-2 text-lg text-brand"></div>
            {t('create.qr-code.download-png')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={downloadSvgQrCode} class="cursor-pointer">
            <div class="i-tabler-file-type-svg mr-2 text-lg text-brand"></div>
            {t('create.qr-code.download-svg')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={copyQrCodeSvg} class="cursor-pointer">
            <div class="i-tabler-copy mr-2 text-lg text-brand"></div>
            {t('create.qr-code.copy-svg')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export const CreateNotePage: Component = () => {
  const config = getConfig();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { onResetNoteForm, removeResetNoteFormHandler } = useNoteContext();

  const [getContent, setContent] = createSignal('');
  const [getPassword, setPassword] = createSignal('');
  const [getShortSlug, setShortSlug] = createSignal('');
  const [getShortSlugError, setShortSlugError] = createSignal<'invalid' | 'reserved' | 'too-long' | null>(null);
  const [getCreatedShortSlug, setCreatedShortSlug] = createSignal('');
  const [getRequestedSlugUnavailable, setRequestedSlugUnavailable] = createSignal(false);
  const [getNoteUrl, setNoteUrl] = createSignal('');
  const [getError, setError] = createSignal<{ message: string; details?: string } | null>(null);
  const [getIsNoteCreated, setIsNoteCreated] = createSignal(false);
  const [getIsPublic, setIsPublic] = createSignal(true);
  const [getTtlInSeconds, setTtlInSeconds] = createSignal(config.defaultNoteTtlSeconds);
  const [getDeleteAfterReading, setDeleteAfterReading] = createSignal(config.defaultDeleteNoteAfterReading);
  const [getUploadedFiles, setUploadedFiles] = createSignal<File[]>([]);
  const [getIsNoteCreating, setIsNoteCreating] = createSignal(false);
  const [getHasNoExpiration, setHasNoExpiration] = createSignal(config.defaultNoteNoExpiration);

  function resetNoteForm() {
    setContent('');
    setPassword('');
    setShortSlug('');
    setShortSlugError(null);
    setCreatedShortSlug('');
    setRequestedSlugUnavailable(false);
    setNoteUrl('');
    setError(null);
    setIsPublic(true);
    setIsNoteCreated(false);
    setTtlInSeconds(config.defaultNoteTtlSeconds);
    setDeleteAfterReading(config.defaultDeleteNoteAfterReading);
    setUploadedFiles([]);
    setIsNoteCreating(false);
    setHasNoExpiration(config.defaultNoteNoExpiration);
  }

  onMount(() => {
    if (config.isAuthenticationRequired && !authStore.getIsAuthenticated()) {
      navigate('/login');
      return;
    }

    onResetNoteForm(resetNoteForm);
  });

  onCleanup(() => {
    removeResetNoteFormHandler(resetNoteForm);
  });

  const getShortSlugErrorMessage = () => {
    switch (getShortSlugError()) {
      case 'too-long':
        return t('create.short-link.errors.too-long', { max: SHORT_SLUG_MAX_LENGTH });
      case 'reserved':
        return t('create.short-link.errors.reserved');
      default:
        return t('create.short-link.errors.invalid');
    }
  };

  const updateShortSlug = (value: string) => {
    const normalized = normalizeShortSlug(value);
    setShortSlug(normalized);
    setShortSlugError(normalized ? getShortSlugValidationError(normalized) : null);
    setError(null);
  };

  const getShortLinkHost = () => {
    try {
      return new URL(config.shortLinkBaseUrl).host;
    } catch {
      return config.shortLinkBaseUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    }
  };

  const getMaxUploadBytes = () => getUploadLimitBytesFromAccessToken({ accessToken: authStore.getAccessToken() });

  const getUploadLimitErrorMessage = () => {
    const limit = getMaxUploadBytes();
    return limit ? t('create.errors.upload-limit', { limit: formatBytes({ bytes: limit }) }) : t('create.errors.too-large');
  };

  const createNote = async () => {
    if (!getContent() && getUploadedFiles().length === 0) {
      setError({ message: t('create.errors.empty-note') });
      return;
    }

    if (getShortSlugError()) {
      setError({ message: getShortSlugErrorMessage() });
      return;
    }

    const maxUploadBytes = getMaxUploadBytes();

    if (maxUploadBytes !== undefined && getRawUploadSizeBytes({ content: getContent(), files: getUploadedFiles() }) > maxUploadBytes) {
      setError({ message: getUploadLimitErrorMessage() });
      return;
    }

    setIsNoteCreating(true);

    const [createdNote, error] = await safely(encryptAndCreateNote({
      content: getContent(),
      password: getPassword(),
      ttlInSeconds: getHasNoExpiration() ? undefined : getTtlInSeconds(),
      deleteAfterReading: getDeleteAfterReading(),
      fileAssets: getUploadedFiles(),
      isPublic: getIsPublic(),
      pathPrefix: config.viewNotePathPrefix,
      shortSlug: getShortSlug() || undefined,
    }));

    setIsNoteCreating(false);

    if (!error) {
      const { noteUrl, shortSlug, shortLinkRequestedSlugUnavailable } = createdNote;

      setNoteUrl(noteUrl);
      setCreatedShortSlug(shortSlug ?? '');
      setRequestedSlugUnavailable(Boolean(shortLinkRequestedSlugUnavailable));
      setIsNoteCreated(true);
      return;
    }

    if (isRateLimitError({ error })) {
      setError({ message: t('create.errors.rate-limit') });
      return;
    }

    if (isHttpErrorWithCode({ error, code: 'note.payload_too_large' })) {
      setError({ message: getUploadLimitErrorMessage() });
      return;
    }

    if (isHttpErrorWithCode({ error, code: 'auth.unauthorized' })) {
      setError({ message: t('create.errors.unauthorized') });
      return;
    }

    if (isHttpErrorWithStatusCode({ error, statusCode: 404 })) {
      setError({ message: t('create.errors.api-not-found') });
      return;
    }

    if (isHttpErrorWithStatusCode({ error, statusCode: 400 }) && getShortSlug()) {
      setError({ message: getShortSlugErrorMessage() });
      return;
    }

    setError({ message: t('create.errors.unknown'), details: error.message });
    console.error(error);
  };

  function updateContent(text: string) {
    setContent(text);
    setError(null);
  }

  function updateUploadedFiles(files: File[]) {
    const nextFiles = [...getUploadedFiles(), ...files];
    const maxUploadBytes = getMaxUploadBytes();

    if (maxUploadBytes !== undefined && getRawUploadSizeBytes({ content: getContent(), files: nextFiles }) > maxUploadBytes) {
      setError({ message: getUploadLimitErrorMessage() });
      return;
    }

    setUploadedFiles(nextFiles);
    setError(null);
  }

  const getIsShareApiSupported = () => navigator.share !== undefined;

  const shareNote = async () => {
    if (!getIsShareApiSupported()) {
      return;
    }

    try {
      await navigator.share({
        title: t('create.share.title'),
        text: t('create.share.description'),
        url: getNoteUrl(),
      });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div class="mx-auto w-full max-w-[1220px] px-4 pt-6 sm:px-6 sm:pt-8">
      <Switch>
        <Match when={!getIsNoteCreated()}>
          <div class="page-reveal">
            <div class="mb-7 flex flex-col gap-3 px-1 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 class="max-w-[700px] text-balance text-[34px] font-extrabold leading-[1.02] tracking-[-0.052em] text-foreground sm:text-[44px]">
                  {t('create.hero.title')}
                </h1>
              </div>

              <div class="hidden items-center gap-2 self-start rounded-full border border-[var(--line-soft)] bg-white/55 px-3.5 py-2 text-[11px] font-semibold text-muted-foreground shadow-[var(--shadow-soft)] lg:inline-flex dark:bg-white/5">
                <span class="i-tabler-lock text-[14px] text-brand"></span>
                {t('create.hero.badge')}
              </div>
            </div>

            <div class="space-y-5">
              <section class="panel rounded-[32px] p-5 sm:p-6">
                <div class="mb-4 flex items-center gap-2.5">
                  <span class="flex size-8 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                    <span class="i-tabler-adjustments-horizontal text-[17px]"></span>
                  </span>
                  <h2 class="text-[15px] font-extrabold tracking-[-0.025em] text-foreground">
                    {t('create.settings.title')}
                  </h2>
                </div>

                <div class="note-settings-grid grid gap-4 md:grid-cols-2 xl:items-start">
                  <TextFieldRoot class="space-y-2">
                    <TextFieldLabel>
                      {t('create.settings.password.label')}
                    </TextFieldLabel>
                    <NotePasswordField getPassword={getPassword} setPassword={setPassword} dataTestId="note-password" />
                  </TextFieldRoot>

                  <TextFieldRoot class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <TextFieldLabel>
                        {t('create.settings.expiration')}
                      </TextFieldLabel>
                      {config.isSettingNoExpirationAllowed && (
                        <SwitchUiComponent class="flex items-center gap-1.5" checked={getHasNoExpiration()} onChange={setHasNoExpiration}>
                          <SwitchLabel class="cursor-pointer text-[11px] font-medium text-muted-foreground">
                            {t('create.settings.no-expiration')}
                          </SwitchLabel>
                          <SwitchControl data-test-id="no-expiration">
                            <SwitchThumb />
                          </SwitchControl>
                        </SwitchUiComponent>
                      )}
                    </div>

                    <Tabs
                      value={getTtlInSeconds().toString()}
                      onChange={(value: string) => setTtlInSeconds(Number(value))}
                      disabled={getHasNoExpiration()}
                    >
                      <TabsList>
                        <TabsIndicator />
                        <TabsTrigger value="3600">{t('create.settings.delays.1h')}</TabsTrigger>
                        <TabsTrigger value="86400">{t('create.settings.delays.1d')}</TabsTrigger>
                        <TabsTrigger value="604800">{t('create.settings.delays.1w')}</TabsTrigger>
                        <TabsTrigger value="2592000">{t('create.settings.delays.1m')}</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </TextFieldRoot>

                  <SwitchUiComponent class="field-surface flex h-[112px] items-center justify-between gap-3 rounded-[22px] border border-[var(--line-soft)] px-3.5 py-3" checked={getDeleteAfterReading()} onChange={setDeleteAfterReading}>
                    <div>
                      <SwitchLabel class="cursor-pointer text-[13px] font-semibold text-foreground">
                        {t('create.settings.delete-after-reading.label')}
                      </SwitchLabel>
                      <div class="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                        {t('create.settings.delete-after-reading.description')}
                      </div>
                    </div>
                    <SwitchControl data-test-id="delete-after-reading">
                      <SwitchThumb />
                    </SwitchControl>
                  </SwitchUiComponent>

                  <Show when={config.isShortLinkEnabled}>
                    <div class={cn('mint-panel flex flex-col justify-center rounded-[22px] p-3.5 sm:p-4', getShortSlugError() ? 'min-h-[112px]' : 'h-[112px]')}>
                      <div class="flex items-center gap-2">
                        <span class="flex size-7 items-center justify-center rounded-full bg-white/80 text-brand-strong shadow-sm dark:bg-white/10">
                          <span class="i-tabler-link text-[15px]"></span>
                        </span>
                        <label for="short-slug-input" class="text-[13px] font-extrabold tracking-[-0.015em] text-foreground">
                          {t('create.short-link.label')}
                        </label>
                      </div>
                      <div
                        class={cn(
                          'mt-2.5 flex items-center overflow-hidden rounded-2xl border bg-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] transition-all duration-200 focus-within:(border-brand/55 ring-4 ring-brand/10) dark:bg-black/15',
                          getShortSlugError() ? 'border-red-400/70' : 'border-brand/15',
                        )}
                      >
                        <span class="whitespace-nowrap py-2.5 pl-3.5 pr-1.5 text-[12px] font-semibold text-muted-foreground">
                          {getShortLinkHost()}
                          /
                        </span>
                        <input
                          id="short-slug-input"
                          data-test-id="short-link-slug"
                          type="text"
                          inputmode="text"
                          autocomplete="off"
                          autocapitalize="none"
                          autocorrect="off"
                          spellcheck={false}
                          maxLength={SHORT_SLUG_MAX_LENGTH}
                          value={getShortSlug()}
                          onInput={e => updateShortSlug(e.currentTarget.value)}
                          placeholder={t('create.short-link.placeholder', { length: config.shortLinkDefaultSlugLength })}
                          aria-invalid={Boolean(getShortSlugError())}
                          class="min-w-0 flex-1 bg-transparent py-2.5 pr-3.5 text-[13px] font-bold tracking-[-0.015em] text-foreground outline-none placeholder:font-medium placeholder:tracking-normal placeholder:text-muted-foreground/50"
                        />
                      </div>

                      <Show when={getShortSlugError()}>
                        <p role="alert" data-test-id="short-link-slug-error" class="mt-1.5 text-[11px] font-medium leading-4 text-red-600 dark:text-red-300">
                          {getShortSlugErrorMessage()}
                        </p>
                      </Show>
                    </div>
                  </Show>
                </div>
              </section>

              <section class="panel min-w-0 overflow-hidden rounded-[32px]">
                <div class="flex items-center gap-2 border-b border-[var(--line-soft)] px-5 py-4 text-[12px] font-semibold text-muted-foreground sm:px-7">
                  <span class="size-2 rounded-full bg-brand shadow-[0_0_0_4px_var(--brand-soft)]"></span>
                  {t('view.note-content')}
                </div>

                <TextFieldRoot class="w-full">
                  <TextArea
                    placeholder={t('create.settings.placeholder')}
                    class="min-h-[330px] w-full resize-none rounded-none border-0 bg-transparent px-5 py-5 text-[16px] leading-7 shadow-none placeholder:text-muted-foreground/45 focus-visible:(border-0 ring-0) sm:min-h-[340px] sm:px-7 sm:py-7 sm:text-[17px] sm:leading-8"
                    value={getContent()}
                    onInput={e => updateContent(e.currentTarget.value)}
                    data-test-id="note-content"
                  />
                </TextFieldRoot>

                <Show when={getUploadedFiles().length > 0}>
                  <div class="border-t border-[var(--line-soft)] bg-[var(--code-bg)] px-4 py-3 sm:px-6">
                    <div class="flex flex-col gap-1.5">
                      {getUploadedFiles().map(file => (
                        <div class="flex items-center gap-2.5 rounded-2xl px-2 py-1.5">
                          <div class={cn('flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-[18px] text-brand-strong', getFileIcon({ file }))} />
                          <div class="min-w-0 flex-1 truncate text-[13px] font-medium" title={file.name}>
                            {file.name}
                          </div>
                          <Button variant="ghost" class="size-8 shrink-0 rounded-full p-0 text-muted-foreground" aria-label={t('create.settings.attach-files')} onClick={() => setUploadedFiles(prevFiles => prevFiles.filter(f => f !== file))}>
                            <div class="i-tabler-x text-base"></div>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </Show>

                <Show when={getError()}>
                  {error => (
                    <div class="px-4 pb-4 sm:px-6">
                      <Alert variant="destructive">
                        <AlertDescription>
                          {error().message}
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </Show>

                <div class="flex flex-col-reverse gap-3 border-t border-[var(--line-soft)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <FileUploaderButton variant="outline" class="h-11 w-full border-dashed bg-transparent text-[13px] sm:w-auto" multiple onFilesUpload={({ files }) => updateUploadedFiles(files)}>
                    <div class="i-tabler-paperclip mr-2 text-base text-brand"></div>
                    {t('create.settings.attach-files')}
                  </FileUploaderButton>

                  <Button class="h-12 w-full px-7 text-sm sm:w-auto sm:min-w-[190px]" onClick={createNote} disabled={getIsNoteCreating()} data-test-id="create-note">
                    <div class={cn('mr-2 text-lg', getIsNoteCreating() ? 'i-tabler-loader-2 animate-spin' : 'i-tabler-lock')}></div>
                    {getIsNoteCreating() ? t('create.settings.creating') : t('create.settings.create')}
                  </Button>
                </div>
              </section>
            </div>
          </div>
        </Match>

        <Match when={getIsNoteCreated()}>
          <div class="page-reveal mx-auto max-w-[1040px] px-4 pt-5 sm:px-6 sm:pt-8">
            <div class="aura-stage relative">
              <div class="panel overflow-hidden rounded-[36px] p-6 sm:p-9 lg:p-10">
                <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
                  <div class="min-w-0">
                    <div class="flex items-center gap-4">
                      <div class="success-mark flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_16px_32px_-14px_rgba(18,160,112,0.7)] sm:size-14">
                        <div class="i-tabler-check text-[24px] sm:text-[28px]"></div>
                      </div>
                      <div>
                        <h1 class="text-balance text-[26px] font-extrabold leading-[1.05] tracking-[-0.048em] text-foreground sm:text-[36px]">
                          {t('create.success.title')}
                        </h1>
                      </div>
                    </div>

                    <p class="mt-4 max-w-[580px] text-pretty text-[14px] leading-6 text-muted-foreground">
                      {[t('create.success.description'), getDeleteAfterReading() && t('create.success.with-deletion')].filter(Boolean).join(' ')}
                    </p>

                    <div class="mt-6">
                      <div class="mb-2 flex items-center justify-between gap-3">
                        <span class="text-[12px] font-bold text-muted-foreground">
                          {t('create.success.link-label')}
                        </span>
                        <Show when={config.isShortLinkEnabled && getCreatedShortSlug()}>
                          <span class="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 text-[10px] font-bold text-brand-strong">
                            <span class="i-tabler-bolt text-[12px]"></span>
                            {getShortLinkHost()}
                            /
                            <span data-test-id="created-short-slug">{getCreatedShortSlug()}</span>
                          </span>
                        </Show>
                      </div>

                      <TextFieldRoot class="w-full">
                        <TextField value={getNoteUrl()} readonly class="h-12 w-full rounded-2xl bg-[var(--code-bg)] px-3.5 font-mono text-[11px] font-medium shadow-none focus-visible:(ring-0) sm:text-[12.5px]" data-test-id="note-url" />
                      </TextFieldRoot>

                      <p class="mt-2.5 max-w-[600px] text-pretty text-[11px] leading-[1.6] text-muted-foreground">
                        {t('create.success.link-note')}
                      </p>
                    </div>

                    <Show when={getRequestedSlugUnavailable() && getCreatedShortSlug()}>
                      <div class="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/20 bg-amber-500/8 px-3.5 py-3 text-[12px] leading-5 text-amber-800 dark:text-amber-200" data-test-id="short-link-fallback-notice">
                        <span class="i-tabler-info-circle mt-0.5 shrink-0 text-[16px] text-amber-600 dark:text-amber-300"></span>
                        <p>{t('create.short-link.fallback', { slug: getCreatedShortSlug() })}</p>
                      </div>
                    </Show>

                    <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
                      <CopyButton
                        variant="default"
                        class="h-11 w-full px-5 sm:w-auto"
                        text={getNoteUrl()}
                        label={t('create.success.copy-link')}
                        copiedLabel={t('create.success.copy-success')}
                        data-test-id="copy-note-link"
                      />

                      <Show when={getIsShareApiSupported()}>
                        <Button variant="outline" class="h-11 w-full px-5 sm:w-auto" onClick={shareNote}>
                          <div class="i-tabler-share mr-2 text-[17px]"></div>
                          {t('create.share.button')}
                        </Button>
                      </Show>
                    </div>
                  </div>

                  <QrCodeCard noteUrl={getNoteUrl()} />
                </div>
              </div>
            </div>
          </div>
        </Match>
      </Switch>
    </div>
  );
};
