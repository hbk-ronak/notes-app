/**
 * Event Service
 * Handles all event listeners and user interactions
 */

import { CONFIG } from '../config.js';
import { debounce, isMobile, escapeHtml } from '../utils.js';

export class EventService {
    constructor(stateService, databaseService, uiService, elements) {
        this.stateService = stateService;
        this.databaseService = databaseService;
        this.uiService = uiService;
        this.elements = elements;
        this.boundHandlers = new WeakMap();
    }

    /**
     * Initializes all event listeners
     */
    initializeEventListeners() {
        // Input handling
        this.addHandler(this.elements.chatInput, 'keydown', this.handleKeyDown.bind(this));
        this.addHandler(this.elements.chatInput, 'input', 
            debounce((e) => this.uiService.autoResize(e.target), 50)
        );
        
        // Send button
        this.addHandler(this.elements.sendButton, 'click', this.sendMessage.bind(this));
        
        // New chat button
        this.addHandler(this.elements.newChatBtn, 'click', this.newChat.bind(this));
        
        // Menu toggle
        this.addHandler(this.elements.menuToggle, 'click', () => this.uiService.toggleSidebar());
        
        // Search input
        this.addHandler(this.elements.searchInput, 'input', 
            debounce((e) => this.filterThreads(e.target.value), 200)
        );
        
        // Thread list delegation
        this.addHandler(this.elements.threadList, 'click', this.handleThreadListClick.bind(this));
        
        // Category pills delegation
        this.addHandler(this.elements.categoryPills, 'click', this.handleCategoryClick.bind(this));
        this.addHandler(this.elements.categoryPills, 'keydown', this.handleCategoryKeydown.bind(this));
        
        // Modal overlay
        this.addHandler(this.elements.modalOverlay, 'click', () => this.uiService.closeModal());
        
        // Modal buttons
        this.addHandler(this.elements.confirmDeleteBtn, 'click', this.handleDeleteConfirm.bind(this));
        this.addHandler(this.elements.confirmEditBtn, 'click', this.handleEditConfirm.bind(this));
        
        // Edit input
        this.addHandler(this.elements.editTitleInput, 'keydown', this.handleEditInputKeydown.bind(this));
        
        // Input wrapper click
        this.addHandler(this.elements.inputWrapper, 'click', (e) => {
            if (e.target.classList.contains('input-wrapper')) {
                this.elements.chatInput.focus();
            }
        });
        
        // Global keyboard shortcuts
        this.addHandler(document, 'keydown', this.handleGlobalKeydown.bind(this));
        
        // PWA install prompt
        this.addHandler(window, 'beforeinstallprompt', this.handleInstallPrompt.bind(this));
        this.addHandler(window, 'appinstalled', () => {
            this.stateService.set('deferredPrompt', null);
        });
        
        // Keyboard visibility handling
        this.initializeKeyboardHandling();
    }

    /**
     * Adds event listener and stores reference for cleanup
     * Uses WeakMap to prevent memory leaks and handle element references properly
     */
    addHandler(element, event, handler) {
        if (!element) return;
        
        // Get or create event map for this element
        if (!this.boundHandlers.has(element)) {
            this.boundHandlers.set(element, new Map());
        }
        
        const eventMap = this.boundHandlers.get(element);
        
        // Remove old handler if exists
        if (eventMap.has(event)) {
            const oldHandler = eventMap.get(event);
            element.removeEventListener(event, oldHandler);
        }
        
        // Add new handler
        element.addEventListener(event, handler);
        eventMap.set(event, handler);
    }

    /**
     * Removes all event listeners
     * Note: WeakMap doesn't support iteration, but that's OK - 
     * elements will be garbage collected when removed from DOM
     */
    cleanup() {
        // WeakMap automatically cleans up when elements are removed from DOM
        // We only need to explicitly clean up elements we still have references to
        Object.values(this.elements).forEach(element => {
            if (element && this.boundHandlers.has(element)) {
                const eventMap = this.boundHandlers.get(element);
                eventMap.forEach((handler, event) => {
                    element.removeEventListener(event, handler);
                });
            }
        });
    }

