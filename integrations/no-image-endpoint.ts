import type { AstroIntegration } from 'astro';

/** Every picture is made at build, so the live site must not resize images for anyone who asks (it would spend our
 *  function quota). `astro dev` keeps Astro's own endpoint: it draws the pictures there. */
export default (): AstroIntegration => ({
  name: 'shq:no-image-endpoint',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command === 'build') updateConfig({ image: { endpoint: { entrypoint: './src/lib/image-endpoint-closed.ts' } } });
    },
  },
});
