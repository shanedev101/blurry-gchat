import fs from 'fs';
import { execSync } from 'child_process';

try {
  const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf-8'));
  const zipName = `${pkg.name}-v${pkg.version}.zip`;

  console.log('Building production extension...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log(`Packaging extension into ${zipName}...`);

  if (fs.existsSync(zipName)) {
    fs.unlinkSync(zipName);
  }

  // Zipped from inside dist: the store needs manifest.json at the root of the zip.
  execSync(`npx bestzip ../${zipName} *`, { cwd: 'dist', stdio: 'inherit' });
  console.log(`Done: ${zipName}`);
} catch (error) {
  console.error('Packaging failed:', error);
  process.exit(1);
}
