import { renderToString } from 'react-dom/server';
import App from './App';
import { getAllStaticRoutes, getRouteMeta } from './utils/seo';

export { getAllStaticRoutes, getRouteMeta };

export function renderRoute(route: string): string {
  return renderToString(<App initialPath={route} />);
}
