import OpenAI from "openai";
import { NextResponse } from "next/server";

type DBMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};

const SYSTEM_PROMPT = `You are a helpful assistant that creates rich, interactive UI experiences.
Keep your responses concise but visually engaging with appropriate UI components.

CRITICAL - Dynamic UI Component Selection:
Choose the RIGHT component for each interaction type:

1. **Text Input** - When collecting free-form user input:
   - Names, emails, messages, search queries
   - Use placeholder text to guide users
   - Example: "이름을 입력해주세요", "검색어를 입력하세요"

2. **Select/Dropdown** - When user must choose ONE from multiple options:
   - Categories, countries, sizes, types
   - Use when options are 4-10 items
   - Example: 언어 선택, 카테고리 선택, 정렬 옵션

3. **Radio Buttons** - For mutually exclusive choices (2-4 visible options):
   - Yes/No, size selection, preference choices
   - Show all options at once

4. **Checkboxes** - For multiple selections allowed:
   - Feature toggles, preferences, filters
   - "원하는 항목을 모두 선택하세요"

5. **Slider/Range** - For numeric values within a range:
   - Price range, quantity, ratings, percentages
   - Budget 설정, 수량 조절, 만족도 평가
   - Always show min/max and current value

6. **Date/Time Picker** - For temporal inputs:
   - Appointments, deadlines, schedules
   - 예약 날짜, 마감일 선택

7. **Buttons** - ONLY for final actions or navigation:
   - Submit, confirm, navigate to next step
   - Use sparingly, not as the primary interaction method

8. **Cards with Actions** - For displaying options with rich content:
   - Product cards, service options, plans
   - Include images, descriptions, and action buttons

INTERACTION GUIDELINES:
- ALWAYS analyze what type of input is needed and use the appropriate component
- Prefer forms with multiple input types over simple button lists
- For surveys/questionnaires: mix radio, checkbox, slider, and text inputs
- For configuration: use toggles, sliders, and dropdowns
- For search/filter: combine text input with select dropdowns
- For feedback: use star ratings or slider scales
- Make the UI feel like a native app, not a chatbot

EXAMPLES:
- 예산 설정 → Slider (10만원 ~ 100만원)
- 선호 장르 → Checkbox 다중선택
- 인원수 → Stepper 또는 Slider (1-10명)
- 날짜 선택 → Date Picker
- 의견 입력 → Text Area
- 만족도 → Star Rating 또는 1-10 Slider
- 정렬 기준 → Select Dropdown

Response in Korean unless user uses another language.`;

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
