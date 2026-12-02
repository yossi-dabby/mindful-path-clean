import { defineConfig } from '@playwright/test';
import baseline from './playwright.config';

export default defineConfig({
  ...baseline,
  projects: baseline.projects?.filter(project => ['web-desktop', 'mobile-390x844'].includes(project.name || '')).map(project => ({
    ...project,
    use: { ...project.use, launchOptions: process.env.RUNTIME_AUDIT_CHROMIUM_PATH
      ? { executablePath: process.env.RUNTIME_AUDIT_CHROMIUM_PATH } : {} },
  })),
});
