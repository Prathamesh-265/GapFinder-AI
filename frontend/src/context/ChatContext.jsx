import { createContext, useContext, useState } from 'react'

const ChatContext = createContext(null)
export const useChat = () => useContext(ChatContext)

// Lets any page open the tutor panel, optionally already pointed at a topic
export function ChatProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [topic, setTopic] = useState(null)

  const openChat = (t = null) => { if (t) setTopic(t); setOpen(true) }
  const closeChat = () => setOpen(false)

  return <ChatContext.Provider value={{ open, topic, setTopic, openChat, closeChat }}>{children}</ChatContext.Provider>
}
