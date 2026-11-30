const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function listMasters() {
  const files = fs.readdirSync(BRAIN_DIR).filter(f => f.endsWith('.jpg') && !f.startsWith('test_') && !f.startsWith('media_'));
  console.log(`Found ${files.length} studio master photos in brain dir:`);
  for (const f of files) {
    const stat = fs.statSync(path.join(BRAIN_DIR, f));
    console.log(`- ${f} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

listMasters().catch(console.error);
