import { DevvitRouteDefinition } from "devvit-routes-helper";
import { triggerRoutes } from "../triggers";
import { taskRoutes } from "../tasks";

export const routes: DevvitRouteDefinition = [
    ...triggerRoutes,
    ...taskRoutes,
];
