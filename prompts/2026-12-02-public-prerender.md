# Prerender the public Bright Boost site

**Request.** Make every public content route readable without JavaScript. Keep the existing English URLs and add Spanish URLs under `/es/`. Generate localized page metadata, alternates, the sitemap and the existing homepage Organization record with the owner-confirmed parent nonprofit status. Serve a separate noindex shell for the app and return HTTP 404 for unknown public paths.

**Scope.** One PR in the existing Vite, React Router and nginx stack. Build on Node 20 Alpine. Verify the static responses, login, lint, typecheck and existing tests.
