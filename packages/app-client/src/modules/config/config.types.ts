export type Config = {
  baseApiUrl: string;
  documentationBaseUrl: string;
  isAuthenticationRequired: boolean;
  cipherdropVersion: string;
  defaultDeleteNoteAfterReading: boolean;
  defaultNoteTtlSeconds: number;
  isSettingNoExpirationAllowed: boolean;
  defaultNoteNoExpiration: boolean;
  viewNotePathPrefix: string;
  isShortLinkEnabled: boolean;
  shortLinkBaseUrl: string;
  shortLinkDefaultSlugLength: number;
};
