import { useEffect, useMemo, useState } from 'react'
import './Sidemenu.css'
import Colors from '../../Constants/Colors'
import SidemenuItem from './SidemenuItem'

const Sidemenu = ({ blocks = [], footerItems = [], onItemSelect, onLogout }) => {
  const initialOpenBlocks = useMemo(
    () =>
      Object.fromEntries(
        blocks.map((block) => [block.key, Boolean(block.items?.length)]),
      ),
    [blocks],
  )
  const [openBlocks, setOpenBlocks] = useState(initialOpenBlocks)

  useEffect(() => {
    setOpenBlocks((prev) => {
      const next = {}
      blocks.forEach((block) => {
        const defaultOpen = Boolean(block.items?.length)
        next[block.key] = prev[block.key] ?? defaultOpen
      })
      return next
    })
  }, [blocks])

  const toggleBlock = (blockKey) => {
    setOpenBlocks((prev) => ({ ...prev, [blockKey]: !prev[blockKey] }))
  }

  const handleItemSelect = (itemKey) => {
    if (typeof onItemSelect === 'function') {
      onItemSelect(itemKey)
    }
  }

  const cssVars = {
    '--sidebar-bg': Colors.sidebarBackground,
    '--sidebar-divider': Colors.sidebarDivider,
    '--sidebar-icon': Colors.sidebarIcon,
    '--sidebar-accent': Colors.sidebarAccent,
  }

  return (
    <aside className="sidemenu-shell" style={cssVars}>
      <nav className="sidemenu" aria-label="Menú lateral">
        <div className="sidemenu__sections">
          {blocks.map((block) => {
            const hasSubItems = Boolean(block.items?.length)
            const isBlockOpen = hasSubItems ? Boolean(openBlocks[block.key]) : false

            return (
              <div className={`sidemenu-block${isBlockOpen ? ' is-open' : ''}`} key={block.key}>
                {block.primaryItem ? (
                  <div className="sidemenu-block__primary">
                    <SidemenuItem
                      key={block.primaryItem.key}
                      icon={block.primaryItem.icon}
                      label={block.primaryItem.label}
                      isActive={Boolean(block.primaryItem.active)}
                      className="sidemenu-item--primary"
                      onClick={
                        hasSubItems
                          ? () => toggleBlock(block.key)
                          : () => handleItemSelect(block.primaryItem.key)
                      }
                      aria-expanded={hasSubItems ? isBlockOpen : undefined}
                    />
                    {hasSubItems ? (
                      <button
                        type="button"
                        className="sidemenu-block__caret"
                        aria-label={isBlockOpen ? 'Contraer sección' : 'Expandir sección'}
                        aria-expanded={isBlockOpen}
                        onClick={() => toggleBlock(block.key)}
                      >
                        ▼
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {hasSubItems ? (
                  <div className="sidemenu-block__collapsible">
                    <div className="sidemenu-block__collapsible-inner">
                      <div className="sidemenu-block__divider" aria-hidden="true" />
                      <div className="sidemenu-block__items">
                        {block.items.map((item) => (
                          <SidemenuItem
                            key={item.key}
                            icon={item.icon}
                            label={item.label}
                            isActive={Boolean(item.active)}
                            onClick={() => handleItemSelect(item.key)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        <div className="sidemenu__footer">
          {footerItems.map((item) => (
            <SidemenuItem
              key={item.key}
              icon={item.icon}
              label={item.label}
              isActive={Boolean(item.active)}
              onClick={() => handleItemSelect(item.key)}
            />
          ))}

          {onLogout && (
            <button
              type="button"
              className="sidemenu-logout"
              onClick={onLogout}
              aria-label="Cerrar sesión"
            >
              <span className="sidemenu-logout__icon-frame">
                <svg className="sidemenu-logout__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </span>
              <span className="sidemenu-logout__label">Cerrar sesión</span>
            </button>
          )}
        </div>
      </nav>
    </aside>
  )
}

export default Sidemenu
