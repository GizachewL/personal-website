// ===== Theme =====
const themeToggle = document.getElementById('themeToggle');
const html = document.documentElement;
const savedTheme = localStorage.getItem('theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
  html.classList.add('dark');
  themeToggle.innerHTML = '<span class="text-lg">☀️</span>';
}

themeToggle.addEventListener('click', () => {
  html.classList.toggle('dark');
  const isDark = html.classList.contains('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  themeToggle.innerHTML = isDark ? '<span class="text-lg">☀️</span>' : '<span class="text-lg">🌙</span>';
});

// ===== Mobile menu =====
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');
menuToggle.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
mobileMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
});

// ===== Upload =====
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const uploadForm = document.getElementById('uploadForm');
const uploadMessage = document.getElementById('uploadMessage');

uploadArea.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.classList.add('dragover'); });
uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  if (e.dataTransfer.files.length) fileInput.files = e.dataTransfer.files;
});
fileInput.addEventListener('change', () => {
  if (fileInput.files.length) uploadArea.querySelector('p').textContent = `${fileInput.files.length} file(s) selected`;
});

uploadForm.addEventListener('submit', async e => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  const category = document.getElementById('category').value;
  const description = document.getElementById('description').value.trim();
  const agree = document.getElementById('agree').checked;

  if (!title || !category || !description || !agree || !fileInput.files.length) {
    showUploadMsg('Please fill all required fields and select at least one file.', 'error');
    return;
  }
  showUploadMsg('Uploading…', 'success');
  await new Promise(r => setTimeout(r, 1100));
  showUploadMsg('✓ Contribution received! (Demo — real uploads need backend storage.)', 'success');
  uploadForm.reset();
  uploadArea.querySelector('p').textContent = 'Click or drag & drop your file here';
  fileInput.value = '';
});

function showUploadMsg(text, type) {
  uploadMessage.textContent = text;
  uploadMessage.className = type;
  setTimeout(() => uploadMessage.className = 'hidden', 5500);
}

// ===== TELEGRAM-STYLE CHAT (enhanced) =====
const messagesArea = document.getElementById('messagesArea');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatTitle = document.getElementById('chatTitle');
const chatStatus = document.getElementById('chatStatus');

const defaultChats = {
  hub: {
    title: 'Hub Community',
    status: '1 248 members, 42 online',
    messages: [
      { id: 1, sender: 'System', text: 'Welcome to Gizachew Hub Chat! This looks and feels exactly like Telegram.', time: '14:20', own: false },
      { id: 2, sender: 'Abebe', text: 'This is amazing 🔥 When can we upload real files?', time: '14:22', own: false },
      { id: 3, sender: 'You', text: 'The full backend is the next step. For now enjoy the exact interface!', time: '14:25', own: true },
      { id: 4, sender: 'Sara', text: 'Love the dark mode and the bubbles. Feels native.', time: '14:28', own: false },
      { id: 5, sender: 'You', text: 'Thanks! You can keep chatting here — messages stay in your browser.', time: '14:32', own: true },
    ]
  },
  support: {
    title: 'Support',
    status: 'online',
    messages: [
      { id: 1, sender: 'Support', text: 'Hello! How can we help you with the Hub today?', time: '09:15', own: false },
      { id: 2, sender: 'You', text: 'I want to know when real multi-user chat will be ready.', time: '09:18', own: true },
      { id: 3, sender: 'Support', text: 'Real-time multi-user chat needs a backend (WebSockets + database). The UI is already complete and ready to connect.', time: '09:20', own: false },
    ]
  },
  mind: {
    title: 'Mind Summit Players',
    status: '386 members',
    messages: [
      { id: 1, sender: 'Player42', text: 'New daily climb is live 🔥 Who beat Master level today?', time: '18:05', own: false },
      { id: 2, sender: 'You', text: 'Just finished Explorer — going for Thinker next!', time: '18:12', own: true },
    ]
  },
  gebeta: {
    title: 'Gebeta Community',
    status: '214 members',
    messages: [
      { id: 1, sender: 'Tigist', text: 'Who wants a rematch on the traditional board?', time: '11:40', own: false },
      { id: 2, sender: 'You', text: 'I am ready. Let’s go ⚔️', time: '11:45', own: true },
    ]
  }
};

// Load from localStorage or use defaults
let chats = JSON.parse(localStorage.getItem('gizachew_chats') || 'null') || structuredClone(defaultChats);
let currentChat = 'hub';
let replyTo = null; // {id, sender, text}
let msgIdCounter = 100;

