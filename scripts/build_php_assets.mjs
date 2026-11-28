/**
 * File: scripts/build_php_assets.mjs
 * Purpose: Copy required Bootstrap 5, Bootstrap Icons (+ fonts), and Chart.js
 *          production assets from node_modules into public/vendor/ for live PHP pages.
 * Author: [Your Name / DIU ID]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const copies = [
  [
    'node_modules/bootstrap/dist/css/bootstrap.min.css',
    'public/vendor/bootstrap/bootstrap.min.css'
  ],
  [
    'node_modules/bootstrap/dist/js/bootstrap.bundle.min.js',
    'public/vendor/bootstrap/bootstrap.bundle.min.js'
  ],
  [
    'node_modules/bootstrap-icons/font/bootstrap-icons.min.css',
    'public/vendor/bootstrap-icons/bootstrap-icons.min.css'
  ],
  [
    'node_modules/bootstrap-icons/font/fonts/bootstrap-icons.woff',
    'public/vendor/bootstrap-icons/fonts/bootstrap-icons.woff'
  ],
  [
    'node_modules/bootstrap-icons/font/fonts/bootstrap-icons.woff2',
    'public/vendor/bootstrap-icons/fonts/bootstrap-icons.woff2'
  ],
  [
    'node_modules/chart.js/dist/chart.umd.min.js',
    'public/vendor/chartjs/chart.umd.min.js'
  ]
];

for (const [srcRel, destRel] of copies) {
  const src = path.join(root, srcRel);
  const dest = path.join(root, destRel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing npm asset source: ${srcRel}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

console.log(`Synced ${copies.length} vendor assets into public/vendor/.`);
