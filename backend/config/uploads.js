const fs = require('fs');
const path = require('path');
const os = require('os');

const projectUploadsDir = path.join(__dirname, '..', '..', 'uploads');
const defaultDataRoot = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, 'MedCarePortal')
  : path.join(os.homedir(), '.medcare-portal');
const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(defaultDataRoot, 'uploads');
const medicinesDir = path.join(uploadsDir, 'medicines');
const prescriptionsDir = path.join(uploadsDir, 'prescriptions');

for (const directory of [uploadsDir, medicinesDir, prescriptionsDir]) {
  fs.mkdirSync(directory, { recursive: true });
}

// Migrate older project-local uploads once, so existing database image paths
// keep working after the project is extracted into a new folder.
function copyMissingFiles(source, destination) {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copyMissingFiles(from, to);
    else if (entry.isFile() && !fs.existsSync(to)) fs.copyFileSync(from, to);
  }
}
if (path.resolve(projectUploadsDir) !== path.resolve(uploadsDir)) {
  copyMissingFiles(projectUploadsDir, uploadsDir);
}

module.exports = { uploadsDir, medicinesDir, prescriptionsDir };
