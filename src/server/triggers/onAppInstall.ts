import { Context } from "hono";
import { handleAppInstallorUpgrade } from "../core";

export const onAppInstall = async (context: Context) => {
    await handleAppInstallorUpgrade();

    return context.json({ message: "app installed" }, 200);
};
