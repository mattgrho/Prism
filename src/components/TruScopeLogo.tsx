import prismLogoDark from '@/assets/prism-logo-dark.png';

interface PrismLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  onClick?: () => void;
  variant?: 'navy' | 'white';
}

export const PrismLogo = ({ 
  className = '',
  size = 'md',
  onClick,
  variant = 'navy'
}: PrismLogoProps) => {
  const sizeClasses = {
    sm: 'h-8',
    md: 'h-12',
    lg: 'h-16',
    xl: 'h-24',
    hero: 'h-32 md:h-40'
  };

  return (
    <div 
      className={`flex items-center ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <img 
        src={prismLogoDark}
        alt="Prism Intelligence"
        className={`${sizeClasses[size]} object-contain`}
      />
    </div>
  );
};

/** @deprecated Use PrismLogo instead */
export const ArcaneLogo = PrismLogo;
/** @deprecated Use PrismLogo instead */
export const TruScopeLogo = PrismLogo;
