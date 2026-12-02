document.addEventListener('DOMContentLoaded', () => {
  const message = document.getElementById('auth-message');
  const show = (text, ok=false) => { message.textContent = text; message.style.color = ok ? '#178452' : '#c74758'; };
  document.getElementById('forgot-form')?.addEventListener('submit', async (event) => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true; button.textContent = 'Sending…';
    try { const email = new FormData(form).get('email'); const response = await fetch('/api/auth/forgot-password', { method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body:JSON.stringify({email}) }); const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.message || 'Unable to send reset link.'); show(data.message, true); }
    catch (error) { show(error.message); } finally { button.disabled = false; button.textContent = 'Send reset link'; }
  });
  document.getElementById('reset-form')?.addEventListener('submit', async (event) => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form)); if (values.password !== values.confirmPassword) return show('Passwords do not match.');
    const button = form.querySelector('button'); button.disabled = true; button.textContent = 'Updating…';
    try { const response = await fetch('/api/auth/reset-password', { method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body:JSON.stringify({token:new URLSearchParams(location.search).get('token'), password:values.password}) }); const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.message || 'Unable to reset password.'); show(data.message, true); form.reset(); setTimeout(() => location.href='/login', 1800); }
    catch (error) { show(error.message); } finally { button.disabled = false; button.textContent = 'Update password'; }
  });
});