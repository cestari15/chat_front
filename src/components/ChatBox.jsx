import React, { useState, useEffect } from "react";
import axios from "axios";

export default function ChatBox({ userId, conversationId, onNewMessage }) {
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        setMessages([]);
    }, [conversationId]);

   const sendMessage = async () => {
    if (!input || !userId || !conversationId || isLoading) return;

    const userMessage = input;
    
    // LOG PARA DEBUG
    console.log("Enviando mensagem:");
    console.log("userId:", userId);
    console.log("conversationId:", conversationId);
   console.log("userMessage:", userMessage);

    setInput("");
    setIsLoading(true);
    setMessages(prev => [...prev, { sender: "user", content: userMessage }]);

    try {
        const res = await axios.post(`http://127.0.0.1:8000/message`, {
            user_id: userId,
            conversation_id: conversationId,
            message: userMessage
        });
        setMessages(prev => [...prev, { sender: "ai", content: res.data.response }]);
        onNewMessage();
    } catch (err) {
        console.error("Erro ao enviar mensagem:", err);
        setError("Erro ao enviar mensagem. Verifique a consola ou o backend.");
        setMessages(prev => prev.filter(m => m.content !== userMessage));
    } finally {
        setIsLoading(false);
    }
};

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-xl p-4">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">Conversa: {conversationId}</h2>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {messages.length === 0 && !isLoading ? (
                    <div className="text-center text-gray-500 pt-10">
                        Inicie a conversa para ativar a memória.
                    </div>
                ) : (
                    messages.map((m, i) => (
                        <div key={i} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-xl shadow-md ${m.sender === "user"
                                    ? "bg-indigo-500 text-white rounded-br-none"
                                    : "bg-gray-100 text-gray-800 rounded-tl-none"
                                }`}>
                                <p className="font-medium text-sm">{m.content}</p>
                            </div>
                        </div>
                    ))
                )}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="max-w-xs p-3 rounded-xl bg-gray-100 text-gray-500 rounded-tl-none animate-pulse">
                            Digitando...
                        </div>
                    </div>
                )}
                {error && <div className="text-red-500 text-center mt-4">{error}</div>}
            </div>

            <div className="mt-4 flex items-center space-x-2 pt-4 border-t border-gray-200">
                <textarea
                    className="flex-1 resize-none border border-gray-300 rounded-lg p-3 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 shadow-sm"
                    rows="2"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Envie uma mensagem..."
                    disabled={isLoading}
                />
                <button
                    onClick={sendMessage}
                    disabled={isLoading || !input}
                    className={`px-6 py-3 rounded-lg text-white font-semibold transition duration-200 shadow-md ${isLoading || !input
                            ? "bg-indigo-300 cursor-not-allowed"
                            : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800"
                        }`}
                >
                    {isLoading ? "Aguarde" : "Enviar"}
                </button>
            </div>
        </div>
    );
}
