import { currentUser } from '@/modules/authentication/actions'
import Header from '@/modules/layout/components/header'
import { initializeWorkspace } from '@/modules/workspace/actions'
import TabbedLeftPanel from '@/modules/workspace/components/tabbed-left-panel'
import DatabaseUnavailable from '@/components/error-handler/database-unavailable'
import { toAppError } from '@/lib/error-handler/errors'
import React from 'react'

export const instant = false

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
  let workspace: Awaited<ReturnType<typeof initializeWorkspace>>
  let user: Awaited<ReturnType<typeof currentUser>>

  try {
    workspace = await initializeWorkspace()
    user = await currentUser()
  } catch (error) {
    const appError = toAppError(error)
    if (appError.code === 'DATABASE' || appError.code === 'TIMEOUT') {
      return <DatabaseUnavailable />
    }

    throw appError
  }

  return (
    <>
      <Header user={user} workspace={workspace.workspace ?? null} />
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