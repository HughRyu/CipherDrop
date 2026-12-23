import type { ServerInstance } from '../app/server.types';
import { encryptionAlgorithms, serializationFormats } from '@cipherdrop/lib';
import { isNil } from 'lodash-es';
import { z } from 'zod';
import { createUnauthorizedError } from '../app/auth/auth.errors';
import { protectedRouteMiddleware } from '../app/auth/auth.middleware';
import { createLogger } from '../shared/logger/logger';
import { validateJsonBody } from '../shared/validation/validation';
import { isValidShortSlug, normalizeShortSlug, SHORT_SLUG_MAX_LENGTH, SHORT_SLUG_REGEX } from '../short-links/short-links.models';
import { createNoteShortLink } from '../short-links/short-links.services';
import { ONE_MONTH_IN_SECONDS, TEN_MINUTES_IN_SECONDS } from './notes.constants';
import { createCannotCreatePrivateNoteOnPublicInstanceError, createExpirationDelayRequiredError, createNotePayloadTooLargeError } from './notes.errors';
import { getMaxEncryptedPayloadLengthForRawUpload } from './notes.limits';
import { formatNoteForApi } from './notes.models';
import { createNoteRepository } from './notes.repository';
import { getRefreshedNote } from './notes.usecases';

export { registerNotesRoutes };

const logger = createLogger({ namespace: 'notes:short-links' });

const shortSlugSchema = z.preprocess(
  value => typeof value === 'string' ? normalizeShortSlug(value) || undefined : value,
  z.string()
    .max(SHORT_SLUG_MAX_LENGTH)
    .regex(SHORT_SLUG_REGEX)
    .refine(isValidShortSlug, { message: 'This short slug is reserved' })
    .optional(),
);

function registerNotesRoutes({ app }: { app: ServerInstance }) {
  setupGetNoteRoute({ app });
  setupGetNoteExistsRoute({ app });
  setupCreateNoteRoute({ app });
}

function setupGetNoteRoute({ app }: { app: ServerInstance }) {
  app.get(
    '/api/notes/:noteId',
    async (context, next) => {
      const config = context.get('config');

      if (!config.public.isAuthenticationRequired) {
        return next();
      }

      const storage = context.get('storage');
      const { noteId } = context.req.param();
      const isAuthenticated = context.get('isAuthenticated');

      const { getNoteById } = createNoteRepository({ storage });

      const { note } = await getNoteById({ noteId });

      if (!note) {
        throw createUnauthorizedError();
      }

      if (note.isPublic) {
        return next();
      }

      if (!isAuthenticated) {
        throw createUnauthorizedError();
      }

      return next();
    },

    async (context) => {
      const { noteId } = context.req.param();

      const storage = context.get('storage');
      const notesRepository = createNoteRepository({ storage });

      const { note } = await getRefreshedNote({ noteId, notesRepository });

      const { apiNote } = formatNoteForApi({ note });

      return context.json({ note: apiNote });
    },
  );
}

function setupGetNoteExistsRoute({ app }: { app: ServerInstance }) {
  app.get(
    '/api/notes/:noteId/exists',
    async (context) => {
      const { noteId } = context.req.param();
      const storage = context.get('storage');

      const notesRepository = createNoteRepository({ storage });

      const { noteExists } = await notesRepository.getNoteExists({ noteId });

      return context.json({ noteExists });
    },
  );
}

function setupCreateNoteRoute({ app }: { app: ServerInstance }) {
  app.post(
    '/api/notes',
    protectedRouteMiddleware,
    validateJsonBody(
      z.object({
        payload: z.string(),
        deleteAfterReading: z.boolean(),
        ttlInSeconds: z.number()
          .min(TEN_MINUTES_IN_SECONDS)
          .max(ONE_MONTH_IN_SECONDS)
          .optional(),

        encryptionAlgorithm: z.enum(encryptionAlgorithms),
        serializationFormat: z.enum(serializationFormats),

        isPublic: z.boolean().optional().default(true),
        shortSlug: shortSlugSchema,
        noteHashFragment: z.string().max(2048).regex(/^[\w:-]+$/).optional(),
      }),
    ),

    async (context, next) => {
      const config = context.get('config');
      const { payload, isPublic, ttlInSeconds } = context.req.valid('json');
      const userEmail = context.get('userEmail');
      const userUploadLimitBytes = userEmail ? config.notes.userUploadLimits[userEmail] : undefined;
      const maxEncryptedPayloadLength = userUploadLimitBytes
        ? getMaxEncryptedPayloadLengthForRawUpload({ rawUploadBytes: userUploadLimitBytes })
        : config.notes.maxEncryptedPayloadLength;

      if (payload.length > maxEncryptedPayloadLength) {
        throw createNotePayloadTooLargeError();
      }

      if (isPublic === false && !config.public.isAuthenticationRequired) {
        throw createCannotCreatePrivateNoteOnPublicInstanceError();
      }

      if (isNil(ttlInSeconds) && !config.public.isSettingNoExpirationAllowed) {
        throw createExpirationDelayRequiredError();
      }

      await next();
    },

    async (context) => {
      const { payload, ttlInSeconds, deleteAfterReading, encryptionAlgorithm, serializationFormat, isPublic, shortSlug, noteHashFragment } = context.req.valid('json');
      const storage = context.get('storage');
      const config = context.get('config');

      const notesRepository = createNoteRepository({ storage });

      const { noteId, expirationDate } = await notesRepository.saveNote({ payload, ttlInSeconds, deleteAfterReading, encryptionAlgorithm, serializationFormat, isPublic });

      let shortLinkResult: Awaited<ReturnType<typeof createNoteShortLink>> | undefined;

      if (config.public.isShortLinkEnabled) {
        try {
          shortLinkResult = await createNoteShortLink({
            noteId,
            requestedSlug: shortSlug,
            noteFragment: noteHashFragment,
            expiresAt: expirationDate,
            config,
          });
        } catch (error) {
          logger.warn({
            error: {
              name: error instanceof Error ? error.name : 'UnknownError',
              message: error instanceof Error ? error.message : String(error),
            },
            noteId,
          }, 'Unable to shorten note link with Sink, falling back to the long link');
        }
      }

      return context.json({
        noteId,
        ...(shortLinkResult ?? {}),
      });
    },
  );
}
