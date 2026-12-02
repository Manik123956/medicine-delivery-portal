const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..', '..');
const backendDir = path.join(root, 'backend');
const publicDir = path.join(root, 'frontend', 'public');
const required = ['index.html','login.html','register.html','medicines.html','medicine-details.html','cart.html','checkout.html','my-orders.html','contact.html','profile.html','wishlist.html','admin.html'];
let failures = [];
for (const file of required) if (!fs.existsSync(path.join(publicDir,file))) failures.push(`Missing page: ${file}`);
const loginHtml = fs.readFileSync(path.join(publicDir, 'login.html'), 'utf8');
if (!loginHtml.includes('data-toggle-password=\"login-password\"')) failures.push('Customer login password visibility toggle is missing');
if (!fs.existsSync(path.join(publicDir, 'images', 'medicine-placeholder.svg'))) failures.push('Medicine image fallback is missing');
const orderController = fs.readFileSync(path.join(backendDir, 'controllers', 'orderController.js'), 'utf8');
const orderModel = fs.readFileSync(path.join(backendDir, 'models', 'Order.js'), 'utf8');
if (!orderController.includes('statusHistory:[{ status:') || !orderController.includes('awaiting manual payment verification')) failures.push('Order creation must persist its initial status history with the order');
if (!orderController.includes('Order was saved successfully') || !orderController.includes('if (!createdOrder)')) failures.push('Order persistence must not be rolled back by secondary cart/log failures');
if (!orderController.includes('stock:-item.quantity') || !orderController.includes("status:'out_of_stock'")) failures.push('Successful checkout must decrement stock, and mark zero-stock medicines out of stock');
if (!orderModel.includes('user: 1, createdAt: -1')) failures.push('Order history compound index is missing');
const wishlistController = fs.readFileSync(path.join(backendDir, 'controllers', 'wishlistController.js'), 'utf8');
if (!wishlistController.includes('req.user._id') || !wishlistController.includes('mongoose.Types.ObjectId.isValid')) failures.push('Wishlist add validation/auth handling is missing');
function walk(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x => x.isDirectory() ? walk(path.join(dir,x.name)) : [path.join(dir,x.name)]);
}
for (const file of [...walk(backendDir), ...walk(publicDir)].filter(x => x.endsWith('.js') && !x.includes(`${path.sep}node_modules${path.sep}`))) {
  try { execFileSync(process.execPath,['--check',file],{stdio:'pipe'}); }
  catch (e) { failures.push(`JavaScript syntax error: ${path.relative(root,file)}\n${e.stderr?.toString()||e.message}`); }
}
for (const file of fs.readdirSync(publicDir).filter(x=>x.endsWith('.html'))) {
  const html=fs.readFileSync(path.join(publicDir,file),'utf8');
  for (const match of html.matchAll(/(?:src|href)=["'](?:\/)?(css\/[^"'#?]+|js\/[^"'#?]+)["']/g)) {
    if (!fs.existsSync(path.join(publicDir,match[1]))) failures.push(`Missing asset ${match[1]} referenced by ${file}`);
  }
}
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log(`Smoke test passed: ${required.length} pages, JavaScript syntax and local assets verified.`);
