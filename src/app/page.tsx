// src/app/page.tsx
import { ModelSelector } from "@/components/modelSelector";
import { ChatWindow }    from "@/components/chatWindow";

export default function Home() {
  return (
    <>
      <ModelSelector />
      <ChatWindow />
    </>
  );
}
