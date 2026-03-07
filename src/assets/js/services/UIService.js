/**
 * UI Service
 * Handles all DOM manipulation and UI updates
 */

import { CONFIG } from '../config.js';
import { parseMarkdown, formatTime, formatDateSeparator, isSameDay } from '../utils.js';

export class UIService {
    constructor(stateService, elements) {
        this.stateService = stateService;
        this.elements = elements;
        this._lastMessageDate = null;
    }

    // ==================== ELEMENT FACTORY ====================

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

    // ==================== MESSAGES ====================

    /**
     * Displays a single message bubble.
     * @param {Object|string} msg - Message object or plain string
     * @param {Object} opts
     * @param {boolean} opts.animate - Whether to animate the message in (default true)
     * @param {boolean} opts.isSystem - Render as a system/prompt bubble (default false)
     */
    displayMessage(msg, { animate = true, isSystem = false } = {}) {
        const content = typeof msg === 'string' ? msg : msg.text;
        const timestamp = typeof msg === 'object' && msg.sentAt ? msg.sentAt : Date.now();

        // Date separator
        const msgDate = new Date(timestamp);
        if (this._lastMessageDate === null || !isSameDay(this._lastMessageDate, msgDate)) {
            this._insertDateSeparator(msgDate);
            this._lastMessageDate = msgDate;
        }

        const role = isSystem ? 'system' : 'user';
        const messageDiv = this.createElement('div', {
            className: `message ${role}${animate ? '' : ' no-animate'}`
        });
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
    }

    /**
     * Inserts a date separator line into the chat area.
     */
    _insertDateSeparator(date) {
        const sep = this.createElement('div', { className: 'date-separator' }, formatDateSeparator(date));
        this.elements.chatArea.appendChild(sep);
    }

    /**
     * Resets the date-tracking state (call before rendering a fresh thread).
     */
    resetMessageState() {
        this._lastMessageDate = null;
    }

    /**
     * Scrolls chat area to the bottom.
     * Waits one rAF so the DOM has painted before measuring scrollHeight.
     */
    scrollToBottom(smooth = true) {
        requestAnimationFrame(() => {
            this.elements.chatArea.scrollTo({
                top: this.elements.chatArea.scrollHeight,
                behavior: smooth ? 'smooth' : 'instant'
            });
        });
    }

    // ==================== THREAD LIST ====================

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

    createThreadActions(threadId) {
        const actionsDiv = this.createElement('div', { className: 'thread-actions' });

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

    // ==================== THREAD HEADER (mobile) ====================

    /**
     * Updates the mobile thread header with title + category.
     */
    updateThreadHeader(title, category) {
        const titleEl = document.getElementById('threadHeaderTitle');
        const catEl = document.getElementById('threadHeaderCategory');
        if (titleEl) titleEl.textContent = title;
        if (catEl) catEl.textContent = category;
    }

    clearThreadHeader() {
        const titleEl = document.getElementById('threadHeaderTitle');
        const catEl = document.getElementById('threadHeaderCategory');
        if (titleEl) titleEl.textContent = '';
        if (catEl) catEl.textContent = '';
    }

    // ==================== TOAST ====================

    showToast(message, type = 'info') {
        const toast = this.createElement('div', {
            className: `toast ${type}`
        }, message);

        this.elements.toastContainer.appendChild(toast);

        // Remove after duration with exit animation
        const duration = CONFIG.UI.TIMEOUTS.TOAST_DURATION;
        const exitDuration = 220;

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), exitDuration);
        }, duration - exitDuration);
    }

    // ==================== MODAL ====================

    openModal(modalId, data = {}) {
        const modal = document.getElementById(modalId);
        if (!modal) return;

        this.stateService.set('currentModal', modal);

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

        this.elements.modalOverlay.classList.add('active');
        modal.classList.add('active');

        this.announceToScreenReader('Dialog opened');
    }

    closeModal() {
        const modal = this.stateService.get('currentModal');

        if (modal) {
            modal.classList.remove('active', 'keyboard-visible');
        }

        this.elements.modalOverlay.classList.remove('active');
        this.stateService.set('currentModal', null);

        this.announceToScreenReader('Dialog closed');
    }

    /**
     * Called by visualViewport handler — moves modal above the keyboard.
     */
    setModalKeyboardVisible(isVisible) {
        const modal = this.stateService.get('currentModal');
        if (!modal) return;
        modal.classList.toggle('keyboard-visible', isVisible);
    }

    // ==================== STATE TRANSITIONS ====================

    switchToEmptyState() {
        this.elements.mainContainer.classList.add('empty-state');
        this.elements.mainContainer.classList.remove('thread-state');
        this.elements.chatArea.querySelectorAll('.message, .date-separator, .conversation-start').forEach(m => m.remove());
        const emptyState = document.getElementById('emptyStateContent');
        if (emptyState) emptyState.style.display = '';
        this.clearThreadHeader();
        this.resetMessageState();
        // Category pills visible again
        this.elements.categoryPills.style.display = '';
    }

    switchToThreadState() {
        this.elements.mainContainer.classList.remove('empty-state');
        this.elements.mainContainer.classList.add('thread-state');
        const emptyState = document.getElementById('emptyStateContent');
        if (emptyState) emptyState.style.display = 'none';
    }

    // ==================== SIDEBAR ====================

    toggleSidebar() {
        const sidebar = this.elements.sidebar;
        const backdrop = document.getElementById('sidebarBackdrop');
        const menuToggle = this.elements.menuToggle;
        const isOpen = sidebar.classList.toggle('open');

        if (backdrop) {
            backdrop.classList.toggle('visible', isOpen);
        }

        menuToggle.setAttribute('aria-expanded', String(isOpen));
    }

    closeSidebar() {
        const sidebar = this.elements.sidebar;
        const backdrop = document.getElementById('sidebarBackdrop');
        const menuToggle = this.elements.menuToggle;

        sidebar.classList.remove('open');
        if (backdrop) backdrop.classList.remove('visible');
        menuToggle.setAttribute('aria-expanded', 'false');
    }

    // ==================== INPUT ====================

    /**
     * Auto-resizes textarea to fit content, with no jank.
     * Uses scrollHeight after resetting height to 'auto'.
     */
    autoResize(textarea) {
        // Temporarily disable transition to avoid animating during measurement
        textarea.style.transition = 'none';
        textarea.style.height = 'auto';
        const newHeight = Math.min(textarea.scrollHeight, 160);
        textarea.style.height = newHeight + 'px';
        // Re-enable transition on next frame
        requestAnimationFrame(() => {
            textarea.style.transition = '';
        });
    }

    // ==================== CATEGORY PILLS ====================

    updateCategoryPills(category) {
        const pills = this.elements.categoryPills.querySelectorAll('.category-pill');
        pills.forEach(pill => {
            const isActive = pill.textContent.trim().toLowerCase() === category.toLowerCase();
            pill.classList.toggle('active', isActive);
            pill.setAttribute('aria-checked', String(isActive));
        });
    }

    // ==================== ACCESSIBILITY ====================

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
}
