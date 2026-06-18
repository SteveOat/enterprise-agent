import { randomUUID } from "node:crypto";

import { and, desc, eq } from "drizzle-orm";

import { getDevContext } from "@/lib/demo-user";

import { db } from "./index";
import {
  agentRuns,
  artifacts,
  businessContexts,
  conversations,
  documents,
  messages,
  tasks,
  users,
  workspaces,
  type AgentRun,
  type Artifact,
  type BusinessContext,
  type Conversation,
  type Document,
  type Json,
  type JsonRecord,
  type Message,
  type Task,
  type User,
  type Workspace
} from "./schema";

export type ArtifactType = (typeof artifacts.$inferInsert)["type"];
export type MessageRole = (typeof messages.$inferInsert)["role"];
export type TaskCategory = (typeof tasks.$inferInsert)["category"];
export type TaskPriority = (typeof tasks.$inferInsert)["priority"];
export type TaskStatus = (typeof tasks.$inferInsert)["status"];
export type AgentRunStatus = (typeof agentRuns.$inferInsert)["status"];

type DevWorkspaceOptions = {
  email?: string | null;
  name?: string | null;
  workspaceName?: string;
};

export async function ensureDevUserAndWorkspace(
  options: DevWorkspaceOptions = {}
): Promise<{ user: User; workspace: Workspace }> {
  const { userId, workspaceId } = getDevContext();
  const now = new Date();
  const userUpdate: Partial<typeof users.$inferInsert> = {
    updatedAt: now
  };
  const workspaceUpdate: Partial<typeof workspaces.$inferInsert> = {
    userId,
    updatedAt: now
  };

  if ("email" in options) {
    userUpdate.email = options.email ?? null;
  }

  if ("name" in options) {
    userUpdate.name = options.name ?? null;
  }

  if (options.workspaceName) {
    workspaceUpdate.name = options.workspaceName;
  }

  const [user] = await db
    .insert(users)
    .values({
      id: userId,
      email: options.email ?? null,
      name: options.name ?? null,
      createdAt: now,
      updatedAt: now
    })
    .onConflictDoUpdate({
      target: users.id,
      set: userUpdate
    })
    .returning();

  const [workspace] = await db
    .insert(workspaces)
    .values({
      id: workspaceId,
      userId,
      name: options.workspaceName ?? "Dev Workspace",
      createdAt: now,
      updatedAt: now
    })
    .onConflictDoUpdate({
      target: workspaces.id,
      set: workspaceUpdate
    })
    .returning();

  return { user, workspace };
}

export async function getWorkspaceById(
  workspaceId = getDevContext().workspaceId
): Promise<Workspace | null> {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  return workspace ?? null;
}

export async function getCurrentBusinessContext(
  workspaceId = getDevContext().workspaceId
): Promise<BusinessContext | null> {
  const [context] = await db
    .select()
    .from(businessContexts)
    .where(eq(businessContexts.workspaceId, workspaceId))
    .orderBy(desc(businessContexts.version), desc(businessContexts.updatedAt))
    .limit(1);

  return context ?? null;
}

export type SaveBusinessContextInput = {
  workspaceId?: string;
  rawAnswersJson: JsonRecord;
  profileJson: JsonRecord;
  summary: string;
};

