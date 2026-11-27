import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import TopicChat from './TopicChat'

export default function AppShell() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="chart-paper min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:px-6 md:pb-20 md:pt-12">
        <Outlet />
      </main>
      <TopicChat />
    </div>
  )
}
