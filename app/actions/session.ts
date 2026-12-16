'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authenticate, createSession, deleteSession } from '@/lib/db/auth.tidb'
import { SESSION_COOKIE } from '@/lib/wms/permissions'

export async function signIn(formData: FormData) {
  const email = String(formData.get('email') ?? '').slice(0, 200)
  const password = String(formData.get('password') ?? '').slice(0, 200)
  const staff = email && password ? authenticate(email, password) : null
  if (!staff) redirect('/login?error=1')

  const { token, expiresAt } = createSession(staff.id)
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  })
  redirect('/')
}

export async function signOut() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) deleteSession(token)
  store.delete(SESSION_COOKIE)
  redirect('/login')
}
