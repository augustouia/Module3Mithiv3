import type { Metadata } from 'next'
import { StaffSignIn } from '@/components/wms/login/staff-sign-in'

export const metadata: Metadata = { title: 'Sign in — Mithi WMS' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return <StaffSignIn error={Boolean(error)} />
}
