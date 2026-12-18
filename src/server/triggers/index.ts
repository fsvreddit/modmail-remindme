import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { Endpoint } from "../core";
import { onAppUpgrade } from "./onAppUpgrade.js";
import { onModmailReceive } from "./onModmailReceive.js";
import { onAppInstall } from "./onAppInstall";

export const triggerRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppInstall",
        path: Endpoint.AppInstall,
        handler: onAppInstall,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppUpgrade",
        path: Endpoint.AppUpgrade,
        handler: onAppUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onModMail",
        path: Endpoint.ModmailReceive,
        handler: onModmailReceive,
    },
];
