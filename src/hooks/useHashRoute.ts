import { useCallback, useEffect, useState } from 'react';

export type Route = 'home' | 'unir' | 'dividir' | 'comprimir' | 'imagenes';
const ROUTES: Route[] = ['home', 'unir', 'dividir', 'comprimir', 'imagenes'];

const read = (): Route => {
  const r = window.location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.includes(r) ? r : 'home';
};

/** Minimal hash router so the browser back button works between tools. */
export function useHashRoute(): [Route, (r: Route) => void] {
  // Always start on the home screen: loaded files don't survive a reload anyway.
  const [route, setRoute] = useState<Route>('home');

  useEffect(() => {
    if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((r: Route) => {
    window.location.hash = r === 'home' ? '/' : `/${r}`;
  }, []);

  return [route, navigate];
}
