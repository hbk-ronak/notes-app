// IndexedDB setup
let db;
let currentThreadId = null;
let selectedCategory = 'Captured';
let starterMessage = null;
const DB_NAME = 'ChatNoteTaker';
const DB_VERSION = 1;
const CATEGORIES = {
    'Captured': 'What did you capture?',
    'Blocked': 'What\'s blocking you?',
    'Idea': 'What\'s your idea?',
    'Daily': 'What happened today?',
    'State': 'How are you feeling?'
};

async function initDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            
            if (!db.objectStoreNames.contains('threads')) {
                db.createObjectStore('threads', { keyPath: 'id' });
            }
            
            if (!db.objectStoreNames.contains('messages')) {
                const messageStore = db.createObjectStore('messages', { keyPath: 'id' });
                messageStore.createIndex('threadId', 'threadId', { unique: false });
            }
            
            if (!db.objectStoreNames.contains('appState')) {
                db.createObjectStore('appState', { keyPath: 'key' });
            }
        };
    });
}

function promisifyRequest(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function promisifyTransaction(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function createThread(firstMessage, category) {
    const id = Date.now().toString();
    const words = firstMessage.trim().split(/\s+/).slice(0, 5).join(' ');
    const title = words || firstMessage.substring(0, 50);
    const thread = {
        id,
        title,
        category,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messageCount: 0
    };
    
    const tx = db.transaction(['threads'], 'readwrite');
    const addRequest = tx.objectStore('threads').add(thread);
    await promisifyRequest(addRequest);
    await promisifyTransaction(tx);
    return id;
}

async function addMessage(threadId, content) {
    const message = {
        id: Date.now().toString() + Math.random(),
        threadId,
        content,
        role: 'user',
        timestamp: Date.now()
    };
    
    const tx = db.transaction(['messages', 'threads'], 'readwrite');
    tx.objectStore('messages').add(message);
    
    const thread = await promisifyRequest(tx.objectStore('threads').get(threadId));
    thread.updatedAt = Date.now();
    thread.messageCount++;
    tx.objectStore('threads').put(thread);
    
    await promisifyTransaction(tx);
    return message;
}

async function getThreads() {
    const tx = db.transaction(['threads'], 'readonly');
    const threads = await promisifyRequest(tx.objectStore('threads').getAll());
    return threads.sort((a, b) => b.updatedAt - a.updatedAt);
}

async function getMessages(threadId) {
    const tx = db.transaction(['messages'], 'readonly');
    const index = tx.objectStore('messages').index('threadId');
    const messages = await promisifyRequest(index.getAll(threadId));
    return messages.sort((a, b) => a.timestamp - b.timestamp);
}

async function saveAppState(key, value) {
    const tx = db.transaction(['appState'], 'readwrite');
    await promisifyRequest(tx.objectStore('appState').put({ key, value }));
}

async function getAppState(key) {
    const tx = db.transaction(['appState'], 'readonly');
    const result = await promisifyRequest(tx.objectStore('appState').get(key));
    return result?.value;
}

function autoResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
}

function handleKeyDown(event) {
    if (event.key === 'Enter' && event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const sendButton = document.getElementById('sendButton');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Disable button during send
    sendButton.disabled = true;
    
    // Add haptic feedback on mobile
    if ('vibrate' in navigator) {
        navigator.vibrate(10);
    }
    
    try {
        const isNewThread = !currentThreadId;
        
        switchToThreadState();
        
        if (isNewThread) {
            currentThreadId = await createThread(message, selectedCategory);
            await saveAppState('lastActiveThreadId', currentThreadId);
            
            if (starterMessage) {
                await addMessage(currentThreadId, starterMessage);
            }
        }
        
        const msg = await addMessage(currentThreadId, message);
        displayMessage(msg);
        
        input.value = '';
        input.style.height = 'auto';
        input.focus();  // Re-focus for continuous typing
        
        starterMessage = null;
        
        await loadSidebar();
        
        if (window.innerWidth <= 768) {
            document.getElementById('sidebar').classList.remove('open');
        }
    } catch (error) {
        console.error('Error sending message:', error);
    } finally {
        sendButton.disabled = false;
    }
}

function displayMessage(msg) {
    const chatArea = document.getElementById('chatArea');
    const userMessage = document.createElement('div');
    userMessage.className = 'message user';
    
    const content = typeof msg === 'string' ? msg : msg.content;
    const timestamp = typeof msg === 'object' ? formatTime(msg.timestamp) : formatTime(Date.now());
    
    userMessage.innerHTML = `
        <div class="message-content">
            <div class="message-text">${escapeHtml(content)}</div>
            <div class="message-meta">${timestamp}</div>
        </div>
    `;
    chatArea.appendChild(userMessage);
    
    // Improved scroll - use smooth scrolling with delay for better UX
    requestAnimationFrame(() => {
        chatArea.scrollTo({
            top: chatArea.scrollHeight,
            behavior: 'smooth'
        });
    });
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function loadSidebar() {
    const threads = await getThreads();
    const threadList = document.getElementById('threadList');
    threadList.innerHTML = '';
    
    if (threads.length === 0) {
        threadList.innerHTML = '<div class="no-threads">No conversations yet</div>';
        return;
    }
    
    threads.forEach(thread => {
        const threadEl = document.createElement('div');
        threadEl.className = 'thread' + (thread.id === currentThreadId ? ' active' : '');
        threadEl.setAttribute('role', 'listitem');
        threadEl.innerHTML = `
            <span class="thread-title">${escapeHtml(thread.title)}</span>
            <div class="thread-meta">
                <span class="thread-category">${thread.category}</span>
                <span class="thread-count">${thread.messageCount || 0}</span>
            </div>
            <div class="thread-actions">
                <button class="thread-action-btn" onclick="editThreadTitle('${thread.id}', event)" title="Edit" aria-label="Edit thread">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
                <button class="thread-action-btn" onclick="deleteThread('${thread.id}', event)" title="Delete" aria-label="Delete thread">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        `;
        threadEl.onclick = (e) => {
            if (!e.target.closest('.thread-action-btn')) {
                loadThread(thread.id);
            }
        };
        threadList.appendChild(threadEl);
    });
}

async function loadThread(threadId) {
    currentThreadId = threadId;
    starterMessage = null;
    await saveAppState('lastActiveThreadId', threadId);
    
    const tx = db.transaction(['threads'], 'readonly');
    const thread = await promisifyRequest(tx.objectStore('threads').get(threadId));
    selectedCategory = thread.category || 'Captured';
    
    const messages = await getMessages(threadId);
    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = '';
    
    messages.forEach(msg => {
        displayMessage(msg);
    });
    
    await loadSidebar();
    switchToThreadState();
    
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
    }
}

async function deleteThread(threadId, event) {
    event.stopPropagation();
    
    const tx = db.transaction(['threads'], 'readonly');
    const thread = await promisifyRequest(tx.objectStore('threads').get(threadId));
    
    if (!confirm(`Delete "${thread.title}"? All messages will be permanently deleted.`)) {
        return;
    }
    
    const deleteTx = db.transaction(['threads', 'messages'], 'readwrite');
    
    const messagesIndex = deleteTx.objectStore('messages').index('threadId');
    const messages = await promisifyRequest(messagesIndex.getAll(threadId));
    
    for (const msg of messages) {
        await promisifyRequest(deleteTx.objectStore('messages').delete(msg.id));
    }
    
    await promisifyRequest(deleteTx.objectStore('threads').delete(threadId));
    
    if (currentThreadId === threadId) {
        currentThreadId = null;
        await saveAppState('lastActiveThreadId', null);
        switchToEmptyState();
    }
    
    await loadSidebar();
}

async function editThreadTitle(threadId, event) {
    event.stopPropagation();
    
    const tx = db.transaction(['threads'], 'readonly');
    const thread = await promisifyRequest(tx.objectStore('threads').get(threadId));
    
    const newTitle = prompt('Edit thread title:', thread.title);
    if (!newTitle || !newTitle.trim()) return;
    
    thread.title = newTitle.trim();
    const updateTx = db.transaction(['threads'], 'readwrite');
    await promisifyRequest(updateTx.objectStore('threads').put(thread));
    
    await loadSidebar();
}

function switchToEmptyState() {
    const main = document.getElementById('mainContainer');
    const chatArea = document.getElementById('chatArea');
    main.className = 'main empty-state';
    chatArea.innerHTML = '';
    document.getElementById('chatInput').value = '';
    document.getElementById('chatInput').style.height = 'auto';
    starterMessage = null;
}

function switchToThreadState() {
    const main = document.getElementById('mainContainer');
    main.className = 'main thread-state';
}

function selectCategory(category, event) {
    selectedCategory = category;
    starterMessage = CATEGORIES[category];
    
    // Update ARIA states
    document.querySelectorAll('.category-pill').forEach(pill => {
        pill.classList.remove('active');
        pill.setAttribute('aria-checked', 'false');
    });
    event.target.classList.add('active');
    event.target.setAttribute('aria-checked', 'true');
    
    switchToThreadState();
    
    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = '';
    
    const starterMsg = {
        content: starterMessage,
        timestamp: Date.now()
    };
    displayMessage(starterMsg);
    
    const input = document.getElementById('chatInput');
    input.value = '';
    
    // Better focus with delay to ensure keyboard shows
    setTimeout(() => {
        input.focus();
    }, 100);
    
    // Announce to screen readers
    announceToScreenReader(`${category} category selected`);
}

function newChat() {
    currentThreadId = null;
    starterMessage = null;
    saveAppState('lastActiveThreadId', null);
    switchToEmptyState();
    loadSidebar();
    
    selectedCategory = 'Captured';
    document.querySelectorAll('.category-pill').forEach(pill => {
        pill.classList.remove('active');
    });
    document.querySelector('.category-pill').classList.add('active');
    
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const isOpen = sidebar.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', isOpen);
}

// Toast notification system
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Screen reader announcements
function announceToScreenReader(message) {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    document.body.appendChild(announcement);
    setTimeout(() => announcement.remove(), 1000);
}

async function initialize() {
    try {
        await initDatabase();
        await loadSidebar();
        
        const lastThreadId = await getAppState('lastActiveThreadId');
        if (lastThreadId) {
            const tx = db.transaction(['threads'], 'readonly');
            const thread = await promisifyRequest(tx.objectStore('threads').get(lastThreadId));
            if (thread) {
                await loadThread(lastThreadId);
            } else {
                switchToEmptyState();
            }
        } else {
            switchToEmptyState();
        }
        
        // Add smart focus - only on desktop or when user expects it
        if (window.innerWidth > 768) {
            document.getElementById('chatInput').focus();
        }
    } catch (error) {
        console.error('Initialization error:', error);
        switchToEmptyState();
    }
}

document.addEventListener('click', function(event) {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    
    if (window.innerWidth <= 768 && 
        sidebar.classList.contains('open') && 
        !sidebar.contains(event.target) && 
        !menuToggle.contains(event.target)) {
        sidebar.classList.remove('open');
    }
});

// PWA Install Prompt Handling
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // Optionally show a custom install button here
});

