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

// ===== TELEGRAM-STYLE CHAT =====
const messagesArea = document.getElementById('messagesArea');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatTitle = document.getElementById('chatTitle');
const chatStatus = document.getElementById('chatStatus');

const chats = {
  hub: {
    title: 'Hub Community',
    status: '1 248 members, 42 online',
    messages: [
      { sender: 'System', text: 'Welcome to Gizachew Hub Chat! This looks and feels exactly like Telegram.', time: '14:20', own: false },
      { sender: 'Abebe', text: 'This is amazing 🔥 When can we upload real files?', time: '14:22', own: false },
      { sender: 'You', text: 'The full backend is the next step. For now enjoy the exact interface!', time: '14:25', own: true },
      { sender: 'Sara', text: 'Love the dark mode and the bubbles. Feels native.', time: '14:28', own: false },
      { sender: 'You', text: 'Thanks! You can keep chatting here — messages stay in your browser.', time: '14:32', own: true },
    ]
  },
  support: {
    title: 'Support',
    status: 'online',
    messages: [
      { sender: 'Support', text: 'Hello! How can we help you with the Hub today?', time: '09:15', own: false },
      { sender: 'You', text: 'I want to know when real multi-user chat will be ready.', time: '09:18', own: true },
      { sender: 'Support', text: 'Real-time multi-user chat needs a backend (WebSockets + database). The UI is already complete and ready to connect.', time: '09:20', own: false },
    ]
  },
  mind: {
    title: 'Mind Summit Players',
    status: '386 members',
    messages: [
      { sender: 'Player42', text: 'New daily climb is live 🔥 Who beat Master level today?', time: '18:05', own: false },
      { sender: 'You', text: 'Just finished Explorer — going for Thinker next!', time: '18:12', own: true },
    ]
  },
  gebeta: {
    title: 'Gebeta Community',
    status: '214 members',
    messages: [
      { sender: 'Tigist', text: 'Who wants a rematch on the traditional board?', time: '11:40', own: false },
      { sender: 'You', text: 'I am ready. Let’s go ⚔️', time: '11:45', own: true },
    ]
  }
};

let currentChat = 'hub';

function renderMessages(chatId) {
  const chat = chats[chatId];
  messagesArea.innerHTML = '';
  chat.messages.forEach(msg => {
    const row = document.createElement('div');
    row.className = `message-row ${msg.own ? 'own' : ''}`;
    row.innerHTML = `
      <div class="message-bubble">
        ${!msg.own ? `<div class="message-sender">${msg.sender}</div>` : ''}
        <div>${escapeHtml(msg.text)}</div>
        <div class="message-time">${msg.time}</div>
      </div>`;
    messagesArea.appendChild(row);
  });
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function switchChat(chatId) {
  currentChat = chatId;
  const chat = chats[chatId];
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

function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  const now = new Date();
  const time = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

  chats[currentChat].messages.push({
    sender: 'You',
    text,
    time,
    own: true
  });

  chatInput.value = '';
  chatInput.style.height = 'auto';
  renderMessages(currentChat);

  // Simple auto-reply for demo feel
  if (Math.random() > 0.4) {
    setTimeout(() => {
      const replies = [
        'Nice!',
        'Got it 👍',
        'Thanks for sharing!',
        'Looking forward to the full version.',
        'This chat already feels like Telegram 🔥'
      ];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      const t = new Date();
      const tm = t.getHours().toString().padStart(2, '0') + ':' + t.getMinutes().toString().padStart(2, '0');
      chats[currentChat].messages.push({
        sender: currentChat === 'support' ? 'Support' : 'Member',
        text: reply,
        time: tm,
        own: false
      });
      renderMessages(currentChat);
    }, 900 + Math.random() * 1200);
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

// Floating button & open chat buttons
document.getElementById('floatingChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('openChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
});

// Init
renderMessages('hub');

console.log('Gizachew Hub + Telegram-style Chat loaded');
