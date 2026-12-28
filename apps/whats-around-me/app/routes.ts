import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  // Endpoints without a page.
  route("api/auth/*", "pages/auth-api.ts"),
  route("language", "pages/set-language.ts"),
  route("log", "pages/client-error.ts"),
  route("engagement", "pages/engagement.ts"),
  route("saved/:eventId/calendar.ics", "pages/saved-calendar.ts"),
  route("birth-date", "pages/birth-date.ts"),
  route("event-contents", "pages/event-contents.ts"),
  route("find-address", "pages/find-address.ts"),
  route("event-pictures/:submissionId/:file", "pages/event-picture.ts"),
  route("source-pictures/:source/:file", "pages/source-picture.ts"),
  route("illustrations/:category/:file", "pages/illustration.ts"),

  layout("pages/app-shell.tsx", [
    index("pages/events.tsx"),
    route("map", "pages/map.tsx"),
    route("saved", "pages/saved.tsx"),
    route("sign-up", "pages/sign-up.tsx"),
    route("sign-in", "pages/sign-in.tsx"),
    route("two-factor", "pages/two-factor.tsx"),
    route("forgot-password", "pages/forgot-password.tsx"),
    route("reset-password", "pages/reset-password.tsx"),
    route("account", "pages/account.tsx"),
    route("my-events", "pages/my-events.tsx"),
    route("my-events/new", "pages/new-event.tsx"),
    route("my-events/:id", "pages/edit-event.tsx"),
    route("review", "pages/review.tsx"),
    route("admin/sources", "pages/source-monitor.tsx"),
    route("dev/mailbox", "pages/dev-mailbox.tsx"),
    // Any other address: a real 404 page instead of a router error.
    route("*", "pages/not-found.tsx"),
  ]),
] satisfies RouteConfig;
