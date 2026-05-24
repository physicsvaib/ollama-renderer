import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import "./Chat.css";

interface Message {
    role: "user" | "bot" | "thinking";
    text: string;
}

const Chat: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState<string>("");

    async function sendMessage() {
        if (!input.trim()) return;

        // Add user message
        setMessages((prev) => [...prev, { role: "user", text: input }]);

        // Clear input box
        setInput("");

        const response = await fetch("http://127.0.0.1:8000/ollama/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: input }),
        });

        const reader = response.body?.getReader();
        if (!reader) return;

        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let aiMessage = "";

        // Add placeholder thinking bubble
        setMessages((prev) => [...prev, { role: "thinking", text: "" }]);

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
                if (!line.trim()) continue;
                try {
                    const data = JSON.parse(line);

                    // Update thinking bubble
                    if (data.thinking) {
                        setMessages((prev) => {
                            const updated = [...prev];
                            updated[updated.length - 1] = {
                                role: "thinking",
                                text: updated[updated.length - 1].text + " " + data.thinking,
                            };
                            return updated;
                        });
                    }

                    // Replace thinking bubble with bot response
                    if (data.response) {
                        aiMessage += data.response;
                        setMessages((prev) => {
                            const updated = [...prev];
                            updated[updated.length - 1] = {
                                role: "bot",
                                text: aiMessage,
                            };
                            return updated;
                        });
                    }
                } catch (err) {
                    console.error("Bad JSON line:", line);
                }
            }
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.ctrlKey) {
            e.preventDefault();
            sendMessage();
        }
        // Ctrl+Enter → newline
    }

    return (
        <div className="chat-container dark">
            <div className="chat-window">
                {messages.map((msg, i) => (
                    <div key={i} className={`chat-bubble ${msg.role}`}>
                        {msg.role === "bot" ? (
                            <div className="bubble-content">
                                <ReactMarkdown>{msg.text || ""}</ReactMarkdown>
                            </div>
                        ) : (
                            <div className="bubble-content">{msg.text}</div>
                        )}
                    </div>
                ))}
            </div>
            <div className="chat-input-area">
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message..."
                    rows={1}
                />
                <button onClick={sendMessage}>➤</button>
            </div>
        </div>
    );
};

export default Chat;
