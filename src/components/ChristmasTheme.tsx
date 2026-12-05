import { useEffect, useState } from 'react';

export const ChristmasTheme = ({ children }: { children: React.ReactNode }) => {
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    // Auto-activate between Dec 1 - Jan 7
    const computeActive = () => {
      const now = new Date();
      const month = now.getMonth();
      const day = now.getDate();
      return (month === 11 && day >= 1) || (month === 0 && day <= 7);
    };

    // Check localStorage for manual override
    const saved = localStorage.getItem('christmasTheme');
    if (saved !== null) {
      setIsActive(saved === 'true');
    } else {
      setIsActive(computeActive());
    }
  }, []);

  if (!isActive) return <>{children}</>;

  return <div className="christmas-theme">{children}</div>;
};
