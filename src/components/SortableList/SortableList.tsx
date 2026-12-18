import type { ReactNode } from 'react'
import './SortableList.css'

interface SortableListProps<T> {
  items: T[]
  getItemId: (item: T) => string
  renderItem: (item: T) => ReactNode
  onChange: (items: T[]) => void
  ariaLabel: string
  moveUpLabel: string
  moveDownLabel: string
  disabled?: boolean
}

function SortableList<T>({
  items,
  getItemId,
  renderItem,
  onChange,
  ariaLabel,
  moveUpLabel,
  moveDownLabel,
  disabled = false,
}: SortableListProps<T>) {
  function moveItem(index: number, direction: -1 | 1) {
    const nextIndex = index + direction

    if (disabled || nextIndex < 0 || nextIndex >= items.length) {
      return
    }

    const nextItems = [...items]
    const [movedItem] = nextItems.splice(index, 1)

    nextItems.splice(nextIndex, 0, movedItem)
    onChange(nextItems)
  }

  return (
    <ol className="sortable-list" aria-label={ariaLabel}>
      {items.map((item, index) => (
        <li className="sortable-list__item" key={getItemId(item)}>
          <div className="sortable-list__content">{renderItem(item)}</div>

          <div className="sortable-list__actions">
            <button
              type="button"
              className="sortable-list__button"
              aria-label={`${moveUpLabel} ${index + 1}`}
              onClick={() => moveItem(index, -1)}
              disabled={disabled || index === 0}
            >
              <span aria-hidden="true">↑</span>
            </button>

            <button
              type="button"
              className="sortable-list__button"
              aria-label={`${moveDownLabel} ${index + 1}`}
              onClick={() => moveItem(index, 1)}
              disabled={disabled || index === items.length - 1}
            >
              <span aria-hidden="true">↓</span>
            </button>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default SortableList
