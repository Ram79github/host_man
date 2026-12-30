import { currentUser } from '@/modules/authentication/actions'
import Header from '@/modules/layout/components/header'
import { initializeWorkspace } from '@/modules/workspace/actions'
import TabbedLeftPanel from '@/modules/workspace/components/tabbed-left-panel'
import DatabaseUnavailable from '@/components/error-handler/database-unavailable'
import { toAppError } from '@/lib/error-handler/errors'
import React from 'react'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
  let workspace: Awaited<ReturnType<typeof initializeWorkspace>> | null = null
  let user: Awaited<ReturnType<typeof currentUser>> = null

  try {
    user = await currentUser()
    if (user) workspace = await initializeWorkspace()
  } catch (error) {
    const appError = toAppError(error)
    if (appError.code === 'UNAUTHENTICATED') {
      user = null
      workspace = null
    } else if (appError.code === 'DATABASE' || appError.code === 'TIMEOUT') {
      return <DatabaseUnavailable />
    } else {
      throw appError
    }
  }

  if (!user) redirect('/sign-in')

  return (
    <>
      <Header user={user} workspace={workspace?.workspace ?? null} />
      <main className='max-h-[calc(100vh-4rem)] h-[calc(100vh-4rem)] flex flex-1 overflow-hidden'>
        <div className="flex h-full w-full">
          
          <div className="w-12 border-r border-zinc-800 bg-zinc-900">
            <TabbedLeftPanel />
          </div>
          <div className="flex-1 bg-zinc-950">
            {children}
          </div>
        </div>
      </main>
    </>
  )
}

export default RootLayout