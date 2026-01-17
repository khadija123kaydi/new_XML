/**
 * ============================================
 * BADGE COMPONENT
 * ============================================
 * 
 * Composant badge/pill pour afficher des statuts et labels
 */

'use client';

import PropTypes from 'prop-types';

/**
 * Badge component for displaying status and labels
 * 
 * @param {Object} props
 * @param {ReactNode} props.children - Badge content
 * @param {string} props.variant - Badge variant (success, warning, danger, info, primary, secondary)
 * @param {string} props.size - Badge size (sm, md, lg)
 * @param {boolean} props.rounded - Fully rounded badge (pill)
 * @param {ReactNode} props.icon - Icon element
 */
export default function Badge({ 
  children, 
  variant = 'primary', 
  size = 'md',
  rounded = true,
  icon = null,
  className = '',
  ...props 
}) {
  const variantStyles = {
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    danger: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-blue-100 text-blue-800 border-blue-200',
    primary: 'bg-primary-100 text-primary-800 border-primary-200',
    secondary: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-sm gap-1.5',
    lg: 'px-3 py-1.5 text-base gap-2',
  };

  const roundedStyles = rounded ? 'rounded-full' : 'rounded-md';

  return (
    <span
      className={`
        inline-flex items-center font-medium border
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${roundedStyles}
        ${className}
      `}
      {...props}
    >
      {icon && (
        <span className="flex-shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

Badge.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(['success', 'warning', 'danger', 'info', 'primary', 'secondary']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  rounded: PropTypes.bool,
  icon: PropTypes.node,
  className: PropTypes.string,
};

/**
 * Status Badge - predefined badges for common statuses
 */
export function StatusBadge({ status, className = '' }) {
  const statusConfig = {
    confirme: { label: 'Confirmé', variant: 'success', icon: '✓' },
    en_attente: { label: 'En attente', variant: 'warning', icon: '⏳' },
    annule: { label: 'Annulé', variant: 'danger', icon: '✕' },
    termine: { label: 'Terminé', variant: 'secondary', icon: '✔' },
    actif: { label: 'Actif', variant: 'success', icon: '●' },
    inactif: { label: 'Inactif', variant: 'secondary', icon: '○' },
  };

  const config = statusConfig[status] || { label: status, variant: 'info' };

  return (
    <Badge 
      variant={config.variant} 
      className={className}
      icon={config.icon ? <span>{config.icon}</span> : null}
    >
      {config.label}
    </Badge>
  );
}

StatusBadge.propTypes = {
  status: PropTypes.string.isRequired,
  className: PropTypes.string,
};

/**
 * Count Badge - for notification counts
 */
export function CountBadge({ count, max = 99, className = '' }) {
  const displayCount = count > max ? `${max}+` : count;

  return (
    <span
      className={`
        inline-flex items-center justify-center
        min-w-[20px] h-5 px-1.5
        bg-red-600 text-white text-xs font-bold rounded-full
        ${className}
      `}
    >
      {displayCount}
    </span>
  );
}

CountBadge.propTypes = {
  count: PropTypes.number.isRequired,
  max: PropTypes.number,
  className: PropTypes.string,
};
