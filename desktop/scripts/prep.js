'use strict';
/* يجهّز الأيقونة للبناء من أيقونة البرنامج نفسه */
const fs = require('node:fs');
const path = require('node:path');
const D = path.join(__dirname, '..');
fs.mkdirSync(path.join(D, 'build'), { recursive: true });
fs.copyFileSync(path.join(D, '..', 'public', 'icon-512.png'), path.join(D, 'build', 'icon.png'));
fs.copyFileSync(path.join(D, '..', 'public', 'icon-512.png'), path.join(D, 'icon.png'));
console.log('ready');
