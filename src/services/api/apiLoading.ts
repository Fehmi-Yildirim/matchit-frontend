let activeRequests = 0

const listeners = new Set<(loading: boolean) => void>()

function notify() {
    const loading = activeRequests > 0

    listeners.forEach((listener) => listener(loading))
}

export const apiLoading = {
    start() {
        const wasLoading = activeRequests > 0

        activeRequests += 1

        if (!wasLoading) {
            notify()
        }
    },

    finish() {
        const wasLoading = activeRequests > 0

        activeRequests = Math.max(0, activeRequests - 1)

        if (wasLoading && activeRequests === 0) {
            notify()
        }
    },

    subscribe(listener: (loading: boolean) => void) {
        listeners.add(listener)

        listener(activeRequests > 0)

        return () => {
            listeners.delete(listener)
        }
    },

    isLoading() {
        return activeRequests > 0
    },
}
