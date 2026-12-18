import { Context } from "hono";
import { handleAppInstallorUpgrade, queueAdhocTask } from "../core";

export const onAppUpgrade = async (context: Context) => {
    await handleAppInstallorUpgrade();
    await queueAdhocTask();

    return context.json({ message: "app upgraded" }, 200);
};
