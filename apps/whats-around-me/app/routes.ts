import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("pages/app-shell.tsx", [
    index("pages/events.tsx"),
    route("map", "pages/map.tsx"),
    route("saved", "pages/saved.tsx"),
    route("language", "pages/set-language.ts"),
    // Any other address: a real 404 page instead of a router error.
    route("*", "pages/not-found.tsx"),
  ]),
] satisfies RouteConfig;
