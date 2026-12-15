import './Tabs.css'

export interface TabItem {
  id: string
  label: string
  disabled?: boolean
}

interface TabsProps {
  tabs: TabItem[]
  activeTab: string
  onChange: (tabId: string) => void
  ariaLabel: string
  className?: string
}

export default function Tabs({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
  className = '',
}: TabsProps) {
  return (
    <div
      className={`global-tabs ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={`panel-${tab.id}`}
          tabIndex={activeTab === tab.id ? 0 : -1}
          className={`global-tabs__tab${
            activeTab === tab.id ? ' global-tabs__tab--active' : ''
          }`}
          disabled={tab.disabled}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
