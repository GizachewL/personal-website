const $=s=>document.querySelector(s),V=$('#view');let user=null,socket=null,current=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const toast=t=>{$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)};
async function api(url,method='GET',body){const form=body instanceof FormData;const r=await fetch('/api'+url,{method,body:form?body:body&&JSON.stringify(body),headers:body&&!form?{'Content-Type':'application/json'}:{}});const d=await r.json();if(!r.ok){toast(d.error);throw Error(d.error)}return d}
const input=(n,label,type='text',extra='required')=>`<input name="${n}" type="${type}" placeholder="${label}" aria-label="${label}" ${extra}>`;
const form=(id,fields,btn)=>`<form data-form="${id}">${fields}<button>${btn}</button></form>`;
const btn=(act,id,label,v='')=>`<button data-act="${act}" data-id="${id}" data-v="${v}">${label}</button>`;
const kinds=['book','digital','physical','service','rental','job','barter'];
const select=(first='')=>`<select name="kind" aria-label="Category">${first}${kinds.map(k=>`<option>${k}</option>`).join('')}</select>`;
function setUser(u){user=u;$('#adminLink')?.remove();if(u&&u.role!=='user')$('#menu nav').lastElementChild.insertAdjacentHTML('beforeend','<a id="adminLink" href="#admin">Admin</a>');socket?.disconnect();socket=null;if(u){socket=io();socket.on('changed',id=>{if(location.hash==='#chat'&&current!==undefined){chats();if(id===current)messages()}else toast('New chat activity')})}}
async function market(q=''){const list=await api('/listings?'+q);$('#results').innerHTML=list.map(l=>`<article class="item">${l.image?`<img src="/api/files/${l.image}" alt="">`:''}<h3>${esc(l.title)}</h3><p>${l.kind}, ${l.price} ${esc(l.currency)} ${esc(l.location)}</p><p>${esc(l.description)}</p>
${user&&user.id!==l.seller?btn('order',l._id,'Order or offer')+btn('message',l.seller,'Message seller')+btn('report',l._id,'Report'):''}${user&&(user.id===l.seller||user.role!=='user')?btn('remove',l._id,'Delete'):''}</article>`).join('')||'<p>Nothing listed yet. Add the first item from Menu, Sell or offer.</p>'}
async function chats(){const cs=await api('/chats');const el=$('#chats');if(el)el.innerHTML=cs.map(c=>`<p>${btn('openChat',c._id,esc(c.title))}</p>`).join('')}
async function messages(){const ms=await api(`/chats/${current}/messages`),el=$('#msgs');if(!el)return;el.innerHTML=ms.map(m=>`<div class="msg ${m.sender===user.id?'me':''}">${esc(m.text)} ${m.file?`<a href="/api/files/${m.file}">${esc(m.fileName)}</a>`:''} <small>${new Date(m.at).toLocaleString()}</small> ${m.sender===user.id?btn('unsend',m.id,'Delete'):''}</div>`).join('');el.scrollTop=el.scrollHeight}
const pages={
 async market(){V.innerHTML=`<h1>Marketplace</h1>${form('search',input('q','Search','search','')+select('<option value="">All categories</option>'),'Search')}<div id="results" class="grid"></div>`;await market()},
 sell(){V.innerHTML='<h1>Sell or offer</h1>'+form('sell',input('title','Title')+select()+'<textarea name="description" placeholder="Description (for barter, say what you want)"></textarea>'+input('price','Price','number','min="0" step="any"')+input('currency','Currency, e.g. USD')+input('location','Location','text','')+'<label>Picture <input name="image" type="file" accept="image/*"></label><label>Digital file for buyers <input name="file" type="file"></label>','Publish')},
 async orders(){const os=await api('/orders');V.innerHTML='<h1>My orders</h1>'+(os.map(o=>`<div class="item"><b>${esc(o.title)}</b> (${o.mine?'selling':'buying'}): ${o.status}<p>${esc(o.offer)}</p>${o.status==='requested'?(o.mine?btn('status',o._id,'Accept','accepted')+btn('status',o._id,'Reject','rejected'):btn('status',o._id,'Cancel','cancelled')):''}${!o.mine&&o.status==='accepted'?btn('status',o._id,'Confirm received','completed'):''}${o.download?` <a href="/api/files/${o.download}">Download</a>`:''}</div>`).join('')||'<p>No orders yet.</p>')},
 async chat(){V.innerHTML=`<div class="chat-wrap"><aside class="side">${form('newChat',input('emails','Email(s) to chat with')+input('name','Group name (optional)','text',''),'Start chat')}<div id="chats"></div></aside><div class="room"><div id="msgs">Choose or start a chat.</div>${form('send',input('text','Message','text','')+'<input name="file" type="file" aria-label="Attach file">','Send')}</div></div>`;current=null;await chats()},
 contact(){V.innerHTML='<h1>Contact us</h1>'+form('contact',input('name','Your name')+input('email','Email','email')+'<textarea name="message" placeholder="Message" required></textarea>','Send message')},
 account(){V.innerHTML=user?`<h1>${esc(user.name)}</h1><p>${esc(user.email)}</p>${btn('logout','','Sign out')} <a href="/api/export">Download my data</a> ${btn('erase','','Delete my account')}`:'<h1>Sign in</h1>'+form('login',input('email','Email','email')+input('password','Password','password'),'Sign in')+'<h2>Create account</h2>'+form('register',input('name','Name')+input('email','Email','email')+input('password','Password (10+ characters)','password','required minlength="10"'),'Create account')},
 privacy(){V.innerHTML='<h1>Privacy</h1><p>We store your name, email, a hashed password, your listings, orders, messages and files. Messages are encrypted in our database but not end to end. We use one sign-in cookie and no trackers. You can download your data or delete your account under Account.</p>'},
 async admin(){const d=await api('/admin');V.innerHTML='<h1>Admin</h1><h2>Users</h2>'+d.users.map(u=>`<p>${esc(u.name)}, ${esc(u.email)} (${u.role}) ${u.role==='owner'?'':btn('ban',u._id,u.banned?'Unblock':'Block',u.banned?'':'1')}${user.role==='owner'&&u.role!=='owner'?btn('role',u._id,u.role==='admin'?'Remove admin':'Make admin',u.role==='admin'?'user':'admin'):''}</p>`).join('')+'<h2>Messages and reports</h2>'+d.tickets.map(t=>`<div class="item">${esc(t.name)} ${esc(t.email)}<p>${esc(t.message)}</p>${t.listing?'Listing '+t.listing+' '+btn('remove',t.listing,'Delete listing'):''}</div>`).join('')}
};
async function go(){let [p,kind]=(location.hash.slice(1)||'main').split('-');if(['sell','orders','chat','admin'].includes(p)&&!user){location.hash='account';return}
 if(p==='admin'&&user.role==='user')p='main';const page=pages[p];if(!page&&!['vision','categories','projects'].includes(p))p='main';document.body.dataset.page=p;
 document.querySelectorAll('main>section').forEach(s=>s.hidden=page?s.id!=='view':!(p==='main'?s.classList.contains('hero'):s.id===p));
 V.innerHTML='';scrollTo(0,0);if(page){await page();if(kind&&p==='market'){$('#view select').value=kind;await market('kind='+encodeURIComponent(kind))}}}
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,id=f.dataset.form,fd=new FormData(f),o=Object.fromEntries(fd);
 if(id==='search')return market(new URLSearchParams(o));
 if(id==='login'||id==='register'){setUser(await api('/'+id,'POST',o));location.hash='market';return}
 if(id==='sell'){await api('/listings','POST',fd);location.hash='market';return}
 if(id==='contact')await api('/contact','POST',o);
 if(id==='newChat'){current=(await api('/chats','POST',o)).id;await chats();await messages()}
 if(id==='send'){if(!current)return toast('Choose a chat first');await api(`/chats/${current}/messages`,'POST',fd)}
 f.reset();if(id==='contact')toast('Message sent')});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const {act,id,v}=b.dataset;
 if(act==='openChat'){current=id;return messages()}
 if(act==='unsend')return api('/messages/'+id,'DELETE');
 if(act==='message'){await api('/chats','POST',{seller:id});location.hash='chat';return}
 if(act==='order'){const offer=prompt('Your offer or note to the seller');if(offer===null)return;await api('/orders','POST',{listing:id,offer});return toast('Order sent')}
 if(act==='report'){const why=prompt('What is wrong with this listing?');if(!why)return;await api('/contact','POST',{name:user.name,email:user.email,message:why,listing:id});return toast('Report sent')}
 if(act==='remove'){if(!confirm('Delete this listing?'))return;await api('/listings/'+id,'DELETE')}
 if(act==='status')await api('/orders/'+id,'PATCH',{status:v});
 if(act==='ban')await api('/admin/users/'+id,'PATCH',{banned:!!v});
 if(act==='role')await api('/admin/users/'+id,'PATCH',{role:v});
 if(act==='logout'){await api('/logout','POST');setUser(null)}
 if(act==='erase'){if(!confirm('Permanently delete your account and data?'))return;await api('/me','DELETE');setUser(null)}
 go()});
window.onhashchange=go;
fetch('/api/me').then(r=>r.ok?r.json():null).then(u=>{setUser(u);go()});
