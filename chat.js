let socket = null;
let me = null;
let current = null;

const overlay = document.getElementById('overlay');
const joinBtn = document.getElementById('join-btn');
const nameInput = document.getElementById('name-input');
const userListEl = document.getElementById('user-list');
const messagesEl = document.getElementById('messages');
const msgForm = document.getElementById('msg-form');
const msgInput = document.getElementById('msg-input');
const currentChat = document.getElementById('current-chat');
const meEl = document.getElementById('me');

const chats = {}; // {username: [{from,msg}]}

function addMessage(user, from, text){
  if(!chats[user]) chats[user]=[];
  chats[user].push({from,text});
  renderMessages(user);
}

function renderMessages(user){
  messagesEl.innerHTML='';
  const list = chats[user]||[];
  list.forEach(m=>{
    const div = document.createElement('div');
    div.className = 'msg '+(m.from===me? 'me':'other');
    div.innerHTML = `<strong>${m.from}</strong><div>${escapeHtml(m.text)}</div>`;
    messagesEl.appendChild(div);
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(s){ return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

function setUserList(users){
  userListEl.innerHTML='';
  users.forEach(u=>{
    if(u===me) return;
    const el = document.createElement('div');
    el.className='user';
    el.textContent = u;
    el.onclick = ()=>{ current = u; currentChat.textContent = 'Chat with: '+u; renderMessages(u); };
    userListEl.appendChild(el);
  });
}

joinBtn.onclick = ()=>{
  const name = nameInput.value.trim();
  if(!name) return alert('Enter a name');
  me = name;
  overlay.style.display='none';
  meEl.textContent = 'You: '+me;
  socket = io();
  socket.on('connect', ()=>{
    socket.emit('register',{username:me});
  });
  socket.on('register_response', data=>{
    if(data.success){ setUserList(data.users); }
  });
  socket.on('user_list', users=>{ setUserList(users); });
  socket.on('new_private_message', d=>{
    const f = d.from; const text = d.message;
    addMessage(f,f,text);
    if(current!==f){ /* briefly highlight user */ }
  });
};

msgForm.addEventListener('submit', e=>{
  e.preventDefault();
  const text = msgInput.value.trim();
  if(!text) return;
  if(!current) return alert('Select a user to chat with');
  addMessage(current, me, text);
  socket.emit('private_message',{to: current, from: me, message: text});
  msgInput.value='';
});
