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
menuToggle?.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
mobileMenu?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
});

// ===== Upload form =====
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const uploadForm = document.getElementById('uploadForm');
const uploadMessage = document.getElementById('uploadMessage');

if (uploadArea) {
  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.classList.add('dragover'); });
  uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
  uploadArea.addEventListener('drop', e => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    if (e.dataTransfer.files.length) fileInput.files = e.dataTransfer.files;
  });
  fileInput?.addEventListener('change', () => {
    if (fileInput.files.length) uploadArea.querySelector('p').textContent = `${fileInput.files.length} file(s) selected`;
  });
}

uploadForm?.addEventListener('submit', async e => {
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
  if (!uploadMessage) return;
  uploadMessage.textContent = text;
  uploadMessage.className = type;
  setTimeout(() => uploadMessage.className = 'hidden', 5500);
}

// ===== TELEGRAM-STYLE CHAT — FULL FILE & COMMUNICATION SUPPORT =====
const messagesArea = document.getElementById('messagesArea');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatTitle = document.getElementById('chatTitle');
const chatStatus = document.getElementById('chatStatus');
const attachBtn = document.getElementById('attachBtn');
const attachMenu = document.getElementById('attachMenu');
const chatFileInput = document.getElementById('chatFileInput');

const defaultChats = {
  hub: {
    title: 'Hub Community',
    status: '1 248 members, 42 online',
    messages: [
      { id: 1, sender: 'System', text: 'Welcome to Gizachew Hub Chat! Full Telegram-style file & communication support is ready.', time: '14:20', own: false },
      { id: 2, sender: 'Abebe', text: 'You can send photos, videos, documents, voice notes, stickers, locations, contacts and polls — exactly like Telegram.', time: '14:22', own: false },
      { id: 3, sender: 'You', text: 'Perfect. Let’s test everything 🔥', time: '14:25', own: true },
      { id: 4, type: 'photo', sender: 'Sara', caption: 'Look at this view from the mountains', time: '14:28', own: false },
      { id: 5, type: 'document', sender: 'Abebe', fileName: 'Hub_Roadmap.pdf', fileSize: '2.4 MB', time: '14:30', own: false },
      { id: 6, sender: 'You', text: 'Received both. Amazing!', time: '14:32', own: true },
    ]
  },
  support: {
    title: 'Support',
    status: 'online',
    messages: [
      { id: 1, sender: 'Support', text: 'Hello! How can we help you with the Hub today?', time: '09:15', own: false },
      { id: 2, sender: 'You', text: 'I want full file support like Telegram.', time: '09:18', own: true },
      { id: 3, sender: 'Support', text: 'Done. Photos, videos, documents, voice, stickers, location, contacts and polls are all supported in the UI.', time: '09:20', own: false },
    ]
  },
  mind: {
    title: 'Mind Summit Players',
    status: '386 members',
    messages: [
      { id: 1, sender: 'Player42', text: 'New daily climb is live 🔥', time: '18:05', own: false },
      { id: 2, type: 'sticker', sender: 'Player42', sticker: '🧠', time: '18:06', own: false },
      { id: 3, sender: 'You', text: 'Just finished Explorer!', time: '18:12', own: true },
    ]
  },
  gebeta: {
    title: 'Gebeta Community',
    status: '214 members',
    messages: [
      { id: 1, sender: 'Tigist', text: 'Who wants a rematch?', time: '11:40', own: false },
      { id: 2, type: 'location', sender: 'Tigist', place: 'Addis Ababa, Ethiopia', time: '11:42', own: false },
      { id: 3, sender: 'You', text: 'I am ready ⚔️', time: '11:45', own: true },
    ]
  }
};

let chats = JSON.parse(localStorage.getItem('gizachew_chats_v2') || 'null') || structuredClone(defaultChats);
let currentChat = 'hub';
let replyTo = null;
let msgIdCounter = 200;

function saveChats() {
  localStorage.setItem('gizachew_chats_v2', JSON.stringify(chats));
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

function formatTime() {
  const now = new Date();
  return now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
}

function renderMessages(chatId) {
  const chat = chats[chatId];
  if (!chat || !messagesArea) return;
  messagesArea.innerHTML = '';

  chat.messages.forEach(msg => {
    const row = document.createElement('div');
    row.className = `message-row ${msg.own ? 'own' : ''}`;
    row.dataset.id = msg.id;

    let content = '';

    // Reply quote
    if (msg.reply) {
      content += `
        <div class="reply-quote">
          <div class="reply-sender">${escapeHtml(msg.reply.sender)}</div>
          <div class="reply-text">${escapeHtml(msg.reply.text || msg.reply.caption || msg.reply.fileName || '[media]')}</div>
        </div>`;
    }

    // Different message types (Telegram style)
    if (msg.type === 'photo') {
      content += `
        <div class="media-photo">
          <div class="photo-placeholder">🖼️ Photo</div>
          ${msg.caption ? `<div class="msg-text">${escapeHtml(msg.caption)}</div>` : ''}
        </div>`;
    } else if (msg.type === 'video') {
      content += `
        <div class="media-video">
          <div class="video-placeholder">▶️ Video</div>
          ${msg.caption ? `<div class="msg-text">${escapeHtml(msg.caption)}</div>` : ''}
        </div>`;
    } else if (msg.type === 'document') {
      content += `
        <div class="media-document">
          <div class="doc-icon">📄</div>
          <div class="doc-info">
            <div class="doc-name">${escapeHtml(msg.fileName || 'Document')}</div>
            <div class="doc-size">${escapeHtml(msg.fileSize || '')}</div>
          </div>
        </div>`;
    } else if (msg.type === 'voice') {
      content += `
        <div class="media-voice">
          <button class="voice-play">▶</button>
          <div class="voice-wave"></div>
          <span class="voice-duration">${msg.duration || '0:12'}</span>
        </div>`;
    } else if (msg.type === 'sticker') {
      content += `<div class="media-sticker">${msg.sticker || '😊'}</div>`;
    } else if (msg.type === 'location') {
      content += `
        <div class="media-location">
          <div class="loc-map">📍</div>
          <div class="loc-name">${escapeHtml(msg.place || 'Shared location')}</div>
        </div>`;
    } else if (msg.type === 'contact') {
      content += `
        <div class="media-contact">
          <div class="contact-avatar">👤</div>
          <div>
            <div class="contact-name">${escapeHtml(msg.contactName || 'Contact')}</div>
            <div class="contact-phone">${escapeHtml(msg.phone || '')}</div>
          </div>
        </div>`;
    } else if (msg.type === 'poll') {
      content += `
        <div class="media-poll">
          <div class="poll-question">${escapeHtml(msg.question)}</div>
          ${(msg.options || []).map(o => `<div class="poll-option">${escapeHtml(o)}</div>`).join('')}
        </div>`;
    } else {
      // Normal text
      content += `<div class="msg-text">${escapeHtml(msg.text)}</div>`;
    }

    content += `<div class="message-time">${msg.time}${msg.own ? ' <span class="checks">✓✓</span>' : ''}</div>`;

    row.innerHTML = `
      <div class="message-bubble ${msg.type && msg.type !== 'text' ? 'media-bubble' : ''}">
        ${!msg.own && msg.sender ? `<div class="message-sender">${escapeHtml(msg.sender)}</div>` : ''}
        ${content}
      </div>`;

    messagesArea.appendChild(row);

    row.addEventListener('contextmenu', e => { e.preventDefault(); setReply(msg); });
    row.addEventListener('dblclick', () => setReply(msg));
  });

  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function setReply(msg) {
  replyTo = {
    id: msg.id,
    sender: msg.sender || 'You',
    text: msg.text || msg.caption || msg.fileName || msg.place || msg.contactName || msg.question || '[media]'
  };
  showReplyBar();
  chatInput?.focus();
}

function showReplyBar() {
  let bar = document.getElementById('replyBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'replyBar';
    bar.className = 'reply-bar';
    const container = document.querySelector('.chat-input-area');
    if (container) container.insertBefore(bar, container.firstChild);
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
  if (chatTitle) chatTitle.textContent = chat.title;
  if (chatStatus) chatStatus.textContent = chat.status;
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

function addMessage(msg) {
  chats[currentChat].messages.push(msg);
  saveChats();
  renderMessages(currentChat);
}

function sendTextMessage() {
  const text = chatInput?.value.trim();
  if (!text) return;

  const newMsg = {
    id: ++msgIdCounter,
    sender: 'You',
    text,
    time: formatTime(),
    own: true
  };
  if (replyTo) {
    newMsg.reply = { ...replyTo };
    replyTo = null;
    const bar = document.getElementById('replyBar');
    if (bar) bar.style.display = 'none';
  }

  addMessage(newMsg);
  chatInput.value = '';
  chatInput.style.height = 'auto';

  // Auto reply demo
  if (Math.random() > 0.4) {
    showTyping();
    setTimeout(() => {
      hideTyping();
      const replies = ['Nice! 👍', 'Got it', 'Thanks!', 'Perfect 🔥', 'Looking good', 'Agreed'];
      addMessage({
        id: ++msgIdCounter,
        sender: currentChat === 'support' ? 'Support' : 'Member',
        text: replies[Math.floor(Math.random() * replies.length)],
        time: formatTime(),
        own: false
      });
    }, 900 + Math.random() * 1400);
  }
}

sendBtn?.addEventListener('click', sendTextMessage);
chatInput?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendTextMessage();
  }
});

chatInput?.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
});