window.addEventListener('appinstalled', () => {
    console.log('PWA installed successfully');
    deferredPrompt = null;
});

// Register service worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed:', err));
    });
}

// Handle virtual keyboard visibility for better mobile UX
if ('visualViewport' in window) {
    const viewport = window.visualViewport;
    const inputContainer = document.getElementById('mainContainer');
    
    function handleViewportChange() {
        const viewportHeight = viewport.height;
        const windowHeight = window.innerHeight;
        const keyboardHeight = windowHeight - viewportHeight;
        
        if (keyboardHeight > 100) {
            // Keyboard is open
            inputContainer.style.paddingBottom = `${keyboardHeight}px`;
        } else {
            // Keyboard is closed
            inputContainer.style.paddingBottom = '';
        }
    }
    
    viewport.addEventListener('resize', handleViewportChange);
    viewport.addEventListener('scroll', handleViewportChange);
}

// Fallback for older browsers - handle window resize
let lastHeight = window.innerHeight;
window.addEventListener('resize', () => {
    const currentHeight = window.innerHeight;
    const diff = lastHeight - currentHeight;
    
    // Keyboard likely opened (screen got shorter)
    if (diff > 150 && window.innerWidth <= 768) {
        const chatArea = document.getElementById('chatArea');
        setTimeout(() => {
            chatArea.scrollTo({
                top: chatArea.scrollHeight,
                behavior: 'smooth'
            });
        }, 300);
    }
    
    lastHeight = currentHeight;
});

