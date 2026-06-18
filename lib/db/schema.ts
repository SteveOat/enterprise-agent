import { relations } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp
} from "drizzle-orm/pg-core";

export type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

export type JsonRecord = { [key: string]: Json };

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
};

export const messageRoleEnum = pgEnum("message_role", [
  "user",
  "assistant",
  "system"
]);

export const artifactTypeEnum = pgEnum("artifact_type", [
  "weekly_plan",
  "marketing_plan",
  "sales_script",
  "sop",
  "idea_analysis",
  "business_context_report"
]);

export const taskStatusEnum = pgEnum("task_status", [
  "todo",
  "doing",
  "done",
  "archived"
]);

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high"
]);

export const taskCategoryEnum = pgEnum("task_category", [
  "sales",
  "marketing",
  "operations",
  "finance",
  "product",
  "strategy",
  "admin",
  "other"
]);

export const agentRunStatusEnum = pgEnum("agent_run_status", [
  "running",
  "completed",
  "failed"
]);

export const documentStatusEnum = pgEnum("document_status", [
  "processing",
  "ready",
  "failed"
]);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  name: text("name"),
  ...timestamps
});

export const workspaces = pgTable(
  "workspaces",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    ...timestamps
  },
  (table) => [index("workspaces_user_id_idx").on(table.userId)]
);

export const businessContexts = pgTable(
  "business_contexts",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    rawAnswersJson: jsonb("raw_answers_json").$type<JsonRecord>().notNull(),
    profileJson: jsonb("profile_json").$type<JsonRecord>().notNull(),
    summary: text("summary").notNull(),
    version: integer("version").notNull().default(1),
    ...timestamps
  },
  (table) => [
    index("business_contexts_workspace_id_idx").on(table.workspaceId),
    index("business_contexts_workspace_updated_at_idx").on(
      table.workspaceId,
      table.updatedAt
    )
  ]
);

export const conversations = pgTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    ...timestamps
  },
  (table) => [index("conversations_workspace_id_idx").on(table.workspaceId)]
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    metadataJson: jsonb("metadata_json").$type<JsonRecord>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("messages_conversation_id_idx").on(table.conversationId),
    index("messages_conversation_created_at_idx").on(
      table.conversationId,
      table.createdAt
    )
  ]
);

export const artifacts = pgTable(
  "artifacts",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    type: artifactTypeEnum("type").notNull(),
    title: text("title").notNull(),
    contentMarkdown: text("content_markdown").notNull(),
    contentJson: jsonb("content_json").$type<Json>(),
    ...timestamps
  },
  (table) => [
    index("artifacts_workspace_id_idx").on(table.workspaceId),
    index("artifacts_workspace_type_idx").on(table.workspaceId, table.type)
  ]
);

export const tasks = pgTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    artifactId: text("artifact_id").references(() => artifacts.id, {
      onDelete: "set null"
    }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: taskCategoryEnum("category").notNull(),
    status: taskStatusEnum("status").notNull().default("todo"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    ...timestamps
  },
  (table) => [
    index("tasks_workspace_id_idx").on(table.workspaceId),
    index("tasks_workspace_status_idx").on(table.workspaceId, table.status),
    index("tasks_artifact_id_idx").on(table.artifactId)
  ]
);

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    conversationId: text("conversation_id").references(() => conversations.id, {
      onDelete: "set null"
    }),
    type: text("type").notNull(),
    status: agentRunStatusEnum("status").notNull().default("running"),
    inputJson: jsonb("input_json").$type<Json>().notNull(),
    outputJson: jsonb("output_json").$type<Json>(),
    error: text("error"),
    ...timestamps
  },
  (table) => [
    index("agent_runs_workspace_id_idx").on(table.workspaceId),
    index("agent_runs_workspace_status_idx").on(table.workspaceId, table.status),
    index("agent_runs_conversation_id_idx").on(table.conversationId)
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces)
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  user: one(users, {
    fields: [workspaces.userId],
    references: [users.id]
  }),
  businessContexts: many(businessContexts),
  conversations: many(conversations),
  artifacts: many(artifacts),
  tasks: many(tasks),
  agentRuns: many(agentRuns)
}));

export const businessContextsRelations = relations(businessContexts, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [businessContexts.workspaceId],
    references: [workspaces.id]
  })
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [conversations.workspaceId],
    references: [workspaces.id]
  }),
  messages: many(messages),
  agentRuns: many(agentRuns)
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id]
  })
}));

export const artifactsRelations = relations(artifacts, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [artifacts.workspaceId],
    references: [workspaces.id]
  }),
  tasks: many(tasks)
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [tasks.workspaceId],
    references: [workspaces.id]
  }),
  artifact: one(artifacts, {
    fields: [tasks.artifactId],
    references: [artifacts.id]
  })
}));

export const agentRunsRelations = relations(agentRuns, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [agentRuns.workspaceId],
    references: [workspaces.id]
  }),
  conversation: one(conversations, {
    fields: [agentRuns.conversationId],
    references: [conversations.id]
  })
}));

export const documents = pgTable(
  "documents",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    fileType: text("file_type").notNull(),
    fileSize: integer("file_size").notNull(),
    fileUrl: text("file_url").notNull(),
    extractedText: text("extracted_text"),
    summary: text("summary"),
    status: documentStatusEnum("status").notNull().default("processing"),
    error: text("error"),
    ...timestamps
  },
  (table) => [
    index("documents_workspace_id_idx").on(table.workspaceId),
    index("documents_workspace_status_idx").on(table.workspaceId, table.status)
  ]
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    ...timestamps
  },
  (table) => [
    index("document_chunks_document_id_idx").on(table.documentId)
  ]
);

export const documentsRelations = relations(documents, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [documents.workspaceId],
    references: [workspaces.id]
  }),
  chunks: many(documentChunks)
}));

export const documentChunksRelations = relations(documentChunks, ({ one }) => ({
  document: one(documents, {
    fields: [documentChunks.documentId],
    references: [documents.id]
  })
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type BusinessContext = typeof businessContexts.$inferSelect;
export type NewBusinessContext = typeof businessContexts.$inferInsert;
export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type Artifact = typeof artifacts.$inferSelect;
export type NewArtifact = typeof artifacts.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type AgentRun = typeof agentRuns.$inferSelect;
export type NewAgentRun = typeof agentRuns.$inferInsert;
export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type DocumentChunk = typeof documentChunks.$inferSelect;
export type NewDocumentChunk = typeof documentChunks.$inferInsert;
