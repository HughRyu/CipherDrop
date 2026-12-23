import { createNote, filesToNoteAssets } from '@cipherdrop/lib';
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
  let shortLink: string | undefined;
  let shortSlug: string | undefined;
  let shortLinkRequestedSlugUnavailable = false;
  const { shortSlug: requestedShortSlug, ...noteArgs } = args;

  const createdNote = await createNote({
    ...noteArgs,
    storeNote: async (params) => {
      const result = await storeNote({ ...params, shortSlug: requestedShortSlug });
      shortLink = result.shortLink;
      shortSlug = result.shortSlug;
      shortLinkRequestedSlugUnavailable = result.shortLinkRequestedSlugUnavailable ?? false;

      return { noteId: result.noteId };
    },
    clientBaseUrl: window.location.origin,
    assets: [
      ...await filesToNoteAssets({ files: args.fileAssets }),
    ],
  });

  return {
    ...createdNote,
    noteUrl: buildShortNoteUrl({ noteUrl: createdNote.noteUrl, shortLink }),
    shortSlug,
    shortLinkRequestedSlugUnavailable,
  };
}
