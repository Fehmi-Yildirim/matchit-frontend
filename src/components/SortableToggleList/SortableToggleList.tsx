import type { ReactNode } from 'react'
import Toggle from '../Toggle/Toggle'
import './SortableToggleList.css'

interface SortableToggleListProps<T> {
  items: T[]
  enabledItems: T[]
  getItemId: (item: T) => string
  renderItem: (item: T) => ReactNode
  onChange: (enabledItems: T[]) => void
  ariaLabel: string
  moveUpLabel: string
  moveDownLabel: string
  disabled?: boolean
}

function SortableToggleList<T>({
  items,
  enabledItems,
  getItemId,
  renderItem,
  onChange,
  ariaLabel,
  moveUpLabel,
  moveDownLabel,
  disabled = false,
}: SortableToggleListProps<T>) {
  const enabledIds = new Set(enabledItems.map(getItemId))

  const orderedItems = [
    ...enabledItems,
    ...items.filter((item) => !enabledIds.has(getItemId(item))),
  ]

  function toggleItem(item: T, checked: boolean) {
    const itemId = getItemId(item)

    if (checked) {
      if (!enabledIds.has(itemId)) {
        onChange([...enabledItems, item])
      }

      return
    }

    onChange(
      enabledItems.filter((enabledItem) => getItemId(enabledItem) !== itemId),
    )
  }

  function moveItem(item: T, direction: -1 | 1) {
    const currentIndex = enabledItems.findIndex(
      (enabledItem) => getItemId(enabledItem) === getItemId(item),
    )

    const nextIndex = currentIndex + direction

    if (
      currentIndex === -1 ||
      nextIndex < 0 ||
      nextIndex >= enabledItems.length
    ) {
      return
    }

    const nextItems = [...enabledItems]
    const [movedItem] = nextItems.splice(currentIndex, 1)

    nextItems.splice(nextIndex, 0, movedItem)

    onChange(nextItems)
  }

  return (
    <ul className="sortable-toggle-list" aria-label={ariaLabel}>
      {orderedItems.map((item) => {
        const itemId = getItemId(item)
        const enabled = enabledIds.has(itemId)
        const enabledIndex = enabledItems.findIndex(
          (enabledItem) => getItemId(enabledItem) === itemId,
        )

        return (
          <li
            key={itemId}
            className={`sortable-toggle-list__item${
              enabled ? ' sortable-toggle-list__item--enabled' : ''
            }`}
          >
            <div className="sortable-toggle-list__toggle">
              <Toggle
                label={String(renderItem(item))}
                checked={enabled}
                disabled={disabled}
                onChange={(checked) => toggleItem(item, checked)}
              />
            </div>

            <div className="sortable-toggle-list__actions">
              <button
                type="button"
                className="sortable-toggle-list__button"
                aria-label={`${moveUpLabel}: ${String(renderItem(item))}`}
                onClick={() => moveItem(item, -1)}
                disabled={disabled || !enabled || enabledIndex <= 0}
              >
                <span aria-hidden="true">↑</span>
              </button>

              <button
                type="button"
                className="sortable-toggle-list__button"
                aria-label={`${moveDownLabel}: ${String(renderItem(item))}`}
                onClick={() => moveItem(item, 1)}
                disabled={
                  disabled ||
                  !enabled ||
                  enabledIndex === enabledItems.length - 1
                }
              >
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default SortableToggleList
