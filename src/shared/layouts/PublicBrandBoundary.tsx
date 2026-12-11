import { useLayoutEffect } from 'react';
import { Outlet } from 'react-router-dom';

export function usePublicTheme() {
  useLayoutEffect(() => {
    document.body.classList.add('public-theme-active');
    return () => document.body.classList.remove('public-theme-active');
  }, []);
}

export const PublicBrandBoundary = () => {
  usePublicTheme();
  return <div className="public-experience min-h-screen"><Outlet /></div>;
};
