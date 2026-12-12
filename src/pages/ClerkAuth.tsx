import { ClerkAuthCallback, ClerkSignInPanel, ClerkSignUpPanel } from '@/lib/clerk'

function AuthShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
            <div className="w-full max-w-sm">{children}</div>
        </div>
    )
}

export function ClerkSignInPage() {
    return (
        <AuthShell>
            <ClerkSignInPanel />
        </AuthShell>
    )
}

export function ClerkSignUpPage() {
    return (
        <AuthShell>
            <ClerkSignUpPanel />
        </AuthShell>
    )
}

export function ClerkCallbackPage() {
    return (
        <AuthShell>
            <ClerkAuthCallback />
        </AuthShell>
    )
}
