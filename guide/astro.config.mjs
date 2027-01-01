import starlight from '@astrojs/starlight';
import { defineConfig, passthroughImageService } from 'astro/config';

const REPOSITORY = 'https://github.com/Hemant-Agrawal/RicheButler';
const group = (label, folder, pages) => ({ label, items: pages.map(page => `${folder}/${page}`) });

export default defineConfig({
  site: 'https://hemant-agrawal.github.io',
  base: '/RicheButler/docs',
  trailingSlash: 'always',
  // The pictures are already small WebP files.
  image: { service: passthroughImageService() },
  integrations: [
    starlight({
      title: 'RicheButler',
      logo: { src: '../site/images/icon.svg', alt: '' },
      favicon: '/icon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: REPOSITORY }],
      editLink: { baseUrl: `${REPOSITORY}/edit/develop/guide/` },
      lastUpdated: true,
      customCss: ['./src/styles/theme.css'],
      sidebar: [
        { label: 'Overview', link: '/' },
        group('Get started', 'start', ['what-is-richebutler', 'install', 'first-steps', 'other-ways', 'key-ideas']),
        group('Everyday money', 'money', [
          'accounts',
          'transactions',
          'import-statements',
          'kept-statements',
          'import-wallet',
          'read-scans',
          'read-with-ai',
          'bank-messages',
          'bank-mail',
          'review-and-rules',
          'categories',
          'tags-and-files',
          'refunds',
          'check-balance',
          'currencies',
          'reports',
          'dashboards',
          'bank-check',
          'export',
        ]),
        group('Plan ahead', 'plan', ['bills-and-sips', 'calendar', 'budgets', 'goals']),
        group('Everything you own', 'wealth', ['net-worth', 'loans', 'mutual-funds', 'stocks', 'brokers', 'demat']),
        group('Cards', 'cards', ['card-details', 'card-rewards']),
        group('Family and friends', 'together', ['family-spaces', 'friends', 'splitting', 'handover', 'history']),
        group('Phone', 'phone', ['get-the-app', 'install-on-phone']),
        group('AI assistants', 'assistants', ['connect', 'what-they-can-do']),
        group('Run the server', 'server', [
          'settings',
          'https',
          'people-and-features',
          'backups',
          'restore',
          'update',
          'change-secret',
          'commands',
          'api',
          'security',
          'attacks',
          'troubleshooting',
        ]),
        group('Help', 'help', ['faq', 'words', 'contribute']),
      ],
    }),
  ],
});