// Make input wrapper clickable to focus textarea
window.addEventListener('DOMContentLoaded', () => {
    const inputWrapper = document.querySelector('.input-wrapper');
    if (inputWrapper) {
        inputWrapper.addEventListener('click', (e) => {
            if (e.target.classList.contains('input-wrapper')) {
                document.getElementById('chatInput').focus();
            }
        });
    }
});

// Enhanced keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Escape to close sidebar on mobile
    if (e.key === 'Escape') {
        const sidebar = document.getElementById('sidebar');
        if (sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
            document.querySelector('.menu-toggle').setAttribute('aria-expanded', 'false');
            announceToScreenReader('Sidebar closed');
        }
    }
    
    // Ctrl/Cmd + N for new chat
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        newChat();
        announceToScreenReader('New chat started');
    }
    
    // Ctrl/Cmd + K to toggle sidebar
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        toggleSidebar();
    }
});

// Arrow key navigation for category pills
document.addEventListener('DOMContentLoaded', () => {
    const categoryPills = document.getElementById('categoryPills');
    if (categoryPills) {
        categoryPills.addEventListener('keydown', (e) => {
            const pills = Array.from(document.querySelectorAll('.category-pill'));
            const currentIndex = pills.findIndex(p => p === document.activeElement);
            
            if (currentIndex === -1) return;
            
            let nextIndex;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                nextIndex = (currentIndex + 1) % pills.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                nextIndex = (currentIndex - 1 + pills.length) % pills.length;
            }
            
            if (nextIndex !== undefined) {
                pills[nextIndex].focus();
            }
        });
    }
});

initialize();

