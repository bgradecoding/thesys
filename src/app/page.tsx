"use client";

import dynamic from "next/dynamic";

const C1Chat = dynamic(
  () => import("@thesysai/genui-sdk").then((mod) => mod.C1Chat),
  { ssr: false }
);

export default function Home() {
  return (
    <div id="chat-container">
      <C1Chat
        apiUrl="/api/chat"
        agentName="Dynamic UI Chat"
      />
    </div>
  );
}
