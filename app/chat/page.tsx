import Link from "next/link";
import type { UIMessage } from "ai";

import { AppShell } from "@/components/app-shell";
import { ChatWindow } from "@/components/chat/chat-window";
import { BusinessContextSchema } from "@/lib/ai/schemas";
import {
  createConversation,
  ensureDevUserAndWorkspace,
  getCurrentBusinessContext,
  listConversations,
  listMessages
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const { workspace } = await ensureDevUserAndWorkspace();
  const savedContext = await getCurrentBusinessContext(workspace.id);
  const parsedProfile = savedContext
    ? BusinessContextSchema.safeParse(savedContext.profileJson)
    : null;
  const profile = parsedProfile?.success ? parsedProfile.data : null;

  if (!profile) {
    return (
      <AppShell>
        <section className="mx-auto max-w-4xl rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Chat
          </p>
          <h1 className="mt-3 text-3xl font-semibold">
            Add business context first
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-neutral-700">
            Chat responses are grounded in the saved Business Context. Complete
            onboarding before starting the operator chat.
          </p>
          <Link
            className="mt-6 inline-flex rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
            href="/onboarding"
          >
            Build My Business Context
          </Link>
        </section>
      </AppShell>
    );
  }

  const conversations = await listConversations(workspace.id);
  const conversation =
    conversations[0] ??
    (await createConversation({
      workspaceId: workspace.id,
      title: `${profile.businessName || "Business"} operator chat`
    }));
  const storedMessages = await listMessages(conversation.id);
  const initialMessages: UIMessage[] = storedMessages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      id: message.id,
      role: message.role,
      parts: [{ type: "text", text: message.content }]
    }));

  return (
    <AppShell>
      <ChatWindow
        businessName={profile.businessName || workspace.name}
        conversationId={conversation.id}
        initialMessages={initialMessages}
        summary={profile.summary}
      />
    </AppShell>
  );
}
