import { LifeBuoy } from 'lucide-react'
import { signIn } from '@/app/actions/session'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/db/seed'
import { ROLE_LABEL, SUPPORT_URL } from '@/lib/wms/permissions'
import { BrandMark } from '../sidebar'

const inputClass =
  'h-11 rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40'

export function StaffSignIn({ error }: { error: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <section className="flex flex-col justify-between gap-10 bg-sidebar px-6 py-10 text-sidebar-foreground md:px-12 lg:w-2/5">
        <BrandMark />
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-4xl font-bold text-sidebar-foreground md:text-5xl">Tara na, Sis!</h1>
          <p className="max-w-sm text-pretty leading-relaxed text-sidebar-muted">
            Sign in with your staff account. What you see and can do depends on your role.
          </p>
        </div>
        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-fit items-center gap-2 text-sm text-sidebar-muted underline-offset-4 hover:text-sidebar-foreground hover:underline"
        >
          <LifeBuoy className="size-4" aria-hidden="true" />
          Need help? Contact customer support
        </a>
      </section>

      <main className="flex flex-1 flex-col justify-center gap-10 px-6 py-10 md:px-12">
        <form action={signIn} className="flex w-full max-w-sm flex-col gap-4">
          <h2 className="text-2xl">Staff sign in</h2>
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Incorrect email or password.
            </p>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="username" className={inputClass} placeholder="you@mithi.ph" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
          </label>
          <button
            type="submit"
            className="h-11 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Sign in
          </button>
        </form>

        <section aria-labelledby="demo-accounts" className="flex w-full max-w-xl flex-col gap-3">
          <div>
            <h3 id="demo-accounts" className="text-base">Demo accounts</h3>
            <p className="text-sm text-muted-foreground">
              Seeded in the local database. Password for all: <code className="font-mono">{DEMO_PASSWORD}</code>
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="flex flex-col">
                  <span className="font-semibold">{a.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{a.email}</span>
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                  {ROLE_LABEL[a.role]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