export async function saveBusinessContext(
  input: SaveBusinessContextInput
): Promise<BusinessContext> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;
  const existing = await getCurrentBusinessContext(workspaceId);
  const now = new Date();

  if (existing) {
    const [updated] = await db
      .update(businessContexts)
      .set({
        rawAnswersJson: input.rawAnswersJson,
        profileJson: input.profileJson,
        summary: input.summary,
        version: existing.version + 1,
        updatedAt: now
      })
      .where(eq(businessContexts.id, existing.id))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(businessContexts)
    .values({
      id: randomUUID(),
      workspaceId,
      rawAnswersJson: input.rawAnswersJson,
      profileJson: input.profileJson,
      summary: input.summary,
      version: 1,
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return created;
}

export async function updateBusinessContextProfile(input: {
  id: string;
  profileJson: JsonRecord;
  summary: string;
}): Promise<BusinessContext> {
  const existing = await getBusinessContextById(input.id);

  if (!existing) {
    throw new Error("Business context not found.");
  }

  const [updated] = await db
    .update(businessContexts)
    .set({
      profileJson: input.profileJson,
      summary: input.summary,
      version: existing.version + 1,
      updatedAt: new Date()
    })
    .where(eq(businessContexts.id, input.id))
    .returning();

  return updated;
}

export async function getBusinessContextById(
  id: string
): Promise<BusinessContext | null> {
  const [context] = await db
    .select()
    .from(businessContexts)
    .where(eq(businessContexts.id, id))
    .limit(1);

  return context ?? null;
}

export async function createConversation(input: {
  workspaceId?: string;
  title?: string;
} = {}): Promise<Conversation> {
  const now = new Date();
  const [conversation] = await db
    .insert(conversations)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId ?? getDevContext().workspaceId,
      title: input.title ?? "New conversation",
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return conversation;
}

export async function listConversations(
  workspaceId = getDevContext().workspaceId
): Promise<Conversation[]> {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.workspaceId, workspaceId))
    .orderBy(desc(conversations.updatedAt));
}

export async function getConversation(
  id: string,
  workspaceId = getDevContext().workspaceId
): Promise<Conversation | null> {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(
      and(eq(conversations.id, id), eq(conversations.workspaceId, workspaceId))
    )
    .limit(1);

  return conversation ?? null;
}

export async function createMessage(input: {
  conversationId: string;
  role: MessageRole;
  content: string;
  metadataJson?: JsonRecord | null;
}): Promise<Message> {
  const [message] = await db
    .insert(messages)
    .values({
      id: randomUUID(),
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      metadataJson: input.metadataJson ?? null,
      createdAt: new Date()
    })
    .returning();

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, input.conversationId));

  return message;
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  return db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(messages.createdAt);
}

export async function createArtifact(input: {
  workspaceId?: string;
  type: ArtifactType;
  title: string;
  contentMarkdown: string;
  contentJson?: Json | null;
}): Promise<Artifact> {
  const now = new Date();
  const [artifact] = await db
    .insert(artifacts)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId ?? getDevContext().workspaceId,
      type: input.type,
      title: input.title,
      contentMarkdown: input.contentMarkdown,
      contentJson: input.contentJson ?? null,
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return artifact;
}

export async function listArtifacts(input: {
  workspaceId?: string;
  type?: ArtifactType;
} = {}): Promise<Artifact[]> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;

  return db
    .select()
    .from(artifacts)
    .where(
      input.type
        ? and(eq(artifacts.workspaceId, workspaceId), eq(artifacts.type, input.type))
        : eq(artifacts.workspaceId, workspaceId)
    )
    .orderBy(desc(artifacts.createdAt));
}

export async function getArtifact(
  id: string,
  workspaceId = getDevContext().workspaceId
): Promise<Artifact | null> {
  const [artifact] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.id, id), eq(artifacts.workspaceId, workspaceId)))
    .limit(1);

  return artifact ?? null;
}

export async function createTask(input: {
  workspaceId?: string;
  artifactId?: string | null;
  title: string;
  description: string;
  category: TaskCategory;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date | null;
}): Promise<Task> {
  const now = new Date();
  const [task] = await db
    .insert(tasks)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId ?? getDevContext().workspaceId,
      artifactId: input.artifactId ?? null,
      title: input.title,
      description: input.description,
      category: input.category,
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      dueDate: input.dueDate ?? null,
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return task;
}

export async function listTasks(input: {
  workspaceId?: string;
  status?: TaskStatus;
} = {}): Promise<Task[]> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;

  return db
    .select()
    .from(tasks)
    .where(
      input.status
        ? and(eq(tasks.workspaceId, workspaceId), eq(tasks.status, input.status))
        : eq(tasks.workspaceId, workspaceId)
    )
    .orderBy(desc(tasks.createdAt));
}

