import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Language } from '@/lib/i18n'
import { clearPersistedQueryCache } from '@/lib/query'

type Store = {
    url: string
    user: string
    pass: string
    bannerDismissed: boolean
    language: Language | undefined
    checkRemoteUsage: boolean
    hasHydrated: boolean
}

type PersistedStore = Pick<
    Store,
    'url' | 'user' | 'pass' | 'bannerDismissed' | 'language' | 'checkRemoteUsage'
>

export const useStore = create<Store>()(
    persist(
        (): Store => ({
            url: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_RC_URL ?? '',
            user: '',
            pass: '',
            bannerDismissed: false,
            language: undefined,
            checkRemoteUsage: true,
            hasHydrated: false,
        }),
        {
            name: 'lite-auth-store',
            storage: createJSONStorage<PersistedStore>(() => localStorage),
            partialize: ({
                url,
                user,
                pass,
                bannerDismissed,
                language,
                checkRemoteUsage,
            }): PersistedStore => ({
                url,
                user,
                pass,
                bannerDismissed,
                language,
                checkRemoteUsage,
            }),
            merge: (persisted, current) => {
                const saved = (persisted ?? {}) as Partial<PersistedStore>
                return {
                    ...current,
                    ...saved,
                    url: saved.url || current.url,
                }
            },
        }
    )
)

if (useStore.persist.hasHydrated()) {
    useStore.setState({ hasHydrated: true })
}
useStore.persist.onFinishHydration(() => {
    useStore.setState({ hasHydrated: true })
})

export function clearAuthSession() {
    useStore.setState({ user: '', pass: '' })
    clearPersistedQueryCache()
}
