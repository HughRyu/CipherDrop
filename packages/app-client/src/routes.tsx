import { A, type RouteDefinition } from '@solidjs/router';
import { LoginPage } from './modules/auth/pages/login.page';
import { getConfig } from './modules/config/config.provider';
import { NOTE_ID_REGEX } from './modules/notes/notes.constants';
import { buildViewNotePagePath } from './modules/notes/notes.models';
import { CreateNotePage } from './modules/notes/pages/create-note.page';
import { ViewNotePage } from './modules/notes/pages/view-note.page';
import { Button } from './modules/ui/components/button';
import { AppLayout } from './modules/ui/layouts/app.layout';

export function getRoutes(): RouteDefinition[] {
  const config = getConfig();
  const viewNotePath = buildViewNotePagePath({ prefix: config.viewNotePathPrefix });

  return [
    {
      path: '/',
      component: AppLayout,
      children: [

        {
          path: '/',
          component: CreateNotePage,
        },
        {
          path: viewNotePath,
          component: ViewNotePage,
          matchFilters: {
            noteId: NOTE_ID_REGEX,
          },
        },
        {
          path: '*404',
          component: () => (
            <div class="page-reveal mx-auto mt-12 flex max-w-[480px] flex-col items-center px-6 text-center">
              <div class="font-serif text-[88px] italic leading-none text-brand/70">404</div>
              <h1 class="mt-3 text-[28px] font-extrabold tracking-[-0.04em] text-foreground">Page Not Found</h1>
              <p class="mt-3 text-[14px] leading-6 text-muted-foreground">The page you are looking for does not exist.</p>
              <p class="text-[14px] leading-6 text-muted-foreground">Please check the URL and try again.</p>
              <Button as={A} href="/" class="mt-6" variant="default">
                <div class="i-tabler-arrow-left mr-2"></div>
                Go back home
              </Button>
            </div>
          ),
        },
      ],
    },
    {
      path: '/login',
      component: LoginPage,
    },
  ];
}
