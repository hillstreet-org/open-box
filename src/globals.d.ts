declare const APP_VERSION: string

interface Window {
    openBoxDesktop?: {
        getInfo: () => Promise<{
            isMacOS: boolean
            appName: string
            defaultMountPath: string
            configPath: string | undefined
            mountSupport: boolean
            mountDriver: string
            installMacFuseUrl: string
        }>
        chooseMountFolder: (defaultPath: string) => Promise<string | null>
        revealPath: (path: string) => Promise<boolean>
    }
}

interface ImportMetaEnv {
    readonly VITE_RC_URL?: string
    readonly VITE_SENTRY_DSN?: string
    readonly VITE_CLERK_PUBLISHABLE_KEY?: string
    readonly VITE_API_URL?: string
}
