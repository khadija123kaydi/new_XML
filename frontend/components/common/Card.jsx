/**
 * ============================================
 * CARD COMPONENT
 * ============================================
 * 
 * Composant carte réutilisable avec header, contenu et actions
 */

'use client';

import PropTypes from 'prop-types';

/**
 * Card component for displaying content in a styled container
 * 
 * @param {Object} props
 * @param {string} props.title - Card title (optional)
 * @param {ReactNode} props.children - Card content
 * @param {ReactNode} props.actions - Action buttons/elements (optional)
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.variant - Card variant (default, bordered, elevated)
 * @param {boolean} props.hoverable - Add hover effect
 */
export default function Card({ 
  title, 
  children, 
  actions, 
  className = '',
  variant = 'default',
  hoverable = false,
  ...props 
}) {
  const baseStyles = 'bg-white rounded-xl overflow-hidden';
  
  const variantStyles = {
    default: 'border border-gray-200',
    bordered: 'border-2 border-gray-300',
    elevated: 'shadow-lg',
  };

  const hoverStyles = hoverable 
    ? 'hover:shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer' 
    : '';

  return (
    <div 
      className={`
        ${baseStyles} 
        ${variantStyles[variant]} 
        ${hoverStyles}
        ${className}
      `}
      {...props}
    >
      {/* Header */}
      {(title || actions) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900">
              {title}
            </h3>
          )}
          {actions && (
            <div className="flex items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        {children}
      </div>
    </div>
  );
}

Card.propTypes = {
  title: PropTypes.string,
  children: PropTypes.node.isRequired,
  actions: PropTypes.node,
  className: PropTypes.string,
  variant: PropTypes.oneOf(['default', 'bordered', 'elevated']),
  hoverable: PropTypes.bool,
};

/**
 * Simple Card variant without header
 */
export function SimpleCard({ children, className = '', ...props }) {
  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

SimpleCard.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

/**
 * Stat Card for displaying statistics
 */
export function StatCard({ title, value, icon, color = 'blue', trend, className = '' }) {
  const colorStyles = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    red: 'bg-red-100 text-red-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-shadow ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {trend && (
            <p className={`text-sm mt-2 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </p>
          )}
        </div>
        {icon && (
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${colorStyles[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

StatCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  icon: PropTypes.node,
  color: PropTypes.oneOf(['blue', 'green', 'red', 'yellow', 'purple', 'orange']),
  trend: PropTypes.number,
  className: PropTypes.string,
};
