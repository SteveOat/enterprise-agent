import "server-only";

import { spawn } from "node:child_process";
import path from "node:path";

export type OpenManusCommand = "chat" | "verify" | "roles" | "status";

export type OpenManusTraceStep = {
  nodeId: string;
  label: string;
  status: "completed" | "skipped" | "blocked" | "failed";
  detail?: string;
  startedAt?: string;
  completedAt?: string;
};

export type OpenManusChatResult = {
  answer: string;
  graph: {
    role: string;
    agentProfile: Record<string, unknown>;
    policyDecision: "allowed" | "denied";
    chunks: Array<{
      chunkId: string;
      title: string;
      category: string;
      content: string;
    }>;
    systemPrompt: string;
    trace: OpenManusTraceStep[];
  };
};

export async function runOpenManusPrivateAi<T>(
  command: OpenManusCommand,
  payload: unknown = {},
  timeoutMs = 90000
): Promise<T> {
  const python = process.env.PYTHON_BIN || process.env.PYTHON || "python";
  const openManusRoot = path.join(/*turbopackIgnore: true*/ process.cwd(), "openmanus");
  const scriptPath = path.join(openManusRoot, "private_ai_cli.py");

  return new Promise((resolve, reject) => {
    const child = spawn(python, [scriptPath, command], {
      cwd: openManusRoot,
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"]
    });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("OpenManus private AI command timed out."));
    }, timeoutMs);
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);

      if (code !== 0) {
        reject(new Error(extractPythonError(stderr) || "OpenManus private AI failed."));
        return;
      }

      try {
        resolve(JSON.parse(stdout) as T);
      } catch {
        reject(new Error("OpenManus private AI returned invalid JSON."));
      }
    });

    child.stdin.end(JSON.stringify(payload ?? {}));
  });
}

function extractPythonError(stderr: string): string {
  const trimmed = stderr.trim();

  if (!trimmed) {
    return "";
  }

  try {
    const parsed = JSON.parse(trimmed) as { error?: string };

    return parsed.error || trimmed;
  } catch {
    return trimmed;
  }
}
