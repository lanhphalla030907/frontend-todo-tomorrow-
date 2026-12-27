import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-[#6366F1] text-white hover:bg-[#4F46E5] focus-visible:ring-[#6366F1]/30 shadow-xs',
  secondary:
    'bg-white text-[#0F172A] border border-slate-200 hover:bg-slate-50 focus-visible:ring-slate-200 shadow-xs',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] focus-visible:ring-slate-200',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm rounded-xl gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

/**
 * Renders a single interactive anchor styled like Button, avoiding nested
 * <a><button> markup (invalid HTML and an accessibility problem).
 */
export function LandingButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const classes = `inline-flex items-center justify-center font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 cursor-pointer ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={classes} {...props}>
      {children}
    </a>
  );
}
