import {
  convertToModelMessages,
  safeValidateUIMessages,
  type UIMessage
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { streamBusinessChat } from "@/lib/ai/generate";
import { BusinessContextSchema } from "@/lib/ai/schemas";
import { getDevContext } from "@/lib/demo-user";
import {
  createMessage,
  ensureDevUserAndWorkspace,
  getConversation,
  getCurrentBusinessContext
} from "@/lib/db/queries";
import type { JsonRecord } from "@/lib/db/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const ChatRequestSchema = z.object({
  conversationId: z.string().trim().min(1),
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

  const parsedRequest = ChatRequestSchema.safeParse(body);

  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Invalid chat request." },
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
    const { userId } = getDevContext();
    const { workspace } = await ensureDevUserAndWorkspace();
    const conversation = await getConversation(
      parsedRequest.data.conversationId,
      workspace.id
    );

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const savedContext = await getCurrentBusinessContext(workspace.id);
    const parsedContext = savedContext
      ? BusinessContextSchema.safeParse(savedContext.profileJson)
      : null;

    if (!parsedContext?.success) {
      return NextResponse.json(
        { error: "Business context is required before chatting." },
        { status: 409 }
      );
    }

    await createMessage({
      conversationId: conversation.id,
      role: "user",
      content: userText,
      metadataJson: {
        uiMessageId: lastMessage.id
      }
    });

    const modelMessages = await convertToModelMessages(uiMessages);
    const result = streamBusinessChat({
      context: parsedContext.data,
      messages: modelMessages,
      userId,
      onFinish: async ({ text, finishReason, totalUsage }) => {
        try {
          await createMessage({
            conversationId: conversation.id,
            role: "assistant",
            content: text,
            metadataJson: toJsonRecord({
              finishReason,
              usage: totalUsage
            })
          });
        } catch (error) {
          console.error("Failed to persist assistant message", error);
        }
      }
    });

    return result.toUIMessageStreamResponse({
      originalMessages: uiMessages,
      onError: (error) => {
        console.error("Chat stream failed", error);
        return "The AI Business Operator could not respond. Please try again.";
      }
    });
  } catch (error) {
    console.error("Chat route failed", error);

    return NextResponse.json(
      { error: "Chat failed. Please try again." },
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

function toJsonRecord(value: unknown): JsonRecord {
  return JSON.parse(JSON.stringify(value)) as JsonRecord;
}
