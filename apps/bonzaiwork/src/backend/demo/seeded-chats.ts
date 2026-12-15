import type { Backend, Message } from "../types";

/**
 * For tests: the seeded chats of a project, read from the demo itself, so no test writes out a name from
 * the demo data (the repository is public). One place for every test that needs such a chat (A3).
 */

export type SeededChat = { id: string; title: string; /** What the person asked, in order. */ asked: string[]; /** The ids of those questions, in the same order. */ questionIds: string[] };

const textOf = (message: Message) => message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");

export async function seededChats(backend: Backend, projectId: string): Promise<SeededChat[]> {
  const { items } = await backend.chats.list(projectId, null);
  return Promise.all(
    items.map(async (chat) => {
      const questions = (await backend.chats.messages(projectId, chat.id)).filter((message) => message.role === "user");
      return { id: chat.id, title: chat.title, asked: questions.map(textOf), questionIds: questions.map((message) => message.id) };
    }),
  );
}

/** A seeded chat with two questions or more: `/delen` offers a topic per question, an undo can hide a turn. */
export async function chatWithTwoQuestions(backend: Backend, projectId: string): Promise<SeededChat> {
  const chat = (await seededChats(backend, projectId)).find((entry) => entry.asked.length >= 2);
  if (!chat) throw new Error("geen chat met twee vragen in de demo");
  return chat;
}
