// Takes the place of Astro's /_image/ in builds (integrations/no-image-endpoint.ts).
export const prerender = false;
export const GET = () => new Response(null, { status: 404 });
