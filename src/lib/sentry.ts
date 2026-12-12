const dsn = import.meta.env.VITE_SENTRY_DSN

if (dsn) {
    void import('@sentry/react').then((Sentry) => {
        Sentry.init({
            dsn,
            environment: import.meta.env.MODE,
            release: APP_VERSION,
            tracesSampleRate: 0,
        })
    })
}