export async function updateTaskStatus(input: {
  id: string;
  status: TaskStatus;
  workspaceId?: string;
}): Promise<Task | null> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;
  const [task] = await db
    .update(tasks)
    .set({
      status: input.status,
      updatedAt: new Date()
    })
    .where(and(eq(tasks.id, input.id), eq(tasks.workspaceId, workspaceId)))
    .returning();

  return task ?? null;
}

export async function createAgentRun(input: {
  workspaceId?: string;
  conversationId?: string | null;
  type: string;
  inputJson: Json;
}): Promise<AgentRun> {
  const now = new Date();
  const [agentRun] = await db
    .insert(agentRuns)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId ?? getDevContext().workspaceId,
      conversationId: input.conversationId ?? null,
      type: input.type,
      status: "running",
      inputJson: input.inputJson,
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return agentRun;
}

export async function completeAgentRun(input: {
  id: string;
  outputJson: Json;
}): Promise<AgentRun | null> {
  const [agentRun] = await db
    .update(agentRuns)
    .set({
      status: "completed",
      outputJson: input.outputJson,
      error: null,
      updatedAt: new Date()
    })
    .where(eq(agentRuns.id, input.id))
    .returning();

  return agentRun ?? null;
}

export async function failAgentRun(input: {
  id: string;
  error: string;
  outputJson?: Json | null;
}): Promise<AgentRun | null> {
  const [agentRun] = await db
    .update(agentRuns)
    .set({
      status: "failed",
      outputJson: input.outputJson ?? null,
      error: input.error,
      updatedAt: new Date()
    })
    .where(eq(agentRuns.id, input.id))
    .returning();

  return agentRun ?? null;
}

export type DocumentStatus = (typeof documents.$inferInsert)["status"];

export async function createDocument(input: {
  workspaceId?: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
}): Promise<Document> {
  const now = new Date();
  const [document] = await db
    .insert(documents)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId ?? getDevContext().workspaceId,
      fileName: input.fileName,
      fileType: input.fileType,
      fileSize: input.fileSize,
      fileUrl: input.fileUrl,
      status: "processing",
      createdAt: now,
      updatedAt: now
    })
    .returning();

  return document;
}

export async function listDocuments(input: {
  workspaceId?: string;
  status?: DocumentStatus;
} = {}): Promise<Document[]> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;

  return db
    .select()
    .from(documents)
    .where(
      input.status
        ? and(eq(documents.workspaceId, workspaceId), eq(documents.status, input.status))
        : eq(documents.workspaceId, workspaceId)
    )
    .orderBy(desc(documents.createdAt));
}

export async function getDocument(
  id: string,
  workspaceId = getDevContext().workspaceId
): Promise<Document | null> {
  const [document] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.workspaceId, workspaceId)))
    .limit(1);

  return document ?? null;
}

export async function updateDocumentStatus(input: {
  id: string;
  status: DocumentStatus;
  extractedText?: string;
  summary?: string;
  error?: string;
  workspaceId?: string;
}): Promise<Document | null> {
  const workspaceId = input.workspaceId ?? getDevContext().workspaceId;
  const updateData: Partial<Document> = {
    status: input.status,
    updatedAt: new Date()
  };

  if (input.extractedText !== undefined) {
    updateData.extractedText = input.extractedText;
  }
  if (input.summary !== undefined) {
    updateData.summary = input.summary;
  }
  if (input.error !== undefined) {
    updateData.error = input.error;
  }

  const [document] = await db
    .update(documents)
    .set(updateData)
    .where(and(eq(documents.id, input.id), eq(documents.workspaceId, workspaceId)))
    .returning();

  return document ?? null;
}

export async function deleteDocument(
  id: string,
  workspaceId = getDevContext().workspaceId
): Promise<Document | null> {
  const [document] = await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.workspaceId, workspaceId)))
    .returning();

  return document ?? null;
}
