import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { useAuth } from "@/context/auth";
import Navbar from "@/components/navbars/navbar";
import { motion, AnimatePresence } from "framer-motion";
import { showToast } from "@/components/utility/toastifyUtil";

const OfficialChat = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [userNames, setUserNames] = useState<{ [key: string]: string }>({});
  const { staff } = useAuth();
  const navigate = useNavigate();

  const loggedInUserId = staff?.id || "";

  useEffect(() => {
    if (
      !staff ||
      (staff?.role !== "Customer Service" &&
        staff?.role !== "Maintenance Manager")
    ) {
      showToast("You do not have permission to access this page", "error");
      navigate("/");
    }
  }, []);

  async function fetchChats() {
    let type: string = "";
    if (staff!.role === "Customer Service") {
      type = "Customer Service";
    } else if (staff!.role === "Maintenance Manager") {
      type = "Maintenance Official";
    }
    try {
      const response = await invoke<ApiResponse<Chat[]>>("get_all_chats", {
        payload: { chat_type: type },
      });

      if (response.status === "error") {
        console.error(response.message);
      } else if (response.data && response.data.length > 0) {
        setChats(response.data);
        setSelectedChat(response.data[0]);
      }
    } catch (error) {
      console.error("Error fetching chats:", error);
    }
  }

  async function fetchMessages(chatId: string) {
    try {
      const response = await invoke<ApiResponse<Message[]>>(
        "get_new_messages",
        {
          payload: { chat_id: chatId, last_check: lastCheck },
        }
      );

      if (response.status === "error") {
        console.error(response.message);
      } else if (response.data) {
        setMessages(response.data);
        setLastCheck(
          response.data.length
            ? response.data[response.data.length - 1].sent_at
            : null
        );
        fetchUserNames(response.data);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  }

  async function sendMessage() {
    if (!messageText.trim() || !selectedChat) return;

    try {
      const response = await invoke<ApiResponse<Message>>("create_message", {
        payload: {
          chat_id: selectedChat.id,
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
        fetchUserNames([response.data]);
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
    fetchChats();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat.id);
    }
  }, [selectedChat, lastCheck]);

  return (
    <div className="h-screen flex bg-black text-white">
      <Navbar />
      <div className="w-1/3 border-r border-gray-800 bg-gray-900 flex flex-col">
        <div className="flex-1 overflow-auto mt-16">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`flex items-center gap-3 p-6 cursor-pointer ${
                selectedChat?.id === chat.id
                  ? "bg-gradient-to-r from-purple-600 to-cyan-600"
                  : "hover:bg-gray-800"
              }`}
              onClick={() => {
                setSelectedChat(chat);
                setMessages([]);
                setLastCheck(null);
              }}
            >
              <MessageCircle className="h-5 w-5 text-white" />
              <span className="text-sm">{chat.id}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="w-2/3 flex flex-col">
        {selectedChat ? (
          <>
            <header className="p-4 bg-gradient-to-r from-purple-950 to-cyan-950 text-center">
              <h1 className="text-xl font-bold">Chat {selectedChat.id}</h1>
            </header>

            <AnimatePresence mode="wait">
              <motion.div
                className="flex-1 overflow-auto p-4 space-y-4"
                key={selectedChat.id}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
              >
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    className={`max-w-[75%] px-4 py-4 rounded-lg ${
                      msg.sender_id === loggedInUserId
                        ? "bg-gray-900 text-gray-300 self-start"
                        : "bg-purple-600 text-white self-end ml-auto"
                    }`}
                    initial={{
                      opacity: 0,
                      x: msg.sender_id === loggedInUserId ? -50 : 50,
                    }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <span className="text-xs text-white font-semibold block mb-1">
                      {userNames[msg.sender_id] || "Loading..."}
                    </span>
                    <p className="text-sm">{msg.text}</p>
                    <span className="text-xs text-white block text-right">
                      {new Date(msg.sent_at).toLocaleTimeString()}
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
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Select a chat to start messaging
          </div>
        )}
      </div>
    </div>
  );
};

export default OfficialChat;
