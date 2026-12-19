declare const APP_VERSION: string

interface ImportMetaEnv {
    readonly VITE_RC_URL?: string
    readonly VITE_SENTRY_DSN?: string
    readonly VITE_CLERK_PUBLISHABLE_KEY?: string
    readonly VITE_API_URL?: string
    readonly VITE_AGENT_ASSISTANT_URL?: string
}
