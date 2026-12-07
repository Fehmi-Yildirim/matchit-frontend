type Listener = (loading: boolean) => void

let activeProcesses = 0

const listeners = new Set<Listener>()

function notify() {
    const loading = activeProcesses > 0
    listeners.forEach((listener) => listener(loading))
}

export const appLoading = {
    start() {
        activeProcesses += 1
        notify()
    },

    finish() {
        activeProcesses = Math.max(0, activeProcesses - 1)
        notify()
    },

    subscribe(listener: Listener) {
        listeners.add(listener)

        return () => {
            listeners.delete(listener)
        }
    },
}
