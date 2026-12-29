// Runs after `vite build`: hosts look for the not-found page in 404.html.
import { renameSync, rmdirSync } from 'node:fs';

renameSync('build/nao-encontrada/index.html', 'build/404.html');
rmdirSync('build/nao-encontrada');
