import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'browser.spec.ts',timeout:120000,use:{baseURL:'http://localhost:3000',actionTimeout:10000,viewport:{width:1440,height:1000},launchOptions:{executablePath:'/usr/bin/chromium',args:['--no-sandbox']}},reporter:'list'});
