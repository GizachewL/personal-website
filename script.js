// Theme toggle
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

// Mobile menu
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');

menuToggle.addEventListener('click', () => {
  mobileMenu.classList.toggle('hidden');
});

mobileMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
});

// Upload area
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const uploadForm = document.getElementById('uploadForm');
const uploadMessage = document.getElementById('uploadMessage');

uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  if (e.dataTransfer.files.length) {
    fileInput.files = e.dataTransfer.files;
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length) {
    uploadArea.querySelector('p').textContent = `${fileInput.files.length} file(s) selected`;
  }
});

// Form submission (demo only)
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const title = document.getElementById('title').value.trim();
  const category = document.getElementById('category').value;
  const description = document.getElementById('description').value.trim();
  const agree = document.getElementById('agree').checked;

  if (!title || !category || !description || !agree || !fileInput.files.length) {
    showMessage('Please fill all required fields and select at least one file.', 'error');
    return;
  }

  // Simulate upload
  showMessage('Uploading…', 'success');
  await new Promise(r => setTimeout(r, 1200));

  showMessage('✓ Contribution received! (Demo only — real uploads need a backend with storage & moderation.)', 'success');
  uploadForm.reset();
  uploadArea.querySelector('p').textContent = 'Click or drag & drop your file here';
  fileInput.value = '';
});

function showMessage(text, type) {
  uploadMessage.textContent = text;
  uploadMessage.className = type;
  setTimeout(() => {
    uploadMessage.className = 'hidden';
  }, 6000);
}

// Smooth active nav on scroll (simple)
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const top = section.offsetTop - 120;
    if (pageYOffset >= top) current = section.getAttribute('id');
  });
});

console.log('Gizachew Hub loaded — Universal Digital Platform vision');
