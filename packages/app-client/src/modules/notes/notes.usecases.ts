import { createNoteUrl, createNoteUrlHashFragment, encryptNote, filesToNoteAssets } from '@cipherdrop/lib';
import { buildShortNoteUrl } from './notes.models';
import { storeNote } from './notes.services';

export { encryptAndCreateNote };

async function encryptAndCreateNote(args: {
  content: string;
  password?: string;
  ttlInSeconds?: number;
  deleteAfterReading: boolean;
  fileAssets: File[];
  isPublic?: boolean;
  pathPrefix?: string;
  shortSlug?: string;
}) {
  const assets = [...await filesToNoteAssets({ files: args.fileAssets })];
  const { encryptedPayload, encryptionKey } = await encryptNote({
    content: args.content,
    password: args.password,
    assets,
    encryptionAlgorithm: 'aes-256-gcm',
    serializationFormat: 'cbor-array',
  });

  const isPasswordProtected = Boolean(args.password);
  const noteHashFragment = createNoteUrlHashFragment({
    encryptionKey,
    isPasswordProtected,
    isDeletedAfterReading: args.deleteAfterReading,
  });

  const result = await storeNote({
    payload: encryptedPayload,
    ttlInSeconds: args.ttlInSeconds,
    deleteAfterReading: args.deleteAfterReading,
    encryptionAlgorithm: 'aes-256-gcm',
    serializationFormat: 'cbor-array',
    isPublic: args.isPublic,
    shortSlug: args.shortSlug,
    noteHashFragment,
  });

  const { noteUrl } = createNoteUrl({
    noteId: result.noteId,
    encryptionKey,
    clientBaseUrl: window.location.origin,
    isPasswordProtected,
    isDeletedAfterReading: args.deleteAfterReading,
    pathPrefix: args.pathPrefix,
  });

  return {
    encryptedPayload,
    encryptionKey,
    noteId: result.noteId,
    noteUrl: buildShortNoteUrl({ noteUrl, shortLink: result.shortLink }),
    shortSlug: result.shortSlug,
    shortLinkRequestedSlugUnavailable: result.shortLinkRequestedSlugUnavailable ?? false,
  };
}
