// Is the owner logged in? The page asks this first to show the login form or the panel.
import type { APIRoute } from 'astro';
import { fail, isAdmin, json } from '../../../lib/wall/server';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  try {
    return json({ admin: await isAdmin(request) });
  } catch (e) {
    return fail('admin-session', e);
  }
};
