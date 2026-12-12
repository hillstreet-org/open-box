import { Component, lazy, type ReactNode, Suspense } from 'react'
import { useT } from '@/lib/i18n'

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

const LazyClerkProvider = publishableKey
    ? lazy(() =>
          import('@clerk/clerk-react').then((m) => ({
              default: ({ children }: { children: ReactNode }) => (
                  <m.ClerkProvider publishableKey={publishableKey}>{children}</m.ClerkProvider>
              ),
          }))
      )
    : null

const LazyClerkControls = publishableKey
    ? lazy(() =>
          import('@clerk/clerk-react').then((m) => ({
              default: () => (
                  <>
                      <m.SignedOut>
                          <m.SignInButton mode="modal" />
                      </m.SignedOut>
                      <m.SignedIn>
                          <m.UserButton />
                      </m.SignedIn>
                  </>
              ),
          }))
      )
    : null

function GatePrompt({ signInButton }: { signInButton: ReactNode }) {
    const t = useT()

    return (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 p-8 text-center">
            <h2 className="text-lg font-semibold">{t('app.clerkGateTitle')}</h2>
            <p className="text-sm text-muted-foreground">{t('app.clerkGateBody')}</p>
            {signInButton}
        </div>
    )
}

const LazyClerkGate = publishableKey
    ? lazy(() =>
          import('@clerk/clerk-react').then((m) => ({
              default: ({ children }: { children: ReactNode }) => (
                  <m.ClerkLoaded>
                      <m.SignedIn>{children}</m.SignedIn>
                      <m.SignedOut>
                          <GatePrompt signInButton={<m.SignInButton mode="modal" />} />
                      </m.SignedOut>
                  </m.ClerkLoaded>
              ),
          }))
      )
    : null

class ClerkBoundary extends Component<
    { children: ReactNode; fallback: ReactNode },
    { failed: boolean }
> {
    state = { failed: false }

    static getDerivedStateFromError() {
        return { failed: true }
    }

    render() {
        return this.state.failed ? this.props.fallback : this.props.children
    }
}

export function ClerkProviderWrapper({ children }: { children: ReactNode }) {
    if (!LazyClerkProvider) {
        return children
    }

    return (
        <ClerkBoundary fallback={children}>
            <Suspense fallback={children}>
                <LazyClerkProvider>{children}</LazyClerkProvider>
            </Suspense>
        </ClerkBoundary>
    )
}

export function ClerkGate({ children }: { children: ReactNode }) {
    const t = useT()

    if (!LazyClerkGate) {
        return children
    }

    return (
        <ClerkBoundary fallback={children}>
            <Suspense
                fallback={
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        {t('app.clerkLoading')}
                    </div>
                }
            >
                <LazyClerkGate>{children}</LazyClerkGate>
            </Suspense>
        </ClerkBoundary>
    )
}

export function ClerkControls() {
    if (!LazyClerkControls) {
        return null
    }

    return (
        <ClerkBoundary fallback={null}>
            <Suspense fallback={null}>
                <LazyClerkControls />
            </Suspense>
        </ClerkBoundary>
    )
}
