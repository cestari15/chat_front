import React, { useState, useEffect } from "react";
import axios from "axios";

// Tailwind script para integração rápida
const TailwindScript = () => (
  <script src="https://cdn.tailwindcss.com"></script>
);

// Função de utilidade para gerar ID único
const generateUniqueId = () => {
  return 'conv-' + Math.random().toString(36).substring(2, 9);
}

// Componente ChatBox (Integrado)
function ChatBox({ userId, conversationId, onNewMessage }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Limpa as mensagens ao mudar de conversa (ou poderia carregar o histórico)
  useEffect(() => {
    setMessages([]);
  }, [conversationId]);

  const sendMessage = async () => {
    if (!input || !userId || !conversationId || isLoading) return;

    const userMessage = input;
    setInput("");
    setIsLoading(true);
    setMessages(prev => [...prev, { sender: "user", content: userMessage }]);

    try {
      const res = await axios.post(`http://127.0.0.1:8000/message`, {
        user_id: userId,
        message: userMessage,
        conversation_id: conversationId,
      });
      setMessages(prev => [...prev, { sender: "ai", content: res.data.response }]);
      onNewMessage(); // Dispara a atualização da lista após a primeira mensagem
    } catch (err) {
      console.error("Erro ao enviar mensagem:", err);
      setError("Erro ao enviar mensagem. Verifique a consola e o backend.");
      // Remove a mensagem do utilizador que falhou
      setMessages(prev => prev.filter(m => m.content !== userMessage));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      sendMessage();
      e.preventDefault();
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-xl p-4">
      <h2 className="text-xl font-semibold mb-4 text-gray-700">Conversa: {conversationId}</h2>

      {/* Histórico de mensagens */}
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

      {/* Área de input */}
      <div className="mt-4 flex items-center space-x-2 pt-4 border-t border-gray-200">
        <textarea
          className="flex-1 resize-none border border-gray-300 rounded-lg p-3 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 shadow-sm"
          rows="2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Envie uma mensagem..."
          disabled={isLoading || !conversationId}
        />
        <button
          onClick={sendMessage}
          disabled={isLoading || !input || !conversationId}
          className={`px-6 py-3 rounded-lg text-white font-semibold transition duration-200 shadow-md ${isLoading || !input || !conversationId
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


// Componente principal App
export default function App() {
  const [selectedUserId] = useState("global-user-system");
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [isTitleModalOpen, setIsTitleModalOpen] = useState(false);
  const [newConversationTitle, setNewConversationTitle] = useState("");

  const fetchConversations = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:8000/conversations/${selectedUserId}`);
      setConversations(res.data);
    } catch (err) {
      setConversations([]);
      console.error("Erro ao buscar conversas:", err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [selectedUserId]);

  // Abre o modal para o usuário digitar o título
  const startNewConversation = () => {
    setNewConversationTitle(""); // Limpa o input
    setIsTitleModalOpen(true);
  };

  // Inicia o chat após o usuário fornecer o título
  const handleStartChat = (title) => {
    if (!title.trim()) {
      // Usar console.error ou um modal customizado em vez de alert
      console.error("Por favor, digite um título para a conversa.");
      return;
    }

    const newConvId = generateUniqueId();

    // Cria um objeto de conversa temporário usando o título fornecido pelo usuário
    const tempConv = {
      id: newConvId,
      message: title,
    };

    // Adiciona a nova conversa no topo da lista
    setConversations(prev => [tempConv, ...prev.filter(c => c.id !== newConvId)]);
    setSelectedConvId(newConvId);
    setIsTitleModalOpen(false); // Fecha o modal
  };

  let mainContent;
  if (!selectedConvId) {
    mainContent = (
      <div className="flex items-center justify-center h-full bg-white rounded-lg shadow-xl text-gray-500 text-xl font-medium p-8 text-center">
        <p>Selecione uma conversa ao lado ou clique em **"+ Adicionar Nova Conversa"** para começar.</p>
      </div>
    );
  } else {
    mainContent = (
      <ChatBox
        userId={selectedUserId}
        conversationId={selectedConvId}
        onNewMessage={fetchConversations}
      />
    );
  }

  return (
    <>
      <TailwindScript />
      <div className="min-h-screen bg-gray-50 p-6 font-sans antialiased">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-indigo-700">
            Chat GenAI c/ Memória Persistente
          </h1>
          <p className="text-gray-500">FastAPI (Python) + React (Tailwind)</p>
        </header>

        <div className="flex max-w-7xl mx-auto space-x-6 h-[80vh]">
          {/* Painel esquerdo */}
          <aside className="w-1/4 bg-white rounded-lg shadow-xl p-4 flex flex-col space-y-4">
            <h2 className="text-lg font-bold text-gray-700 border-b pb-2 mb-2">Minhas Conversas</h2>

            <button
              onClick={startNewConversation}
              className="w-full py-2 rounded-lg text-white font-semibold transition duration-200 shadow-md bg-purple-600 hover:bg-purple-700 active:bg-purple-800"
            >
              + Adicionar Nova Conversa
            </button>

            <div className="flex-1 overflow-y-auto pt-2">
              <div className="space-y-1">
                {conversations.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">Nenhuma conversa salva.</p>
                ) : (
                  conversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConvId(conv.id)}
                      className={`w-full text-left p-3 rounded-lg transition duration-150 ${conv.id === selectedConvId
                          ? "bg-indigo-600 text-white shadow-md"
                          : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                        }`}
                    >
                      {/* Título Principal: Usa o resumo da conversa (message) ou o título temporário */}
                      <span className="font-medium truncate block">
                        {conv.message && conv.message.length > 0
                          ? conv.message.substring(0, 30) + (conv.message.length > 30 ? '...' : '')
                          : "Nova Conversa..."
                        }
                      </span>
                      {/* Subtítulo: Exibe o ID da conversa */}
                      <p className="text-xs opacity-75 truncate mt-1">ID: {conv.id}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-4 border-t pt-2">
              * As conversas são salvas na base de dados (MySQL) usando um ID de sistema global.
            </p>
          </aside>

          {/* Painel direito */}
          <main className="w-3/4">
            {mainContent}
          </main>
        </div> {/* FIM: div className="flex max-w-7xl mx-auto space-x-6 h-[80vh]" */}
      </div> {/* ADICIONADO: FIM: div className="min-h-screen bg-gray-50 p-6 font-sans antialiased" */}

      {/* Modal de Título de Nova Conversa */}
      {isTitleModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 transition-opacity">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md transform transition-all">
            <h3 className="text-xl font-bold mb-4 text-indigo-700">Definir Título da Nova Conversa</h3>
            <p className="text-gray-600 mb-4">Digite um título descritivo para o seu novo chat. Ele será usado na barra lateral.</p>
            <input
              type="text"
              value={newConversationTitle}
              onChange={(e) => setNewConversationTitle(e.target.value)}
              placeholder="Ex: Resumo de livros de história"
              className="w-full border border-gray-300 rounded-lg p-3 mb-6 focus:ring-indigo-500 focus:border-indigo-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleStartChat(newConversationTitle);
                }
              }}
              autoFocus
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setIsTitleModalOpen(false)}
                className="px-4 py-2 rounded-lg text-gray-600 bg-gray-200 hover:bg-gray-300 transition duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleStartChat(newConversationTitle)}
                disabled={!newConversationTitle.trim()}
                className={`px-4 py-2 rounded-lg text-white font-semibold transition duration-200 shadow-md ${!newConversationTitle.trim()
                    ? "bg-indigo-300 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800"
                  }`}
              >
                Iniciar Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
