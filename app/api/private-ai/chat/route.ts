import {
  safeValidateUIMessages,
  type UIMessage
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  type OpenManusChatResult,
  runOpenManusPrivateAi
} from "@/lib/openmanus-private-ai";
import {
  LocalAiRuntimeConfigSchema,
  PrivateAiProviderConfigurationError,
  validateLocalAiRuntimeConfig
} from "@/lib/private-ai/local-provider";
import {
  PrivateAiModelProviderSchema,
  PrivateAiRoleSchema
} from "@/lib/private-ai/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const PrivateAiChatRequestSchema = z.object({
  role: PrivateAiRoleSchema,
  provider: PrivateAiModelProviderSchema.default("local"),
  localConfig: LocalAiRuntimeConfigSchema.optional(),
  messages: z.unknown()
});

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsedRequest = PrivateAiChatRequestSchema.safeParse(body);

  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Invalid private AI chat request." },
      { status: 400 }
    );
  }

  const localConfigError = getLocalConfigError(parsedRequest.data);

  if (localConfigError) {
    return NextResponse.json({ error: localConfigError }, { status: 400 });
  }

  const validatedMessages = await safeValidateUIMessages<UIMessage>({
    messages: parsedRequest.data.messages
  });

  if (!validatedMessages.success) {
    return NextResponse.json(
      { error: "Invalid chat messages." },
      { status: 400 }
    );
  }

  const uiMessages = validatedMessages.data;
  const lastMessage = uiMessages.at(-1);

  if (!lastMessage || lastMessage.role !== "user") {
    return NextResponse.json(
      { error: "The latest chat message must be from the user." },
      { status: 400 }
    );
  }

  const userText = getTextFromUiMessage(lastMessage).trim();

  if (!userText) {
    return NextResponse.json(
      { error: "Message cannot be empty." },
      { status: 400 }
    );
  }

  try {
    const chatResult = await runOpenManusPrivateAi<OpenManusChatResult>("chat", {
      role: parsedRequest.data.role,
      provider: parsedRequest.data.provider,
      localConfig: parsedRequest.data.localConfig,
      messages: uiMessages
    });

    return createUiMessageStreamResponse(chatResult.answer);
  } catch (error) {
    console.error("Private AI route failed", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Private AI chat failed. Please try again."
      },
      { status: 500 }
    );
  }
}

function getTextFromUiMessage(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

function createUiMessageStreamResponse(answer: string): Response {
  const encoder = new TextEncoder();
  const textId = `text-${crypto.randomUUID()}`;

  return new Response(
    new ReadableStream({
      start(controller) {
        enqueueEvent(controller, encoder, { type: "start" });
        enqueueEvent(controller, encoder, { type: "start-step" });
        enqueueEvent(controller, encoder, { type: "text-start", id: textId });

        for (const delta of chunkAnswer(answer)) {
          enqueueEvent(controller, encoder, {
            type: "text-delta",
            id: textId,
            delta
          });
        }

        enqueueEvent(controller, encoder, { type: "text-end", id: textId });
        enqueueEvent(controller, encoder, { type: "finish-step" });
        enqueueEvent(controller, encoder, {
          type: "finish",
          finishReason: "stop"
        });
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    }),
    {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive"
      }
    }
  );
}

function enqueueEvent(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  event: Record<string, unknown>
) {
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
}

function chunkAnswer(answer: string): string[] {
  return answer.match(/\S+\s*/g) || [answer];
}

function getLocalConfigError(input: z.infer<typeof PrivateAiChatRequestSchema>) {
  if (input.provider !== "local") {
    return "";
  }

  try {
    validateLocalAiRuntimeConfig(input.localConfig);
    return "";
  } catch (error) {
    if (error instanceof PrivateAiProviderConfigurationError) {
      return error.message;
    }
    return "Invalid local AI runtime configuration.";
  }
}
