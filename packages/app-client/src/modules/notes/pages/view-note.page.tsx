import { authStore } from '@/modules/auth/auth.store';
import { getFileIcon } from '@/modules/files/files.models';
import { useI18n } from '@/modules/i18n/i18n.provider';
import { isHttpErrorWithCode, isRateLimitError } from '@/modules/shared/http/http-errors';
import { cn } from '@/modules/shared/style/cn';
import { CopyButton } from '@/modules/shared/utils/copy';
import { Alert, AlertDescription } from '@/modules/ui/components/alert';
import { Button } from '@/modules/ui/components/button';
import { TextField, TextFieldLabel, TextFieldRoot } from '@/modules/ui/components/textfield';
import { decryptNote, noteAssetsToFiles, parseNoteUrlHashFragment } from '@cipherdrop/lib';
import { formatBytes, safely, safelySync } from '@corentinth/chisels';
import { useLocation, useNavigate, useParams } from '@solidjs/router';
import JSZip from 'jszip';
import { type Component, createSignal, type JSX, Match, onMount, Show, Switch } from 'solid-js';
import { fetchNoteById, fetchNoteExists } from '../notes.services';

const RequestPasswordForm: Component<{ onPasswordEntered: (args: { password: string }) => void; getIsPasswordInvalid: () => boolean; setIsPasswordInvalid: (value: boolean) => void }> = (props) => {
  const [getPassword, setPassword] = createSignal('');
  const { t } = useI18n();

  function updatePassword(text: string) {
    setPassword(text);
    props.setIsPasswordInvalid(false);
  }

  return (
    <div class="mx-auto mt-8 w-full max-w-[1120px] px-4 sm:px-6">
      <div class="page-reveal aura-stage mx-auto max-w-[470px]">
        <div class="panel rounded-[34px] p-7 sm:p-9">
          <div class="flex size-12 items-center justify-center rounded-[18px] bg-brand-soft text-brand-strong">
            <div class="i-tabler-lock text-[24px]"></div>
          </div>

          <p class="mt-5 text-balance text-[24px] font-extrabold leading-[1.18] tracking-[-0.04em] text-foreground">
            {t('view.request-password.description')}
          </p>

          <form
            class="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              props.onPasswordEntered({ password: getPassword() });
            }}
          >
            <TextFieldRoot class="space-y-2">
              <TextFieldLabel>{t('view.request-password.form.label')}</TextFieldLabel>
              <TextField type="password" autocomplete="new-password" placeholder={t('view.request-password.form.placeholder')} value={getPassword()} onInput={e => updatePassword(e.currentTarget.value)} class="h-12" autofocus data-test-id="note-password-prompt" />
            </TextFieldRoot>

            <Button class="mt-5 h-12 w-full" type="submit" data-test-id="note-password-submit">
              <div class="i-tabler-lock-open mr-2 text-[18px]"></div>
              {t('view.request-password.form.unlock-button')}
            </Button>
          </form>

          <Show when={props.getIsPasswordInvalid()}>
            <Alert class="mt-4" variant="destructive">
              <AlertDescription>
                {t('view.request-password.form.invalid')}
              </AlertDescription>
            </Alert>
          </Show>
        </div>
      </div>
    </div>
  );
};

