import type { ReactNode } from 'react'
import Toggle from '../Toggle/Toggle'
import './SortableToggleList.css'

interface SortableToggleListProps<T> {
  items: T[]
  enabledItems: T[]
  getItemId: (item: T) => string
  renderItem: (item: T) => ReactNode
  onChange: (enabledItems: T[]) => void
  onItemsOrderChange?: (items: T[]) => void
  preserveItemOrder?: boolean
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
  onItemsOrderChange,
  preserveItemOrder = false,
  ariaLabel,
  moveUpLabel,
  moveDownLabel,
  disabled = false,
}: SortableToggleListProps<T>) {
  const enabledIds = new Set(enabledItems.map(getItemId))

  const orderedItems = preserveItemOrder
    ? items
    : [
        ...enabledItems,
        ...items.filter((item) => !enabledIds.has(getItemId(item))),
      ]

  function toggleItem(item: T, checked: boolean) {
    const itemId = getItemId(item)

    if (checked) {
      if (!enabledIds.has(itemId)) {
        const nextEnabledItems = preserveItemOrder
          ? orderedItems.filter(
              (orderedItem) =>
                enabledIds.has(getItemId(orderedItem)) ||
                getItemId(orderedItem) === itemId,
            )
          : [...enabledItems, item]

        onChange(nextEnabledItems)
      }

      return
    }

    onChange(
      enabledItems.filter((enabledItem) => getItemId(enabledItem) !== itemId),
    )
  }

  function moveItem(item: T, direction: -1 | 1) {
    if (preserveItemOrder && onItemsOrderChange) {
      const currentIndex = orderedItems.findIndex(
        (orderedItem) => getItemId(orderedItem) === getItemId(item),
      )

      const nextIndex = currentIndex + direction

      if (
        currentIndex === -1 ||
        nextIndex < 0 ||
        nextIndex >= orderedItems.length
      ) {
        return
      }

      const nextItems = [...orderedItems]
      const [movedItem] = nextItems.splice(currentIndex, 1)

      nextItems.splice(nextIndex, 0, movedItem)

      onItemsOrderChange(nextItems)
      onChange(
        nextItems.filter((orderedItem) =>
          enabledIds.has(getItemId(orderedItem)),
        ),
      )

      return
    }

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
      {orderedItems.map((item, itemIndex) => {
        const itemId = getItemId(item)
        const enabled = enabledIds.has(itemId)

        const enabledIndex = enabledItems.findIndex(
          (enabledItem) => getItemId(enabledItem) === itemId,
        )

        const canMoveUp = preserveItemOrder
          ? itemIndex > 0
          : enabled && enabledIndex > 0

        const canMoveDown = preserveItemOrder
          ? itemIndex < orderedItems.length - 1
          : enabled && enabledIndex < enabledItems.length - 1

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
                disabled={disabled || !canMoveUp}
              >
                <span aria-hidden="true">↑</span>
              </button>

              <button
                type="button"
                className="sortable-toggle-list__button"
                aria-label={`${moveDownLabel}: ${String(renderItem(item))}`}
                onClick={() => moveItem(item, 1)}
                disabled={disabled || !canMoveDown}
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
