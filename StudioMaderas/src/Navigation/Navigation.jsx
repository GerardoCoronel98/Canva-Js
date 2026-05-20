import { useEffect, useMemo, useRef, useState } from 'react'
import Sidemenu from '../Components/SideMenu/Sidemenu'
import {
  createSidebarBlocks,
  createSidebarFooterItems,
  getSidebarItemByKey,
} from '../Constants/sidebarConfig'
import screenRegistry from './screenRegistry'
import './Navigation.css'

const SCREEN_TRANSITION_MS = 220

const Navigation = ({ user, onLogout }) => {
  const [activeScreen, setActiveScreen] = useState('home')
  const [renderedScreen, setRenderedScreen] = useState('home')
  const [activeMenuItem, setActiveMenuItem] = useState('star')
  const [screenPhase, setScreenPhase] = useState('visible')
  const transitionTimeoutRef = useRef(null)

  const sidebarBlocks = useMemo(
    () => createSidebarBlocks(user?.role, { activeScreen, activeMenuItem }),
    [user?.role, activeMenuItem, activeScreen],
  )

  const sidebarFooterItems = useMemo(
    () => createSidebarFooterItems({ activeScreen, activeMenuItem }, user?.nombre),
    [activeMenuItem, activeScreen, user?.nombre],
  )

  const handleMenuSelect = (itemKey) => {
    const selectedItem = getSidebarItemByKey(itemKey)
    const nextScreen = selectedItem?.screenKey || renderedScreen

    setActiveMenuItem(itemKey)
    setActiveScreen(nextScreen)

    if (nextScreen !== renderedScreen) {
      setScreenPhase('leaving')
    }
  }

  useEffect(() => {
    if (activeScreen === renderedScreen || screenPhase !== 'leaving') {
      return undefined
    }

    transitionTimeoutRef.current = setTimeout(() => {
      setRenderedScreen(activeScreen)
      setScreenPhase('entering')
      transitionTimeoutRef.current = null
    }, SCREEN_TRANSITION_MS)

    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
        transitionTimeoutRef.current = null
      }
    }
  }, [activeScreen, renderedScreen, screenPhase])

  useEffect(() => {
    if (screenPhase !== 'entering') {
      return undefined
    }

    transitionTimeoutRef.current = setTimeout(() => {
      setScreenPhase('visible')
      transitionTimeoutRef.current = null
    }, SCREEN_TRANSITION_MS)

    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
        transitionTimeoutRef.current = null
      }
    }
  }, [screenPhase])

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [])

  const ActiveScreen = screenRegistry[renderedScreen] || screenRegistry.home

  return (
    <div className="app-shell">
      <Sidemenu
        blocks={sidebarBlocks}
        footerItems={sidebarFooterItems}
        onItemSelect={handleMenuSelect}
        onLogout={onLogout}
      />

      <main
        className={`app-shell__content is-${screenPhase}`}
        style={{ '--screen-transition-ms': `${SCREEN_TRANSITION_MS}ms` }}
      >
        <div className="app-shell__screen">
          <ActiveScreen activeMenuItem={activeMenuItem} />
        </div>
      </main>
    </div>
  )
}

export default Navigation
