
document.addEventListener('DOMContentLoaded',()=>{
  const login=document.getElementById('login-form');
  const register=document.getElementById('register-form');
  const submit=async(form,url,payload,successPath)=>{
    const button=form.querySelector('button[type="submit"],button');const message=document.getElementById('auth-message');button.disabled=true;
    try{const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(payload)});const data=await response.json();if(!response.ok||!data.success)throw new Error(data.message||'Request failed');location.href=successPath}
    catch(error){message.textContent=error.message;message.style.color='#c74758'}finally{button.disabled=false}
  };
  login?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(login);submit(login,'/api/auth/login',{email:f.get('email'),password:f.get('password')},'/')});
  register?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(register);submit(register,'/api/auth/register',Object.fromEntries(f.entries()),'/')});
});
