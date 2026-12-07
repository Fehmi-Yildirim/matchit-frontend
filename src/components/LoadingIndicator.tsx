import './LoadingIndicator.css'

interface LoadingIndicatorProps {
    label?: string
}

function LoadingIndicator({
    label = 'Loading',
}: LoadingIndicatorProps) {
    return (
        <div
            className="loading-indicator"
            role="status"
            aria-label={label}
        >
            <span />
            <span />
            <span />
        </div>
    )
}

export default LoadingIndicator
