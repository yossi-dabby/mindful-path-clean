import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests/paddle',
  use:{baseURL:'http://127.0.0.1:5194', screenshot:'only-on-failure',
    launchOptions:{executablePath: process.env.PADDLE_LOCAL_CHROMIUM || undefined}},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 5194 --strictPort',port:5194},
  projects:[{name:'desktop',use:{viewport:{width:1360,height:880}}},
    {name:'mobile',use:{viewport:{width:390,height:844}}}],
});
