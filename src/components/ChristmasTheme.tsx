import { useEffect } from 'react';

export const ChristmasTheme = ({ children }: { children: React.ReactNode }) => {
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
    const active = saved !== null ? saved === 'true' : computeActive();

    // Toggle the class on <html> instead of swapping the wrapper element, so
    // React never unmounts and remounts the app tree (which wiped open forms).
    document.documentElement.classList.toggle('christmas-theme', active);
    return () => document.documentElement.classList.remove('christmas-theme');
  }, []);

  return <>{children}</>;
};
