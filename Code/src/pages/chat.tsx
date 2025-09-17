import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { useAuth } from "@/context/auth";
import Navbar from "@/components/navbars/navbar";
import { motion, AnimatePresence } from "framer-motion";

const Chat = () => {
  const { chatId } = useParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [userNames, setUserNames] = useState<{ [key: string]: string }>({});
  const { customer, staff } = useAuth();

  const loggedInUserId = customer?.id || staff?.id || "";

  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setMessages([]);
    setLastCheck(null);

    fetchMessages();

    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [chatId]);

  async function fetchMessages() {
    try {
      const response = await invoke<ApiResponse<Message[]>>(
        "get_new_messages",
        {
          payload: { chat_id: chatId, last_check: lastCheck },
        }
      );

      if (response.status === "error") {
        console.error(response.message);
      } else if (response.data && response.data.length > 0) {
        setMessages((prev) => [...prev, ...response.data!]);
        setLastCheck(response.data[response.data.length - 1].sent_at);
        fetchUserNames(response.data);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  }

  async function sendMessage() {
    if (!messageText.trim()) return;

    try {
      const response = await invoke<ApiResponse<Message>>("create_message", {
        payload: {
          chat_id: chatId,
          sender_id: loggedInUserId,
          text: messageText,
        },
      });

      if (response.status === "error") {
        console.error(response.message);
      } else if (response.data) {
        setMessages((prev) => [...prev, response.data!]);
        setMessageText("");
        setLastCheck(response.data.sent_at);
        fetchUserNames([response.data]); // Fetch name for new message
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  }

  async function fetchUserNames(messages: Message[]) {
    const newUserNames: { [key: string]: string } = { ...userNames };

    for (const msg of messages) {
      if (!newUserNames[msg.sender_id]) {
        try {
          let response;
          if (msg.sender_id.startsWith("ST")) {
            response = await invoke<ApiResponse<{ name: string }>>(
              "get_staff_by_id",
              { payload: { id: msg.sender_id } }
            );
          } else if (msg.sender_id.startsWith("US")) {
            response = await invoke<ApiResponse<{ name: string }>>(
              "get_customer_by_id",
              { payload: { id: msg.sender_id } }
            );
          }

          if (response?.status === "success" && response.data) {
            newUserNames[msg.sender_id] = response.data.name;
          } else {
            newUserNames[msg.sender_id] = "Unknown";
          }
        } catch (error) {
          console.error("Error fetching user name:", error);
          newUserNames[msg.sender_id] = "Unknown";
        }
      }
    }
    setUserNames(newUserNames);
  }

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [lastCheck]);

  return (
    <motion.div
      className="min-h-screen bg-black text-white flex flex-col"
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      key={chatId}
    >
      <Navbar />
      <header className="py-4 bg-gradient-to-r from-purple-950 to-cyan-950 text-center">
        <h1 className="text-2xl font-bold">Chat Room {chatId}</h1>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          className="flex-1 overflow-auto p-4 space-y-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          key={chatId}
        >
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              className={`max-w-[75%] px-4 py-4 rounded-lg ${
                msg.sender_id !== loggedInUserId
                  ? "bg-purple-600 text-white self-end ml-auto"
                  : "bg-gray-900 text-gray-300 self-start"
              }`}
              initial={{
                opacity: 0,
                x: msg.sender_id === loggedInUserId ? 50 : -50,
              }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <span className="text-xs text-white font-semibold block mb-1">
                {userNames[msg.sender_id] || "Loading..."}
              </span>
              <p className="text-sm">{msg.text}</p>
              <span className="text-xs text-white block text-right">
                {new Date(msg.sent_at).toLocaleString()}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      <div className="p-4 bg-gray-900 border-t border-gray-800 flex items-center gap-2">
        <Input
          className="flex-1 bg-gray-800 border-gray-700 text-white"
          placeholder="Type a message..."
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <Button
          className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
          onClick={sendMessage}
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    </motion.div>
  );
};

export default Chat;
