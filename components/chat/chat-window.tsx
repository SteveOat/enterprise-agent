"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Square, MessageSquareText } from "lucide-react";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse
} from "@/components/ai-elements/message";

export function ChatWindow({
  conversationId,
  initialMessages,
  businessName,
  summary
}: {
  conversationId: string;
  initialMessages: UIMessage[];
  businessName: string;
  summary: string;
}) {
  const [input, setInput] = useState("");
  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            conversationId,
            messages
          }
        })
      }),
    [conversationId]
  );
  const { messages, sendMessage, status, stop, error, clearError } = useChat({
    id: conversationId,
    messages: initialMessages,
    transport
  });
  const isBusy = status === "submitted" || status === "streaming";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();

    if (!text || isBusy) {
      return;
    }

    clearError();
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-3rem)] max-w-6xl flex-col gap-4">
      <header className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              AI Business Operator
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{businessName}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-600">
              Every response uses your saved Business Context.
            </p>
          </div>
          <div className="rounded-md bg-neutral-50 px-3 py-2 text-xs leading-5 text-neutral-600 sm:max-w-sm">
            {summary}
          </div>
        </div>
      </header>

      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-neutral-200 bg-white shadow-sm">
        <Conversation className="min-h-0">
          <ConversationContent className="min-h-full gap-5 p-5">
            {messages.length === 0 ? (
              <ConversationEmptyState
                description="Ask for practical strategy, marketing, sales, operations, or weekly planning help."
                icon={<MessageSquareText className="size-10" />}
                title="Start a context-aware conversation"
              />
            ) : (
              messages.map((message) => (
                <Message
                  className="max-w-[92%]"
                  from={message.role}
                  key={message.id}
                >
                  <MessageContent
                    className={
                      message.role === "user"
                        ? "bg-neutral-950 text-white"
                        : "text-neutral-900"
                    }
                  >
                    {message.parts.map((part, index) => {
                      if (part.type !== "text") {
                        return null;
                      }

                      return (
                        <MessageResponse
                          className={
                            message.role === "user"
                              ? "prose-invert"
                              : "prose-neutral"
                          }
                          key={`${message.id}-${index}`}
                        >
                          {part.text}
                        </MessageResponse>
                      );
                    })}
                  </MessageContent>
                </Message>
              ))
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {error ? (
          <div className="mx-5 mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error.message}
          </div>
        ) : null}

        <form
          className="border-t border-neutral-200 p-4"
          onSubmit={handleSubmit}
        >
          <div className="flex items-end gap-3 rounded-lg border border-neutral-300 bg-white p-2 focus-within:border-emerald-700 focus-within:ring-4 focus-within:ring-emerald-100">
            <textarea
              className="max-h-36 min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 outline-none placeholder:text-neutral-400"
              disabled={isBusy}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask for a weekly plan, sales script, marketing ideas, or a decision framework..."
              value={input}
            />
            {isBusy ? (
              <button
                className="inline-flex size-10 items-center justify-center rounded-md border border-neutral-300 text-neutral-800 transition hover:bg-neutral-50"
                onClick={stop}
                title="Stop response"
                type="button"
              >
                <Square aria-hidden="true" className="size-4" />
                <span className="sr-only">Stop response</span>
              </button>
            ) : (
              <button
                className="inline-flex size-10 items-center justify-center rounded-md bg-neutral-950 text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!input.trim()}
                title="Send message"
                type="submit"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
                <span className="sr-only">Send message</span>
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            Press Enter to send. Use Shift+Enter for a new line.
          </p>
        </form>
      </section>
    </div>
  );
}