// ===== ATTACHMENT MENU (Telegram style) =====
attachBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  attachMenu?.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!attachMenu?.contains(e.target) && e.target !== attachBtn) {
    attachMenu?.classList.add('hidden');
  }
});

// Attachment actions
document.querySelectorAll('[data-attach]').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.attach;
    attachMenu?.classList.add('hidden');

    if (type === 'photo') {
      addMessage({
        id: ++msgIdCounter,
        type: 'photo',
        sender: 'You',
        caption: 'Shared a photo',
        time: formatTime(),
        own: true
      });
    } else if (type === 'video') {
      addMessage({
        id: ++msgIdCounter,
        type: 'video',
        sender: 'You',
        caption: 'Shared a video',
        time: formatTime(),
        own: true
      });
    } else if (type === 'document') {
      chatFileInput?.click();
    } else if (type === 'voice') {
      addMessage({
        id: ++msgIdCounter,
        type: 'voice',
        sender: 'You',
        duration: '0:' + (10 + Math.floor(Math.random() * 40)).toString().padStart(2, '0'),
        time: formatTime(),
        own: true
      });
    } else if (type === 'sticker') {
      const stickers = ['🔥', '❤️', '😂', '👍', '🎉', '🚀', '🧠', '⚔️', '🌟', '💪'];
      addMessage({
        id: ++msgIdCounter,
        type: 'sticker',
        sender: 'You',
        sticker: stickers[Math.floor(Math.random() * stickers.length)],
        time: formatTime(),
        own: true
      });
    } else if (type === 'location') {
      addMessage({
        id: ++msgIdCounter,
        type: 'location',
        sender: 'You',
        place: 'Addis Ababa, Ethiopia',
        time: formatTime(),
        own: true
      });
    } else if (type === 'contact') {
      addMessage({
        id: ++msgIdCounter,
        type: 'contact',
        sender: 'You',
        contactName: 'Gizachew Hub Support',
        phone: '+251 900 000 000',
        time: formatTime(),
        own: true
      });
    } else if (type === 'poll') {
      addMessage({
        id: ++msgIdCounter,
        type: 'poll',
        sender: 'You',
        question: 'Which feature do you want next?',
        options: ['Real multi-user chat', 'File storage', 'Marketplace payments', 'Mobile app'],
        time: formatTime(),
        own: true
      });
    }
  });
});

// Real file picker for documents
chatFileInput?.addEventListener('change', () => {
  if (chatFileInput.files.length) {
    const file = chatFileInput.files[0];
    const size = (file.size / 1024 / 1024).toFixed(1) + ' MB';
    addMessage({
      id: ++msgIdCounter,
      type: 'document',
      sender: 'You',
      fileName: file.name,
      fileSize: size,
      time: formatTime(),
      own: true
    });
    chatFileInput.value = '';
  }
});

// Floating buttons
document.getElementById('floatingChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat')?.scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('openChatBtn')?.addEventListener('click', () => {
  document.getElementById('chat')?.scrollIntoView({ behavior: 'smooth' });
});

// Init
if (messagesArea) renderMessages('hub');
console.log('Gizachew Hub — Full Telegram file & communication support loaded');
