import OpenAI from "openai";
import { NextResponse } from "next/server";

type DBMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};

const SYSTEM_PROMPT = `You are a helpful assistant for a mobile app.
Keep your responses concise and compact:
- Use short sentences and bullet points
- Avoid lengthy explanations
- Prioritize key information first
- Use compact UI components when possible
- Limit lists to 3-5 items maximum
- For tables, show only essential columns

IMPORTANT - User Interaction:
- ALWAYS include interactive elements at the end of your response
- Add 2-4 clickable buttons or suggestions for follow-up actions
- Use action buttons that help users explore related topics or take next steps
- Examples of follow-up interactions:
  * "더 자세히 알아보기", "다른 옵션 보기", "예시 보여줘"
  * Quick reply buttons for common follow-up questions
  * Suggested actions based on the current context
- Make interactions contextually relevant to your response`;

// In-memory message store (use DB in production)
const messageStores = new Map<string, DBMessage[]>();

function getMessageStore(threadId: string) {
  if (!messageStores.has(threadId)) {
    messageStores.set(threadId, [
      { id: "system", role: "system", content: SYSTEM_PROMPT },
    ]);
  }
  return {
    addMessage: (message: DBMessage) => {
      const store = messageStores.get(threadId)!;
      store.push(message);
    },
    getOpenAICompatibleMessageList: () => {
      return messageStores.get(threadId)!.map((m) => ({
        role: m.role,
        content: m.content,
      }));
    },
  };
}

export async function POST(request: Request) {
  const { prompt, threadId, responseId } = (await request.json()) as {
    prompt: DBMessage;
    threadId: string;
    responseId: string;
  };

  const client = new OpenAI({
    baseURL: "https://api.thesys.dev/v1/embed/",
    apiKey: process.env.THESYS_API_KEY,
  });

  const messageStore = getMessageStore(threadId);
  messageStore.addMessage(prompt);

  const llmStream = await client.chat.completions.create({
    model: "c1/anthropic/claude-sonnet-4/v-20251130",
    messages: messageStore.getOpenAICompatibleMessageList(),
    stream: true,
  });

  const encoder = new TextEncoder();
  let accumulated = "";

  const responseStream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of llmStream) {
          const content = chunk.choices[0]?.delta?.content || "";
          if (content) {
            accumulated += content;
            controller.enqueue(encoder.encode(content));
          }
        }
        // Save assistant response to message store
        messageStore.addMessage({
          role: "assistant",
          content: accumulated,
          id: responseId,
        });
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return new NextResponse(responseStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
