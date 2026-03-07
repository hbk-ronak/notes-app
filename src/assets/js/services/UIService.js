/**
 * UI Service
 * Handles all DOM manipulation and UI updates
 */

import { CONFIG } from '../config.js';
import { parseMarkdown, formatTime } from '../utils.js';

export class UIService {
    constructor(stateService, elements) {
        this.stateService = stateService;
        this.elements = elements;
    }

    /**
     * Creates a DOM element with attributes
     * @param {string} tag - HTML tag
     * @param {Object} attributes - Element attributes
     * @param {string|HTMLElement} content - Element content
     * @returns {HTMLElement}
     */
    createElement(tag, attributes = {}, content = null) {
        const element = document.createElement(tag);
        
        Object.entries(attributes).forEach(([key, value]) => {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'dataset') {
                Object.entries(value).forEach(([dataKey, dataValue]) => {
                    element.dataset[dataKey] = dataValue;
                });
            } else {
                element.setAttribute(key, value);
            }
        });
        
        if (content !== null) {
            if (typeof content === 'string') {
                element.textContent = content;
            } else if (content instanceof HTMLElement) {
                element.appendChild(content);
            }
        }
        
        return element;
    }

    /**
     * Displays a message in chat area
     * @param {Object|string} msg - Message object or string
     */
    displayMessage(msg) {
        const content = typeof msg === 'string' ? msg : msg.text;
        const timestamp = typeof msg === 'object' ? msg.sentAt : Date.now();
        
        const messageDiv = this.createElement('div', { className: 'message user' });
        const messageContent = this.createElement('div', { className: 'message-content' });
        
        const messageText = this.createElement('div', { className: 'message-text' });
        messageText.innerHTML = parseMarkdown(content);
        
        const messageMeta = this.createElement('div', { 
            className: 'message-meta' 
        }, formatTime(timestamp));
        
        messageContent.appendChild(messageText);
        messageContent.appendChild(messageMeta);
        messageDiv.appendChild(messageContent);
        
        this.elements.chatArea.appendChild(messageDiv);
        
        // Smooth scroll
        requestAnimationFrame(() => {
            this.elements.chatArea.scrollTo({
                top: this.elements.chatArea.scrollHeight,
                behavior: 'smooth'
            });
        });
    }

    /**
     * Renders thread list
     * @param {Array} threads - Array of thread objects
     */
    renderThreads(threads) {
        this.elements.threadList.innerHTML = '';
        
        if (threads.length === 0) {
            const noThreads = this.createElement('div', { 
                className: 'no-threads' 
            }, 'No conversations yet');
            this.elements.threadList.appendChild(noThreads);
            return;
        }
        
        const currentThreadId = this.stateService.get('currentThreadId');
        
        threads.forEach(thread => {
            const threadEl = this.createThreadElement(thread, currentThreadId);
            this.elements.threadList.appendChild(threadEl);
        });
    }

    /**
     * Creates a thread element
     * @param {Object} thread - Thread object
     * @param {string} currentThreadId - Current active thread ID
     * @returns {HTMLElement}
     */
    createThreadElement(thread, currentThreadId) {
        const threadEl = this.createElement('div', {
            className: `thread${thread.id === currentThreadId ? ' active' : ''}`,
            role: 'listitem',
            dataset: { threadId: thread.id }
        });
        
        const title = this.createElement('span', { 
            className: 'thread-title' 
        }, thread.title);
        
        const metaDiv = this.createElement('div', { className: 'thread-meta' });
        const category = this.createElement('span', { 
            className: 'thread-category' 
        }, thread.tag);
        const count = this.createElement('span', { 
            className: 'thread-count' 
        }, String(thread.messageCount || 0));
        
        metaDiv.appendChild(category);
        metaDiv.appendChild(count);
        
        const actionsDiv = this.createThreadActions(thread.id);
        
        threadEl.appendChild(title);
        threadEl.appendChild(metaDiv);
        threadEl.appendChild(actionsDiv);
        
        return threadEl;
    }

    /**
     * Creates thread action buttons
     * @param {string} threadId - Thread ID
     * @returns {HTMLElement}
     */
    createThreadActions(threadId) {
        const actionsDiv = this.createElement('div', { className: 'thread-actions' });
        
        // Edit button
        const editBtn = this.createElement('button', {
            className: 'thread-action-btn',
            'data-action': 'edit',
            'data-thread-id': threadId,
            title: 'Edit',
            'aria-label': 'Edit thread'
        });
        editBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>`;
        
        // Delete button
        const deleteBtn = this.createElement('button', {
            className: 'thread-action-btn',
            'data-action': 'delete',
            'data-thread-id': threadId,
            title: 'Delete',
            'aria-label': 'Delete thread'
        });
        deleteBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        </svg>`;
        
        actionsDiv.appendChild(editBtn);
        actionsDiv.appendChild(deleteBtn);
        
        return actionsDiv;
    }

    /**
     * Shows toast notification
     * @param {string} message - Toast message
     * @param {string} type - Toast type (info, success, error)
     */
    showToast(message, type = 'info') {
        const toast = this.createElement('div', { 
            className: `toast ${type}` 
        }, message);
        
        this.elements.toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, CONFIG.UI.TIMEOUTS.TOAST_DURATION);
    }

    /**
     * Announces message to screen readers
     * @param {string} message - Message to announce
     */
    announceToScreenReader(message) {
        const announcement = this.createElement('div', {
            role: 'status',
            'aria-live': 'polite',
            className: 'sr-only'
        }, message);
        
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            announcement.remove();
        }, CONFIG.UI.TIMEOUTS.ANNOUNCEMENT_REMOVAL);
    }

    /**
     * Opens modal
     * @param {string} modalId - Modal element ID
     * @param {Object} data - Modal data
     */
    openModal(modalId, data = {}) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        
        this.stateService.set('currentModal', modal);
        
        // Populate modal with data
        if (modalId === 'deleteModal' && data.threadTitle) {
            const textEl = document.getElementById('deleteModalText');
            if (textEl) {
                textEl.textContent = `Delete "${data.threadTitle}"? All messages will be permanently deleted.`;
            }
        }
        
        if (modalId === 'editModal' && data.currentTitle) {
            const input = this.elements.editTitleInput;
            if (input) {
                input.value = data.currentTitle;
                setTimeout(() => {
                    input.focus();
                    input.select();
                }, CONFIG.UI.TIMEOUTS.FOCUS_DELAY);
            }
        }
        
        // Show modal
        this.elements.modalOverlay.classList.add('active');
        modal.classList.add('active');
        
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
        
        this.announceToScreenReader('Dialog opened');
    }

    /**
     * Closes modal
     */
    closeModal() {
        const modal = this.stateService.get('currentModal');
        
        if (modal) {
            modal.classList.remove('active');
        }
        
        this.elements.modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
        
        this.stateService.set('currentModal', null);
        
        this.announceToScreenReader('Dialog closed');
    }

    /**
     * Switches to empty state
     */
    switchToEmptyState() {
        this.elements.mainContainer.classList.add('empty-state');
        this.elements.mainContainer.classList.remove('thread-state');
        // Remove only message nodes, preserve the empty-state-content element
        const messages = this.elements.chatArea.querySelectorAll('.message');
        messages.forEach(m => m.remove());
        const emptyState = document.getElementById('emptyStateContent');
        if (emptyState) emptyState.style.display = '';
    }

    /**
     * Switches to thread state
     */
    switchToThreadState() {
        this.elements.mainContainer.classList.remove('empty-state');
        this.elements.mainContainer.classList.add('thread-state');
        const emptyState = document.getElementById('emptyStateContent');
        if (emptyState) emptyState.style.display = 'none';
    }

    /**
     * Toggles sidebar
     */
    toggleSidebar() {
        const sidebar = this.elements.sidebar;
        const menuToggle = this.elements.menuToggle;
        const isOpen = sidebar.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', isOpen);
    }

    /**
     * Auto-resizes textarea
     * @param {HTMLTextAreaElement} textarea
     */
    autoResize(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = textarea.scrollHeight + 'px';
    }

    /**
     * Updates category pills active state
     * @param {string} category - Selected category (lowercase)
     */
    updateCategoryPills(category) {
        const pills = this.elements.categoryPills.querySelectorAll('.category-pill');
        pills.forEach(pill => {
            const isActive = pill.textContent.trim().toLowerCase() === category.toLowerCase();
            pill.classList.toggle('active', isActive);
            pill.setAttribute('aria-checked', isActive);
        });
    }
}