    /**
     * Handles textarea keydown
     */
    handleKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.sendMessage();
        }
    }

    /**
     * Sends message
     */
    async sendMessage() {
        const input = this.elements.chatInput;
        const sendButton = this.elements.sendButton;
        const message = input.value.trim();
        
        if (!message) return;
        
        // Validation
        if (message.length > CONFIG.VALIDATION.MAX_MESSAGE_LENGTH) {
            this.uiService.showToast('Message too long', 'error');
            return;
        }
        
        sendButton.disabled = true;
        
        // Haptic feedback
        if ('vibrate' in navigator) {
            navigator.vibrate(10);
        }
        
        try {
            const isNewThread = !this.stateService.get('currentThreadId');
            
            this.uiService.switchToThreadState();
            
            if (isNewThread) {
                const selectedCategory = this.stateService.get('selectedCategory');
                const threadId = await this.databaseService.createThread(message, selectedCategory);
                this.stateService.set('currentThreadId', threadId);
                await this.databaseService.saveAppState('lastActiveThreadId', threadId);
                
                const starterMessage = this.stateService.get('starterMessage');
                if (starterMessage) {
                    await this.databaseService.addMessage(threadId, starterMessage);
                }
            }
            
            const msg = await this.databaseService.addMessage(
                this.stateService.get('currentThreadId'),
                message
            );
            this.uiService.displayMessage(msg);
            
            input.value = '';
            input.style.height = 'auto';
            input.focus();
            
            this.stateService.set('starterMessage', null);
            
            await this.loadSidebar();
            
            if (isMobile()) {
                this.elements.sidebar.classList.remove('open');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.uiService.showToast('Failed to send message', 'error');
        } finally {
            sendButton.disabled = false;
        }
    }

    /**
     * Loads sidebar
     */
    async loadSidebar() {
        try {
            const threads = await this.databaseService.getThreads();
            this.stateService.set('allThreadsData', threads);
            
            // Clear search
            if (this.elements.searchInput) {
                this.elements.searchInput.value = '';
            }
            
            this.uiService.renderThreads(threads);
        } catch (error) {
            console.error('Error loading sidebar:', error);
            this.uiService.showToast('Failed to load conversations', 'error');
        }
    }

    /**
     * Loads thread
     */
    async loadThread(threadId) {
        try {
            this.stateService.set('currentThreadId', threadId);
            this.stateService.set('starterMessage', null);
            await this.databaseService.saveAppState('lastActiveThreadId', threadId);
            
            const thread = await this.databaseService.getThread(threadId);
            if (!thread) {
                throw new Error('Thread not found');
            }
            
            this.stateService.set('selectedCategory', thread.category);
            this.uiService.updateCategoryPills(thread.category);
            
            const messages = await this.databaseService.getMessages(threadId);
            
            this.uiService.switchToThreadState();
            this.elements.chatArea.innerHTML = '';
            
            messages.forEach(msg => this.uiService.displayMessage(msg));
            
            await this.loadSidebar();
            
            if (isMobile()) {
                this.elements.sidebar.classList.remove('open');
            }
            
            this.elements.chatInput.focus();
        } catch (error) {
            console.error('Error loading thread:', error);
            this.uiService.showToast('Failed to load thread', 'error');
        }
    }

    /**
     * Creates new chat
     */
    async newChat() {
        this.stateService.reset();
        await this.databaseService.saveAppState('lastActiveThreadId', null);
        
        this.uiService.switchToEmptyState();
        this.elements.chatInput.value = '';
        this.elements.chatInput.style.height = 'auto';
        
        this.uiService.updateCategoryPills('Captured');
        
        await this.loadSidebar();
        
        if (isMobile()) {
            this.elements.sidebar.classList.remove('open');
        }
        
        this.elements.chatInput.focus();
        this.uiService.announceToScreenReader('New chat started');
    }

    /**
     * Filters threads by search term
     */
    filterThreads(searchTerm) {
        const allThreads = this.stateService.get('allThreadsData');
        const term = searchTerm.toLowerCase().trim();
        
        if (!term) {
            this.uiService.renderThreads(allThreads);
            return;
        }
        
        const filtered = allThreads.filter(thread =>
            thread.title.toLowerCase().includes(term) ||
            thread.category.toLowerCase().includes(term)
        );
        
        this.uiService.renderThreads(filtered);
        
        if (filtered.length === 0) {
            this.elements.threadList.innerHTML = 
                `<div class="no-threads">No results for "${escapeHtml(searchTerm)}"</div>`;
        }
    }

    /**
     * Handles thread list clicks (delegation)
     */
    handleThreadListClick(event) {
        const threadEl = event.target.closest('[data-thread-id]');
        if (!threadEl) return;
        
        const threadId = threadEl.dataset.threadId;
        const actionBtn = event.target.closest('.thread-action-btn');
        
        if (actionBtn) {
            event.stopPropagation();
            const action = actionBtn.dataset.action;
            
            if (action === 'delete') {
                this.showDeleteModal(threadId);
            } else if (action === 'edit') {
                this.showEditModal(threadId);
            }
        } else {
            this.loadThread(threadId);
        }
    }

    /**
     * Handles category pill clicks (delegation)
     */
    handleCategoryClick(event) {
        const pill = event.target.closest('.category-pill');
        if (!pill) return;
        
        const category = pill.textContent.trim();
        this.selectCategory(category);
    }

    /**
     * Handles category pill keyboard navigation
     */
    handleCategoryKeydown(event) {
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
        
        if (nextIndex !== undefined) {
            pills[nextIndex].focus();
        }
    }

    /**
     * Selects category
     */
    selectCategory(category) {
        this.stateService.set('selectedCategory', category);
        this.stateService.set('starterMessage', CONFIG.CATEGORIES[category]);
        
        this.uiService.updateCategoryPills(category);
        this.uiService.switchToThreadState();
        
        this.elements.chatArea.innerHTML = '';
        
        const starterMsg = {
            content: CONFIG.CATEGORIES[category],
            timestamp: Date.now()
        };
        this.uiService.displayMessage(starterMsg);
        
        this.elements.chatInput.value = '';
        
        setTimeout(() => {
            this.elements.chatInput.focus();
        }, CONFIG.UI.TIMEOUTS.FOCUS_DELAY);
        
        this.uiService.announceToScreenReader(`${category} category selected`);
    }

    /**
     * Shows delete modal
     */
    async showDeleteModal(threadId) {
        try {
            const thread = await this.databaseService.getThread(threadId);
            if (!thread) return;
            
            this.uiService.openModal('deleteModal', { threadTitle: thread.title });
            
            // Store threadId for confirmation handler
            this.elements.confirmDeleteBtn.dataset.threadId = threadId;
        } catch (error) {
            console.error('Error showing delete modal:', error);
            this.uiService.showToast('Failed to open delete dialog', 'error');
        }
    }

    /**
     * Handles delete confirmation
     */
    async handleDeleteConfirm() {
        const threadId = this.elements.confirmDeleteBtn.dataset.threadId;
        if (!threadId) return;
        
        try {
            await this.databaseService.deleteThread(threadId);
            
            if (this.stateService.get('currentThreadId') === threadId) {
                this.stateService.reset();
                await this.databaseService.saveAppState('lastActiveThreadId', null);
                this.uiService.switchToEmptyState();
            }
            
            await this.loadSidebar();
            this.uiService.closeModal();
            this.uiService.showToast('Thread deleted', 'success');
            this.uiService.announceToScreenReader('Thread deleted successfully');
        } catch (error) {
            console.error('Error deleting thread:', error);
            this.uiService.showToast('Failed to delete thread', 'error');
        }
    }

    /**
     * Shows edit modal
     */
    async showEditModal(threadId) {
        try {
            const thread = await this.databaseService.getThread(threadId);
            if (!thread) return;
            
            this.uiService.openModal('editModal', { currentTitle: thread.title });
            
            // Store threadId for confirmation handler
            this.elements.confirmEditBtn.dataset.threadId = threadId;
        } catch (error) {
            console.error('Error showing edit modal:', error);
            this.uiService.showToast('Failed to open edit dialog', 'error');
        }
    }

    /**
     * Handles edit confirmation
     */
    async handleEditConfirm() {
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
            await this.loadSidebar();
            this.uiService.closeModal();
            this.uiService.showToast('Title updated', 'success');
            this.uiService.announceToScreenReader('Thread title updated');
        } catch (error) {
            console.error('Error updating title:', error);
            this.uiService.showToast('Failed to update title', 'error');
        }
    }

    /**
     * Handles edit input keydown
     */
    handleEditInputKeydown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.handleEditConfirm();
        } else if (event.key === 'Escape') {
            this.uiService.closeModal();
        }
    }

    /**
     * Handles global keyboard shortcuts
     */
    handleGlobalKeydown(event) {
        // Escape - close modal or sidebar
        if (event.key === 'Escape') {
            const currentModal = this.stateService.get('currentModal');
            if (currentModal && currentModal.classList.contains('active')) {
                this.uiService.closeModal();
                return;
            }
            
            if (this.elements.sidebar.classList.contains('open')) {
                this.elements.sidebar.classList.remove('open');
                this.elements.menuToggle.setAttribute('aria-expanded', 'false');
                this.uiService.announceToScreenReader('Sidebar closed');
            }
        }
        
        // Ctrl/Cmd + N - new chat
        if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
            event.preventDefault();
            this.newChat();
        }
        
        // Ctrl/Cmd + K - toggle sidebar
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            this.uiService.toggleSidebar();
        }
    }

    /**
     * Handles PWA install prompt
     */
    handleInstallPrompt(event) {
        event.preventDefault();
        this.stateService.set('deferredPrompt', event);
    }

    /**
     * Initializes keyboard visibility handling
     */
    initializeKeyboardHandling() {
        // Visual Viewport API
        if ('visualViewport' in window) {
            const viewport = window.visualViewport;
            
            const handleViewportChange = () => {
                const viewportHeight = viewport.height;
                const windowHeight = window.innerHeight;
                const keyboardHeight = windowHeight - viewportHeight;
                
                if (keyboardHeight > (CONFIG.UI.THRESHOLDS?.KEYBOARD_HEIGHT || 100)) {
                    this.elements.mainContainer.style.paddingBottom = `${keyboardHeight}px`;
                } else {
                    this.elements.mainContainer.style.paddingBottom = '';
                }
            };
            
            this.addHandler(viewport, 'resize', handleViewportChange);
            this.addHandler(viewport, 'scroll', handleViewportChange);
        }
        
        // Fallback for older browsers
        const handleResize = () => {
            const currentHeight = window.innerHeight;
            const lastHeight = this.stateService.get('lastHeight');
            const diff = lastHeight - currentHeight;
            
            if (diff > (CONFIG.UI.THRESHOLDS?.KEYBOARD_DETECTION || 150) && isMobile()) {
                setTimeout(() => {
                    this.elements.chatArea.scrollTo({
                        top: this.elements.chatArea.scrollHeight,
                        behavior: 'smooth'
                    });
                }, CONFIG.UI.TIMEOUTS.SCROLL_DELAY || 300);
            }
            
            this.stateService.set('lastHeight', currentHeight);
        };
        
        this.addHandler(window, 'resize', handleResize);
    }

    /**
     * Initializes app
     */
    async initialize() {
        try {
            await this.databaseService.initialize();
            await this.loadSidebar();
            
            const lastThreadId = await this.databaseService.getAppState('lastActiveThreadId');
            if (lastThreadId) {
                const thread = await this.databaseService.getThread(lastThreadId);
                if (thread) {
                    await this.loadThread(lastThreadId);
                } else {
                    this.uiService.switchToEmptyState();
                }
            } else {
                this.uiService.switchToEmptyState();
            }
            
            // Smart focus - only on desktop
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

