/**
 * Event Service
 * Handles all event listeners and user interactions
 */

import { CONFIG } from '../config.js';
import { debounce, isMobile, escapeHtml } from '../utils.js';

// How long to wait for a send before showing a timeout error
const SEND_TIMEOUT_MS = 10000;

export class EventService {
    constructor(stateService, databaseService, uiService, elements) {
        this.stateService = stateService;
        this.databaseService = databaseService;
        this.uiService = uiService;
        this.elements = elements;

        // Track visual viewport offset for keyboard avoidance
        this._viewportOffset = 0;
        // Track whether keyboard is open (for modal positioning)
        this._keyboardVisible = false;
        // Swipe tracking for sidebar
        this._swipeStartX = null;
        this._swipeStartY = null;
    }

    // ==================== INITIALISATION ====================

    initializeEventListeners() {
        const el = this.elements;

        // Input
        el.chatInput.addEventListener('keydown', this._handleKeyDown.bind(this));
        el.chatInput.addEventListener('input', () => this.uiService.autoResize(el.chatInput));

        // Send
        el.sendButton.addEventListener('click', this._sendMessage.bind(this));

        // New chat
        el.newChatBtn.addEventListener('click', this._newChat.bind(this));

        // Sidebar toggle
        el.menuToggle.addEventListener('click', () => this.uiService.toggleSidebar());

        // Sidebar backdrop — tap to close
        const backdrop = document.getElementById('sidebarBackdrop');
        if (backdrop) {
            backdrop.addEventListener('click', () => this.uiService.closeSidebar());
        }

        // Thread header back button — go back to sidebar on mobile
        const backBtn = document.getElementById('threadHeaderBack');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                this.uiService.toggleSidebar();
            });
        }

        // Search
        el.searchInput.addEventListener('input',
            debounce((e) => this._filterThreads(e.target.value), 200)
        );

        // Thread list — event delegation
        el.threadList.addEventListener('click', this._handleThreadListClick.bind(this));

        // Category pills — event delegation
        el.categoryPills.addEventListener('click', this._handleCategoryClick.bind(this));
        el.categoryPills.addEventListener('keydown', this._handleCategoryKeydown.bind(this));

        // Modal overlay
        el.modalOverlay.addEventListener('click', () => this.uiService.closeModal());

        // Modal cancel buttons
        const cancelDelete = document.getElementById('cancelDeleteBtn');
        const cancelEdit = document.getElementById('cancelEditBtn');
        if (cancelDelete) cancelDelete.addEventListener('click', () => this.uiService.closeModal());
        if (cancelEdit) cancelEdit.addEventListener('click', () => this.uiService.closeModal());

        // Modal confirm buttons
        el.confirmDeleteBtn.addEventListener('click', this._handleDeleteConfirm.bind(this));
        el.confirmEditBtn.addEventListener('click', this._handleEditConfirm.bind(this));

        // Edit modal input — enter to save, escape to close
        el.editTitleInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); this._handleEditConfirm(); }
            else if (e.key === 'Escape') { this.uiService.closeModal(); }
        });

        // Input wrapper click → focus textarea
        el.inputWrapper.addEventListener('click', (e) => {
            if (e.target === el.inputWrapper) el.chatInput.focus();
        });

        // Tap on chat area → dismiss keyboard
        el.chatArea.addEventListener('click', () => {
            if (document.activeElement === el.chatInput) {
                el.chatInput.blur();
            }
        });

        // Scroll on chat area → dismiss keyboard
        el.chatArea.addEventListener('touchstart', () => {
            if (document.activeElement === el.chatInput) {
                el.chatInput.blur();
            }
        }, { passive: true });

        // Global keyboard shortcuts
        document.addEventListener('keydown', this._handleGlobalKeydown.bind(this));

        // PWA install prompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.stateService.set('deferredPrompt', e);
        });

        // ==================== VISUAL VIEWPORT (keyboard avoidance) ====================
        this._initVisualViewport();

        // ==================== SWIPE GESTURES (sidebar) ====================
        this._initSwipeGestures();
    }

    // ==================== VISUAL VIEWPORT ====================
    /*
     * Strategy:
     * - The app shell is position:fixed and fills the screen.
     * - When the keyboard opens, visualViewport.height shrinks.
     * - We translate the bottom-bar up by the difference so it always
     *   sits just above the keyboard — identical to how iMessage behaves.
     * - We also update the toast container bottom offset.
     * - We reposition the modal if the keyboard is open.
     */

    _initVisualViewport() {
        if (!window.visualViewport) return;

        const onViewportChange = () => {
            const vv = window.visualViewport;
            const windowHeight = window.innerHeight;
            const vvHeight = vv.height;
            const vvOffsetTop = vv.offsetTop;

            // How much the keyboard has pushed the viewport up
            const keyboardHeight = windowHeight - vvHeight - vvOffsetTop;
            const offset = Math.max(0, keyboardHeight);

            this._viewportOffset = offset;
            this._keyboardVisible = offset > CONFIG.UI.THRESHOLDS.KEYBOARD_HEIGHT;

            // Translate the bottom-bar up by the keyboard height
            const bottomBar = document.getElementById('bottomBar');
            if (bottomBar) {
                bottomBar.style.transform = offset > 0
                    ? `translateY(-${offset}px)`
                    : '';
            }

            // Keep toast above the bottom bar
            document.documentElement.style.setProperty(
                '--toast-bottom',
                `${offset + 90}px`
            );

            // Modal keyboard awareness
            this.uiService.setModalKeyboardVisible(this._keyboardVisible);
        };

        window.visualViewport.addEventListener('resize', onViewportChange);
        window.visualViewport.addEventListener('scroll', onViewportChange);
    }

    // ==================== SWIPE GESTURES ====================
    /*
     * Left-edge swipe → open sidebar.
     * Right-swipe when sidebar open → close sidebar.
     */

    _initSwipeGestures() {
        const EDGE_THRESHOLD = 24; // px from left edge to start open swipe
        const MIN_SWIPE_DISTANCE = 60;
        const MAX_VERTICAL_DRIFT = 60;

        document.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            this._swipeStartX = touch.clientX;
            this._swipeStartY = touch.clientY;
        }, { passive: true });

        document.addEventListener('touchend', (e) => {
            if (this._swipeStartX === null) return;

            const touch = e.changedTouches[0];
            const dx = touch.clientX - this._swipeStartX;
            const dy = Math.abs(touch.clientY - this._swipeStartY);

            const sidebarOpen = this.elements.sidebar.classList.contains('open');

            // Swipe right from left edge → open
            if (!sidebarOpen && this._swipeStartX <= EDGE_THRESHOLD
                && dx >= MIN_SWIPE_DISTANCE && dy < MAX_VERTICAL_DRIFT) {
                this.uiService.toggleSidebar();
            }

            // Swipe left when sidebar open → close
            if (sidebarOpen && dx <= -MIN_SWIPE_DISTANCE && dy < MAX_VERTICAL_DRIFT) {
                this.uiService.closeSidebar();
            }

            this._swipeStartX = null;
            this._swipeStartY = null;
        }, { passive: true });
    }

    // ==================== INPUT HANDLING ====================

    _handleKeyDown(event) {
        // Enter (without Shift) = send on both mobile and desktop
        // Shift+Enter = new line
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this._sendMessage();
        }
    }

    // ==================== SEND MESSAGE ====================

    async _sendMessage() {
        const input = this.elements.chatInput;
        const sendButton = this.elements.sendButton;
        const message = input.value.trim();

        if (!message) return;

        if (message.length > CONFIG.VALIDATION.MAX_MESSAGE_LENGTH) {
            this.uiService.showToast('Message too long', 'error');
            return;
        }

        // Set loading state
        sendButton.disabled = true;
        sendButton.classList.add('loading');

        if ('vibrate' in navigator) navigator.vibrate(10);

        // Timeout guard
        let timedOut = false;
        const timeoutId = setTimeout(() => {
            timedOut = true;
            sendButton.disabled = false;
            sendButton.classList.remove('loading');
            this.uiService.showToast('Send timed out — try again', 'error');
        }, SEND_TIMEOUT_MS);

        try {
            const isNewThread = !this.stateService.get('currentThreadId');

            this.uiService.switchToThreadState();

            if (isNewThread) {
                const selectedCategory = this.stateService.get('selectedCategory');
                const threadId = await this.databaseService.createThread(message, selectedCategory);
                this.stateService.set('currentThreadId', threadId);
                await this.databaseService.saveAppState('lastActiveThreadId', threadId);

                // Persist the starter message (already displayed as system bubble)
                const starterMessage = this.stateService.get('starterMessage');
                if (starterMessage) {
                    await this.databaseService.addMessage(threadId, starterMessage);
                }
            }

            if (timedOut) return;

            const msg = await this.databaseService.addMessage(
                this.stateService.get('currentThreadId'),
                message
            );

            if (timedOut) return;

            clearTimeout(timeoutId);

            this.uiService.displayMessage(msg, { animate: true, isSystem: false });

            input.value = '';
            input.style.height = 'auto';
            // Return focus to input — don't blur (user wants to keep typing)
            input.focus();

            this.stateService.set('starterMessage', null);

            // Scroll after the message has painted
            this.uiService.scrollToBottom(true);

            await this._loadSidebar();

            // Update header in case this was a new thread
            await this._refreshThreadHeader();

            if (isMobile()) {
                this.uiService.closeSidebar();
            }
        } catch (error) {
            if (!timedOut) {
                clearTimeout(timeoutId);
                console.error('Error sending message:', error);
                this.uiService.showToast('Failed to send message', 'error');
            }
        } finally {
            if (!timedOut) {
                sendButton.disabled = false;
                sendButton.classList.remove('loading');
            }
        }
    }

    // ==================== LOAD SIDEBAR ====================

    async _loadSidebar() {
        try {
            const threads = await this.databaseService.getThreads();
            this.stateService.set('allThreadsData', threads);

            if (this.elements.searchInput) {
                this.elements.searchInput.value = '';
            }

            this.uiService.renderThreads(threads);
        } catch (error) {
            console.error('Error loading sidebar:', error);
            this.uiService.showToast('Failed to load conversations', 'error');
        }
    }

    // ==================== LOAD THREAD ====================

    async _loadThread(threadId) {
        try {
            this.stateService.set('currentThreadId', threadId);
            this.stateService.set('starterMessage', null);
            await this.databaseService.saveAppState('lastActiveThreadId', threadId);

            const thread = await this.databaseService.getThread(threadId);
            if (!thread) throw new Error('Thread not found');

            this.stateService.set('selectedCategory', thread.tag);
            this.uiService.updateCategoryPills(thread.tag);

            const messages = await this.databaseService.getMessages(threadId);

            this.uiService.switchToThreadState();
            this.uiService.resetMessageState();

            // Clear existing messages
            this.elements.chatArea.querySelectorAll('.message, .date-separator, .conversation-start').forEach(m => m.remove());

            // Conversation start indicator
            const startIndicator = document.createElement('div');
            startIndicator.className = 'conversation-start';
            startIndicator.textContent = 'Start of conversation';
            this.elements.chatArea.appendChild(startIndicator);

            // Render all messages without animation (bulk load)
            messages.forEach(msg => {
                this.uiService.displayMessage(msg, { animate: false, isSystem: false });
            });

            // Scroll to bottom instantly (no animation — user just switched thread)
            this.uiService.scrollToBottom(false);

            // Update mobile header
            this.uiService.updateThreadHeader(thread.title, thread.tag);

            await this._loadSidebar();

            if (isMobile()) {
                this.uiService.closeSidebar();
            }

            if (!isMobile()) {
                this.elements.chatInput.focus();
            }
        } catch (error) {
            console.error('Error loading thread:', error);
            this.uiService.showToast('Failed to load thread', 'error');
        }
    }

    // ==================== NEW CHAT ====================

    async _newChat() {
        this.stateService.reset();
        await this.databaseService.saveAppState('lastActiveThreadId', null);

        this.uiService.switchToEmptyState();
        this.elements.chatInput.value = '';
        this.elements.chatInput.style.height = 'auto';

        this.uiService.updateCategoryPills('captured');

        await this._loadSidebar();

        if (isMobile()) {
            this.uiService.closeSidebar();
        }

        if (!isMobile()) {
            this.elements.chatInput.focus();
        }

        this.uiService.announceToScreenReader('New chat started');
    }

    // ==================== THREAD HEADER (mobile) ====================

    async _refreshThreadHeader() {
        const threadId = this.stateService.get('currentThreadId');
        if (!threadId) return;
        try {
            const thread = await this.databaseService.getThread(threadId);
            if (thread) this.uiService.updateThreadHeader(thread.title, thread.tag);
        } catch (_) { /* best-effort */ }
    }

    // ==================== FILTER THREADS ====================

    _filterThreads(searchTerm) {
        const allThreads = this.stateService.get('allThreadsData');
        const term = searchTerm.toLowerCase().trim();

        if (!term) {
            this.uiService.renderThreads(allThreads);
            return;
        }

        const filtered = allThreads.filter(thread =>
            thread.title.toLowerCase().includes(term) ||
            thread.tag.toLowerCase().includes(term)
        );

        this.uiService.renderThreads(filtered);

        if (filtered.length === 0) {
            this.elements.threadList.innerHTML =
                `<div class="no-threads">No results for "${escapeHtml(searchTerm)}"</div>`;
        }
    }

    // ==================== THREAD LIST CLICKS ====================

    _handleThreadListClick(event) {
        const threadEl = event.target.closest('[data-thread-id]');
        if (!threadEl) return;

        const threadId = threadEl.dataset.threadId;
        const actionBtn = event.target.closest('.thread-action-btn');

        if (actionBtn) {
            event.stopPropagation();
            const action = actionBtn.dataset.action;
            if (action === 'delete') this._showDeleteModal(threadId);
            else if (action === 'edit') this._showEditModal(threadId);
        } else {
            this._loadThread(threadId);
        }
    }

    // ==================== CATEGORY PILLS ====================

    _handleCategoryClick(event) {
        const pill = event.target.closest('.category-pill');
        if (!pill) return;
        const category = pill.textContent.trim().toLowerCase();
        this._selectCategory(category);
    }

    _handleCategoryKeydown(event) {
        const pills = Array.from(this.elements.categoryPills.querySelectorAll('.category-pill'));
        const currentIndex = pills.findIndex(p => p === document.activeElement);
        if (currentIndex === -1) return;

        let nextIndex;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            event.preventDefault();
            nextIndex = (currentIndex + 1) % pills.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            event.preventDefault();
            nextIndex = (currentIndex - 1 + pills.length) % pills.length;
        }

        if (nextIndex !== undefined) pills[nextIndex].focus();
    }

    _selectCategory(category) {
        this.stateService.set('selectedCategory', category);
        this.stateService.set('starterMessage', CONFIG.CATEGORIES[category]);

        this.uiService.updateCategoryPills(category);

        // Move to thread state to show the message area
        this.uiService.switchToThreadState();
        this.uiService.resetMessageState();

        // Clear old messages
        this.elements.chatArea.querySelectorAll('.message, .date-separator, .conversation-start').forEach(m => m.remove());

        // Render the system prompt bubble — left-aligned, visually distinct
        const starterMsg = {
            text: CONFIG.CATEGORIES[category],
            sentAt: Date.now()
        };
        this.uiService.displayMessage(starterMsg, { animate: true, isSystem: true });
        this.uiService.scrollToBottom(false);

        this.elements.chatInput.value = '';

        // Focus input after a brief delay (keyboard animation settles)
        setTimeout(() => {
            this.elements.chatInput.focus();
        }, CONFIG.UI.TIMEOUTS.FOCUS_DELAY);

        this.uiService.announceToScreenReader(`${category} category selected`);
    }

    // ==================== DELETE MODAL ====================

    async _showDeleteModal(threadId) {
        try {
            const thread = await this.databaseService.getThread(threadId);
            if (!thread) return;
            this.uiService.openModal('deleteModal', { threadTitle: thread.title });
            this.elements.confirmDeleteBtn.dataset.threadId = threadId;
        } catch (error) {
            console.error('Error showing delete modal:', error);
            this.uiService.showToast('Failed to open delete dialog', 'error');
        }
    }

    async _handleDeleteConfirm() {
        const threadId = this.elements.confirmDeleteBtn.dataset.threadId;
        if (!threadId) return;

        try {
            await this.databaseService.deleteThread(threadId);

            if (this.stateService.get('currentThreadId') === threadId) {
                this.stateService.reset();
                await this.databaseService.saveAppState('lastActiveThreadId', null);
                this.uiService.switchToEmptyState();
            }

            await this._loadSidebar();
            this.uiService.closeModal();
            this.uiService.showToast('Thread deleted', 'success');
            this.uiService.announceToScreenReader('Thread deleted successfully');
        } catch (error) {
            console.error('Error deleting thread:', error);
            this.uiService.showToast('Failed to delete thread', 'error');
        }
    }

    // ==================== EDIT MODAL ====================

    async _showEditModal(threadId) {
        try {
            const thread = await this.databaseService.getThread(threadId);
            if (!thread) return;
            this.uiService.openModal('editModal', { currentTitle: thread.title });
            this.elements.confirmEditBtn.dataset.threadId = threadId;
        } catch (error) {
            console.error('Error showing edit modal:', error);
            this.uiService.showToast('Failed to open edit dialog', 'error');
        }
    }

    async _handleEditConfirm() {
        const threadId = this.elements.confirmEditBtn.dataset.threadId;
        if (!threadId) return;

        const newTitle = this.elements.editTitleInput.value.trim();

        if (!newTitle) {
            this.uiService.showToast('Title cannot be empty', 'error');
            return;
        }

        if (newTitle.length > CONFIG.VALIDATION.MAX_TITLE_LENGTH) {
            this.uiService.showToast('Title too long', 'error');
            return;
        }

        try {
            await this.databaseService.updateThreadTitle(threadId, newTitle);
            await this._loadSidebar();
            await this._refreshThreadHeader();
            this.uiService.closeModal();
            this.uiService.showToast('Title updated', 'success');
            this.uiService.announceToScreenReader('Thread title updated');
        } catch (error) {
            console.error('Error updating title:', error);
            this.uiService.showToast('Failed to update title', 'error');
        }
    }

    // ==================== GLOBAL KEYBOARD SHORTCUTS ====================

    _handleGlobalKeydown(event) {
        // Escape — close modal, then sidebar
        if (event.key === 'Escape') {
            const currentModal = this.stateService.get('currentModal');
            if (currentModal && currentModal.classList.contains('active')) {
                this.uiService.closeModal();
                return;
            }
            if (this.elements.sidebar.classList.contains('open')) {
                this.uiService.closeSidebar();
                return;
            }
        }

        // Ctrl/Cmd + N — new chat
        if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
            event.preventDefault();
            this._newChat();
        }

        // Ctrl/Cmd + K — toggle sidebar
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            this.uiService.toggleSidebar();
        }
    }

    // ==================== APP INIT ====================

    async initialize() {
        try {
            await this.databaseService.initialize();
            await this._loadSidebar();

            const lastThreadId = await this.databaseService.getAppState('lastActiveThreadId');
            if (lastThreadId) {
                const thread = await this.databaseService.getThread(lastThreadId);
                if (thread) {
                    await this._loadThread(lastThreadId);
                } else {
                    this.uiService.switchToEmptyState();
                }
            } else {
                this.uiService.switchToEmptyState();
            }

            // Auto-focus on desktop only
            if (!isMobile()) {
                this.elements.chatInput.focus();
            }
        } catch (error) {
            console.error('Initialization error:', error);
            this.uiService.showToast('Failed to initialize app', 'error');
            this.uiService.switchToEmptyState();
        }
    }
}
