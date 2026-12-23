import { apiClient } from '../shared/http/http-client';

export { fetchNoteById, fetchNoteExists, storeNote };

async function storeNote({
  payload,
  ttlInSeconds,
  deleteAfterReading,
  encryptionAlgorithm,
  serializationFormat,
  isPublic,
  shortSlug,
  noteHashFragment,
}: {
  payload: string;
  ttlInSeconds?: number;
  deleteAfterReading: boolean;
  encryptionAlgorithm: string;
  serializationFormat: string;
  isPublic?: boolean;
  shortSlug?: string;
  noteHashFragment?: string;
}) {
  const { noteId, shortLink, shortSlug: createdShortSlug, shortLinkRequestedSlugUnavailable } = await apiClient<{
    noteId: string;
    shortLink?: string;
    shortSlug?: string;
    shortLinkRequestedSlugUnavailable?: boolean;
  }>({
    path: '/api/notes',
    method: 'POST',
    body: {
      payload,
      ttlInSeconds,
      deleteAfterReading,
      serializationFormat,
      encryptionAlgorithm,
      isPublic,
      ...(shortSlug ? { shortSlug } : {}),
      ...(noteHashFragment ? { noteHashFragment } : {}),
    },
  });

  return {
    noteId,
    ...(shortLink
      ? {
          shortLink,
          shortSlug: createdShortSlug,
          shortLinkRequestedSlugUnavailable: Boolean(shortLinkRequestedSlugUnavailable),
        }
      : {}),
  };
}

async function fetchNoteById({ noteId }: { noteId: string }) {
  const { note } = await apiClient<{ note: {
    payload: string;
    isPasswordProtected: boolean;
    assets: string[];
    serializationFormat: string;
    encryptionAlgorithm: string;
  }; }>({
    path: `/api/notes/${noteId}`,
    method: 'GET',
  });

  return { note };
}

async function fetchNoteExists({ noteId }: { noteId: string }) {
  const { noteExists } = await apiClient<{ noteExists: boolean }>({
    method: 'GET',
    path: `/api/notes/${noteId}/exists`,
  });

  return { noteExists };
}
