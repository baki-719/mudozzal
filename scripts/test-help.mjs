#!/usr/bin/env node
import { spawn } from 'child_process';

const proc = spawn('./node_modules/.bin/tsx', ['scraper.ts', '--help'], {
  cwd: process.cwd(),
  stdio: 'inherit'
});

proc.on('exit', (code) => {
  console.log('\nExit code:', code);
  process.exit(code);
});

setTimeout(() => {
  console.log('Timeout - killing process');
  proc.kill();
  process.exit(1);
}, 5000);
