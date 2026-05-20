import Images from './Images'

const contenidoBlock = {
  key: 'contenido',
  primaryItem: {
    key: 'home',
    icon: Images.homeIcon,
    label: 'Contenido',
    screenKey: 'home',
  },
  items: [
    {
      key: 'presentacion',
      icon: Images.presentacionIcon,
      label: 'Presentaciones',
      screenKey: 'home',
    },
    {
      key: 'video',
      icon: Images.videoIcon,
      label: 'Videos',
      screenKey: 'home',
    },
    {
      key: 'flyer',
      icon: Images.flyerIcon,
      label: 'Flyers',
      screenKey: 'home',
    },
    {
      key: 'fotos',
      icon: Images.fotosIcon,
      label: 'Fotos',
      screenKey: 'home',
    },
    {
      key: 'star',
      icon: Images.starIcon,
      label: 'Solicitudes especiales',
      screenKey: 'home',
    },
  ],
}

const labCreativoBlock = {
  key: 'laboratorio',
  primaryItem: {
    key: 'laboratorio',
    icon: Images.flyerIcon,
    label: '¡CREA!: Laboratorio Creativo',
    screenKey: 'laboratorio',
  },
  items: [
    {
      key: 'lab-flyer',
      icon: Images.flyerIcon,
      label: 'Flyer',
      screenKey: 'laboratorio',
    },
    {
      key: 'lab-evento',
      icon: Images.starIcon,
      label: 'Evento',
      screenKey: 'laboratorio',
    },
    {
      key: 'mis-disenos',
      icon: Images.userIcon,
      label: 'Mis Diseños',
      screenKey: 'mis-disenos',
    },
  ],
}

const labEditorBlock = {
  key: 'lab-editor',
  primaryItem: {
    key: 'lab-editor',
    icon: Images.flyerIcon,
    label: 'LAB: Editor de Plantillas',
    screenKey: 'lab-editor',
  },
  items: [
    {
      key: 'lab-editor-flyer',
      icon: Images.flyerIcon,
      label: 'Flyer',
      screenKey: 'lab-editor',
    },
    {
      key: 'lab-editor-evento',
      icon: Images.starIcon,
      label: 'Evento',
      screenKey: 'lab-editor',
    },
  ],
}

const sidebarFooterItems = [
  {
    key: 'user',
    icon: Images.userIcon,
    label: 'Nombre de usuario',
  },
  {
    key: 'config',
    icon: Images.configIcon,
    label: 'Configuración',
    screenKey: 'config',
  },
]

const decorateItem = (item, { activeScreen, activeMenuItem }) => ({
  ...item,
  active:
    item.key === activeMenuItem ||
    (item.key === 'home' && activeScreen === 'home' && activeMenuItem !== 'user'),
})

export const createSidebarBlocks = (role, { activeScreen, activeMenuItem }) => {
  const labBlock = role === 'admin' ? labCreativoBlock : labEditorBlock
  const blocks = [contenidoBlock, labBlock]
  return blocks.map((block) => ({
    ...block,
    primaryItem: block.primaryItem
      ? decorateItem(block.primaryItem, { activeScreen, activeMenuItem })
      : null,
    items: block.items.map((item) => decorateItem(item, { activeScreen, activeMenuItem })),
  }))
}

export const createSidebarFooterItems = ({ activeScreen, activeMenuItem }, userName) =>
  sidebarFooterItems.map((item) =>
    decorateItem(
      item.key === 'user' ? { ...item, label: userName || 'Nombre de usuario' } : item,
      { activeScreen, activeMenuItem }
    )
  )

export const getSidebarItemByKey = (itemKey) => {
  const allBlocks = [contenidoBlock, labCreativoBlock, labEditorBlock]
  for (const block of allBlocks) {
    if (block.primaryItem?.key === itemKey) {
      return block.primaryItem
    }

    const nestedItem = block.items.find((item) => item.key === itemKey)
    if (nestedItem) {
      return nestedItem
    }
  }

  return sidebarFooterItems.find((item) => item.key === itemKey) || null
}
