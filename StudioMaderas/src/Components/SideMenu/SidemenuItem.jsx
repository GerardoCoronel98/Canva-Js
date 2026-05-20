const SidemenuItem = ({
  icon,
  label,
  isActive = false,
  onClick,
  className = '',
  ...restProps
}) => {
  return (
    <button
      type="button"
      className={`sidemenu-item${isActive ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-label={label}
      onClick={onClick}
      {...restProps}
    >
      <span className="sidemenu-item__icon-frame" aria-hidden="true">
        <img className="sidemenu-item__icon" src={icon} alt="" />
      </span>
      <span className="sidemenu-item__label">{label}</span>
    </button>
  )
}

export default SidemenuItem
