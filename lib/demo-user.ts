import { z } from "zod";

const DevContextSchema = z.object({
  DEV_USER_ID: z.string().trim().min(1).default("dev-user"),
  DEV_WORKSPACE_ID: z.string().trim().min(1).default("dev-workspace")
});

export type DevContext = {
  userId: string;
  workspaceId: string;
};

export function getDevContext(env: NodeJS.ProcessEnv = process.env): DevContext {
  const parsed = DevContextSchema.parse({
    DEV_USER_ID: env.DEV_USER_ID,
    DEV_WORKSPACE_ID: env.DEV_WORKSPACE_ID
  });

  return {
    userId: parsed.DEV_USER_ID,
    workspaceId: parsed.DEV_WORKSPACE_ID
  };
}
