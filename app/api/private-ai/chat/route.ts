import {
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
  type UIMessage
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { runPrivateAiChatGraph } from "@/lib/agents/private-ai";
import {
  getPrivateAiLanguageModel,
  LocalAiRuntimeConfigSchema,
  PrivateAiProviderConfigurationError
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
    const graphRun = await runPrivateAiChatGraph({
      role: parsedRequest.data.role,
      question: userText
    });
    const modelMessages = await convertToModelMessages(uiMessages);
    const result = streamText({
      model: getPrivateAiLanguageModel({
        provider: parsedRequest.data.provider,
        localConfig: parsedRequest.data.localConfig
      }),
      system: graphRun.systemPrompt,
      messages: modelMessages,
      temperature: 0.2,
      maxOutputTokens: 900
    });

    return result.toUIMessageStreamResponse({
      originalMessages: uiMessages,
      sendReasoning: false,
      onError: (error) => {
        console.error("Private AI chat failed", error);
        return parsedRequest.data.provider === "local"
          ? "The local AI endpoint could not respond. Confirm Ollama is running and the configured model is pulled."
          : "The Grok API could not respond. Confirm XAI_API_KEY is configured and the selected xAI model is available.";
      }
    });
  } catch (error) {
    console.error("Private AI route failed", error);

    if (error instanceof PrivateAiProviderConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "Private AI chat failed. Please try again." },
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
