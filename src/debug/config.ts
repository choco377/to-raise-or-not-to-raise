/**
 * DEVELOPMENT ONLY: the admin / scene selection panel.
 *
 * The panel never appears on the published site. In local development (`npm run dev`) it
 * appears when ADMIN_IN_DEVELOPMENT is true: a small "Admin" button in the top-right
 * corner of every scene (and Shift + D). Set it to false to hide it locally too.
 *
 * (For testing a production build with the panel: `VITE_ADMIN=true npm run build`.)
 */
export const ADMIN_IN_DEVELOPMENT = true;

export const ADMIN_ENABLED = (import.meta.env.DEV && ADMIN_IN_DEVELOPMENT) || import.meta.env.VITE_ADMIN === 'true';