function saveChats() {
  localStorage.setItem('gizachew_chats', JSON.stringify(chats));
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderMessages(chatId) {
  const chat = chats[chatId];
  if (!chat) return;
  messagesArea.innerHTML = '';

  chat.messages.forEach(msg => {
    const row = document.createElement('div');
    row.className = `message-row ${msg.own ? 'own' : ''}`;
    row.dataset.id = msg.id;

    let replyHtml = '';
    if (msg.reply) {
      replyHtml = `
        <div class="reply-quote">
          <div class="reply-sender">${escapeHtml(msg.reply.sender)}</div>
          <div class="reply-text">${escapeHtml(msg.reply.text)}</div>
        </div>`;
    }

    row.innerHTML = `
      <div class="message-bubble">
        ${!msg.own ? `<div class="message-sender">${escapeHtml(msg.sender)}</div>` : ''}
        ${replyHtml}
        <div class="msg-text">${escapeHtml(msg.text)}</div>
        <div class="message-time">${msg.time}${msg.own ? ' <span class="checks">✓✓</span>' : ''}</div>
      </div>`;
    messagesArea.appendChild(row);

    // Long-press / right-click to reply (desktop)
    row.addEventListener('contextmenu', e => {
      e.preventDefault();
      setReply(msg);
    });

    // Double-click to reply (mobile friendly)
    row.addEventListener('dblclick', () => setReply(msg));
  });

  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function setReply(msg) {
  replyTo = { id: msg.id, sender: msg.sender, text: msg.text.slice(0, 80) };
  showReplyBar();
  chatInput.focus();
}

function showReplyBar() {
  let bar = document.getElementById('replyBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'replyBar';
    bar.className = 'reply-bar';
    const inputContainer = chatInput.parentElement.parentElement;
    inputContainer.insertBefore(bar, inputContainer.firstChild);
  }
  if (replyTo) {
    bar.innerHTML = `
      <div class="reply-bar-content">
        <div class="reply-bar-line"></div>
        <div>
          <div class="reply-bar-sender">${escapeHtml(replyTo.sender)}</div>
          <div class="reply-bar-text">${escapeHtml(replyTo.text)}</div>
        </div>
      </div>
      <button id="cancelReply" class="cancel-reply">✕</button>`;
    bar.style.display = 'flex';
    document.getElementById('cancelReply').onclick = () => {
      replyTo = null;
      bar.style.display = 'none';
    };
  } else {
    bar.style.display = 'none';
  }
}

function switchChat(chatId) {
  currentChat = chatId;
  replyTo = null;
  const bar = document.getElementById('replyBar');
  if (bar) bar.style.display = 'none';

  const chat = chats[chatId];
  if (!chat) return;
  chatTitle.textContent = chat.title;
  chatStatus.textContent = chat.status;
  renderMessages(chatId);

  document.querySelectorAll('.chat-conv').forEach(el => {
    el.classList.toggle('active', el.dataset.chat === chatId);
  });
}

document.querySelectorAll('.chat-conv').forEach(el => {
  el.addEventListener('click', () => switchChat(el.dataset.chat));
});

function showTyping() {
  let typing = document.getElementById('typingIndicator');
  if (!typing) {
    typing = document.createElement('div');
    typing.id = 'typingIndicator';
    typing.className = 'typing-indicator';
    typing.innerHTML = '<span></span><span></span><span></span>';
    messagesArea.appendChild(typing);
  }
  typing.style.display = 'flex';
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function hideTyping() {
  const typing = document.getElementById('typingIndicator');
  if (typing) typing.style.display = 'none';
}

function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  const now = new Date();
  const time = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

  const newMsg = {
    id: ++msgIdCounter,
    sender: 'You',
    text,
    time,
    own: true
  };
  if (replyTo) {
    newMsg.reply = { ...replyTo };
    replyTo = null;
    const bar = document.getElementById('replyBar');
    if (bar) bar.style.display = 'none';
  }

  chats[currentChat].messages.push(newMsg);
  saveChats();

  chatInput.value = '';
  chatInput.style.height = 'auto';
  renderMessages(currentChat);

  // Typing + auto-reply for demo realism
  if (Math.random() > 0.35) {
    showTyping();
    setTimeout(() => {
      hideTyping();
      const replies = [
        'Nice! 👍',
        'Got it',
        'Thanks for sharing!',
        'Looking forward to the full version.',
        'This chat already feels exactly like Telegram 🔥',
        'Agreed!',
        'Let’s keep building this hub together.',
        'Perfect 👌'
      ];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      const t = new Date();
      const tm = t.getHours().toString().padStart(2, '0') + ':' + t.getMinutes().toString().padStart(2, '0');
      chats[currentChat].messages.push({
        id: ++msgIdCounter,
        sender: currentChat === 'support' ? 'Support' : (currentChat === 'hub' ? 'Member' : 'Player'),
        text: reply,
        time: tm,
        own: false
      });
      saveChats();
      renderMessages(currentChat);
    }, 800 + Math.random() * 1600);
  }
}

sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Auto-grow textarea
chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
});

// Floating + open chat buttons
document.getElementById('floatingChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('openChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
});

// Simple search in conversation list
const searchInput = document.getElementById('chatSearch');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase();
    document.querySelectorAll('.chat-conv').forEach(el => {
      const name = el.querySelector('.font-medium')?.textContent.toLowerCase() || '';
      el.style.display = name.includes(q) ? 'flex' : 'none';
    });
  });
}

// Init
renderMessages('hub');
console.log('Gizachew Hub + Enhanced Telegram-style Chat loaded');
