import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("pages/app-shell.tsx", [
    index("pages/events.tsx"),
    route("map", "pages/map.tsx"),
    route("saved", "pages/saved.tsx"),
  ]),
] satisfies RouteConfig;
