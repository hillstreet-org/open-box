import { Component, lazy, type ReactNode, Suspense } from 'react'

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