export const ViewNotePage: Component = () => {
  const params = useParams<{ noteId: string }>();
  const location = useLocation();
  const [isPasswordEntered, setIsPasswordEntered] = createSignal(false);
  const [getError, setError] = createSignal<{ title: string; description: string; action?: JSX.Element } | null>(null);
  const [getNote, setNote] = createSignal<{ payload: string; isPasswordProtected: boolean; encryptionAlgorithm: string; serializationFormat: string } | null>(null);
  const [getDecryptedNote, setDecryptedNote] = createSignal<string | null>(null);
  const [getIsPasswordInvalid, setIsPasswordInvalid] = createSignal(false);
  const [fileAssets, setFileAssets] = createSignal<File[]>([]);
  const [isDownloadingAllLoading, setIsDownloadingAllLoading] = createSignal(false);
  const [getShowWarnForNoteDeletion, setShowWarnForNoteDeletion] = createSignal(false);
  const [getResolveWarnForNoteDeletion, setResolveWarnForNoteDeletion] = createSignal<(() => void) | null>(null);

  const [getEncryptionKey, setEncryptionKey] = createSignal('');
  const [getIsPasswordProtected, setIsPasswordProtected] = createSignal(false);

  const { t } = useI18n();
  const navigate = useNavigate();

  const warnForNoteDeletion = async () => {
    setShowWarnForNoteDeletion(true);
    return new Promise<void>((resolve) => {
      setResolveWarnForNoteDeletion(() => resolve);
    });
  };

  const acceptWarnForNoteDeletion = () => {
    setShowWarnForNoteDeletion(false);
    const resolve = getResolveWarnForNoteDeletion();
    resolve?.();
  };

  const decrypt = async ({ password }: { password?: string } = {}) => {
    const { payload, encryptionAlgorithm, serializationFormat } = getNote()!;

    const [decryptionResult, decryptionError] = await safely(decryptNote({
      encryptedPayload: payload,
      encryptionKey: getEncryptionKey(),
      password,
      encryptionAlgorithm: encryptionAlgorithm as 'aes-256-gcm', // TODO: export type from lib
      serializationFormat: serializationFormat as 'cbor-array', // TODO: export type from lib
    }));

    if (decryptionError && password) {
      setIsPasswordInvalid(true);
      return;
    }

    if (decryptionError) {
      setError({
        title: t('view.error.decryption.title'),
        description: t('view.error.decryption.description'),
      });
      return;
    }

    const { note } = decryptionResult;

    const files = await noteAssetsToFiles({ noteAssets: note.assets });
    setFileAssets(files);
    setDecryptedNote(note.content);
    setIsPasswordEntered(true);
  };

  onMount(async () => {
    const [parsedHashFragment, parsingError] = safelySync(() => parseNoteUrlHashFragment({ hashFragment: location.hash }));

    if (parsingError) {
      setError({
        title: t('view.error.invalid-url.title'),
        description: t('view.error.invalid-url.description'),
      });
      return;
    }

    const { encryptionKey, isPasswordProtected, isDeletedAfterReading } = parsedHashFragment;

    if (isDeletedAfterReading) {
      const [noteExistsResult, noteExistsError] = await safely(fetchNoteExists({ noteId: params.noteId }));

      if (noteExistsError) {
        setError({
          title: t('view.error.fetch-error.title'),
          description: t('view.error.fetch-error.description'),
        });
        return;
      }

      const { noteExists } = noteExistsResult;

      if (!noteExists) {
        setError({
          title: t('view.error.note-not-found.title'),
          description: t('view.error.note-not-found.description'),
        });
        return;
      }

      await warnForNoteDeletion();
    }

    setIsPasswordProtected(isPasswordProtected);
    setEncryptionKey(encryptionKey);

    if (!encryptionKey) {
      setError({
        title: t('view.error.invalid-url.title'),
        description: t('view.error.invalid-url.description'),
      });
      return;
    }

    const [fetchedNote, fetchError] = await safely(fetchNoteById({ noteId: params.noteId }));

    if (isRateLimitError({ error: fetchError })) {
      setError({
        title: t('view.error.rate-limit.title'),
        description: t('view.error.rate-limit.description'),
      });
      return;
    }

    if (isHttpErrorWithCode({ error: fetchError, code: 'auth.unauthorized' })) {
      setError({
        title: t('view.error.unauthorized.title'),
        description: t('view.error.unauthorized.description'),
        action: (
          <Button
            onClick={() => {
              authStore.setRedirectUrl(location.pathname + location.hash);
              navigate('/login');
            }}
            variant="secondary"
          >
            <div class="i-tabler-login-2 mr-2 text-lg"></div>
            {t('view.error.unauthorized.button')}
          </Button>
        ),
      });
      return;
    }

    if (isHttpErrorWithCode({ error: fetchError, code: 'note.not_found' })) {
      setError({
        title: t('view.error.note-not-found.title'),
        description: t('view.error.note-not-found.description'),
      });
      return;
    }

    if (fetchError) {
      setError({
        title: t('view.error.fetch-error.title'),
        description: t('view.error.fetch-error.description'),
      });
      return;
    }

    const { note } = fetchedNote;

    setNote(note);

    if (getIsPasswordProtected()) {
      return;
    }

    await decrypt();
  });

  const downloadFile = async ({ file }: { file: File }) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAllFiles = async () => {
    setIsDownloadingAllLoading(true);
    const zipFile = new JSZip();
    fileAssets().forEach((file) => {
      zipFile.file(file.name, file);
    });

    const blob = await zipFile.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'note-files.zip';
    a.click();
    URL.revokeObjectURL(url);
    setIsDownloadingAllLoading(false);
  };

  return (
    <div class="w-full">
      <Switch
        fallback={(
          <div class="mx-auto mt-12 flex max-w-[400px] flex-col items-center justify-center gap-4 px-6 text-center">
            <div class="lock-pulse flex size-16 items-center justify-center rounded-[24px] bg-brand-soft text-brand-strong shadow-[var(--shadow-soft)]">
              <div class="i-tabler-lock text-[30px]"></div>
            </div>
            <div class="text-[13px] font-semibold text-muted-foreground">{t('view.loading')}</div>
          </div>
        )}
      >
        <Match when={getError()}>
          {error => (
            <div class="page-reveal mx-auto mt-10 flex max-w-[480px] flex-col items-center px-6 text-center">
              <div class="flex size-16 items-center justify-center rounded-[24px] bg-red-500/10 text-red-500">
                <div class="i-tabler-alert-triangle text-[30px]"></div>
              </div>
              <h1 class="mt-5 text-balance text-[28px] font-extrabold leading-tight tracking-[-0.04em] text-foreground">
                {error().title}
              </h1>
              <p class="mt-3 text-pretty text-[14px] leading-6 text-muted-foreground">
                {error().description}
              </p>
              <div class="mt-6">
                {error().action}
              </div>
            </div>
          )}
        </Match>

        <Match when={getShowWarnForNoteDeletion()}>
          <div class="mx-auto mt-8 w-full max-w-[1120px] px-4 sm:px-6">
            <div class="page-reveal aura-stage mx-auto max-w-[500px]">
              <div class="panel rounded-[34px] p-7 text-center sm:p-9">
                <div class="mx-auto flex size-14 items-center justify-center rounded-[20px] bg-amber-500/12 text-amber-600 dark:text-amber-300">
                  <div class="i-tabler-hourglass-high text-[28px]"></div>
                </div>
                <h1 class="mt-5 text-balance text-[26px] font-extrabold leading-[1.15] tracking-[-0.04em] text-foreground">
                  {t('view.warn-for-note-deletion.title')}
                </h1>
                <p class="mt-3 text-pretty text-[14px] leading-6 text-muted-foreground">
                  {t('view.warn-for-note-deletion.description')}
                </p>
                <Button onClick={acceptWarnForNoteDeletion} class="mt-7 h-12 w-full" data-test-id="note-deletion-accept">
                  {t('view.warn-for-note-deletion.confirm')}
                  <div class="i-tabler-arrow-right ml-2 text-lg"></div>
                </Button>
              </div>
            </div>
          </div>
        </Match>

        <Match when={getIsPasswordProtected() && !isPasswordEntered()}>
          <RequestPasswordForm onPasswordEntered={decrypt} getIsPasswordInvalid={getIsPasswordInvalid} setIsPasswordInvalid={setIsPasswordInvalid} />
        </Match>

        <Match when={getDecryptedNote() || fileAssets().length > 0}>
          <div class="page-reveal mx-auto mt-7 w-full max-w-[980px] px-4 sm:px-6">
            <div class="space-y-5">
              {getDecryptedNote() && (
                <section class="panel overflow-hidden rounded-[32px]">
                  <div class="flex items-center justify-between gap-3 border-b border-[var(--line-soft)] px-5 py-4 sm:px-7">
                    <div class="flex items-center gap-2 text-[12px] font-semibold text-muted-foreground">
                      <span class="size-2 rounded-full bg-brand shadow-[0_0_0_4px_var(--brand-soft)]"></span>
                      {t('view.note-content')}
                    </div>
                    <CopyButton text={getDecryptedNote()!} variant="outline" size="sm" />
                  </div>

                  <div class="overflow-x-auto p-5 sm:p-7">
                    <pre class="whitespace-pre-wrap break-words font-sans text-[16px] leading-8 text-foreground" data-test-id="note-content-display">
                      {getDecryptedNote()}
                    </pre>
                  </div>
                </section>
              )}

              {fileAssets().length > 0 && (
                <section class="panel rounded-[32px] p-5 sm:p-7">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-2">
                      <span class="flex size-8 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                        <span class="i-tabler-paperclip text-[16px]"></span>
                      </span>
                      <div class="text-[13px] font-bold text-foreground">
                        {fileAssets().length > 1
                          ? t('view.assets.heading-multiple', { count: fileAssets().length })
                          : t('view.assets.heading-single')}
                      </div>
                    </div>

                    {fileAssets().length > 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={downloadAllFiles}
                        disabled={isDownloadingAllLoading()}
                      >
                        {isDownloadingAllLoading()
                          ? <div class="i-tabler-loader-2 mr-2 text-lg animate-spin"></div>
                          : <div class="i-tabler-file-zip mr-2 text-lg text-brand"></div>}

                        {t('view.assets.download-all')}
                      </Button>
                    )}
                  </div>

                  <div class="mt-4 flex flex-col gap-2">
                    {fileAssets().map(file => (
                      <div class="field-surface flex items-center gap-3 rounded-[20px] border border-[var(--line-soft)] p-3.5">
                        <div class={cn('flex size-11 shrink-0 items-center justify-center rounded-[15px] bg-brand-soft text-[24px] text-brand-strong', getFileIcon({ file }))} />
                        <div class="min-w-0 flex-1">
                          <button class="block w-full cursor-pointer truncate p-0 text-left text-[13px] font-semibold text-foreground underline-offset-2 hover:underline" onClick={() => downloadFile({ file })} title={file.name}>
                            {file.name}
                          </button>
                          <div class="mt-0.5 text-[11px] font-medium text-muted-foreground">
                            {formatBytes({ bytes: file.size })}
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => downloadFile({ file })}>
                          <div class="i-tabler-download mr-1.5 text-base"></div>
                          {t('view.assets.download')}
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </Match>
      </Switch>
    </div>
  );
};
