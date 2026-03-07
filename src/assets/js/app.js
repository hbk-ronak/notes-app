/**
 * Chat Note Taker - Main Application
 * A modular, production-ready note-taking application with PWA support
 */

// Import configuration
import { CONFIG } from './config.js';

// Import services
import { StateService } from './services/StateService.js';
import { DatabaseFactory } from './services/database/DatabaseFactory.js';
import { UIService } from './services/UIService.js';
import { EventService } from './services/EventService.js';

/**
 * Caches all DOM elements for efficient access
 * @returns {Object} Object containing all cached DOM elements
 */
function cacheElements() {
    return {
        // Main containers
        mainContainer: document.getElementById('mainContainer'),
        sidebar: document.getElementById('sidebar'),
        chatArea: document.getElementById('chatArea'),
        
        // Input elements
        chatInput: document.getElementById('chatInput'),
        sendButton: document.getElementById('sendButton'),
        inputWrapper: document.querySelector('.input-wrapper'),
        inputContainer: document.querySelector('.input-container'),
        
        // Navigation
        menuToggle: document.querySelector('.menu-toggle'),
        newChatBtn: document.querySelector('.new-chat'),
        searchInput: document.getElementById('searchInput'),
        
        // Lists
        threadList: document.getElementById('threadList'),
        categoryPills: document.getElementById('categoryPills'),
        
        // Modals
        modalOverlay: document.getElementById('modalOverlay'),
        deleteModal: document.getElementById('deleteModal'),
        editModal: document.getElementById('editModal'),
        confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
        confirmEditBtn: document.getElementById('confirmEditBtn'),
        editTitleInput: document.getElementById('editTitleInput'),
        
        // Notifications
        toastContainer: document.getElementById('toastContainer')
    };
}

/**
 * Main initialization function
 * Sets up all services and starts the application
 */
async function init() {
    try {
        // 1. Cache DOM elements
        const elements = cacheElements();
        
        // 2. Initialize services
        const stateService = new StateService();
        
        // 3. Create database service with adapter pattern
        // This allows switching implementations via CONFIG.DATABASE.IMPLEMENTATION
        // Options:
        //   - DatabaseFactory.create(stateService) - Uses configured implementation
        //   - DatabaseFactory.createWithFallback(stateService) - Automatic fallback chain
        const databaseService = DatabaseFactory.create(stateService);
        
        const uiService = new UIService(stateService, elements);
        const eventService = new EventService(stateService, databaseService, uiService, elements);
        
        // 4. Initialize event listeners
        eventService.initializeEventListeners();
        
        // 5. Initialize the application
        await eventService.initialize();
    } catch (error) {
        console.error('Failed to initialize Chat Note Taker:', error);
    }
}

// ==================== SERVICE WORKER REGISTRATION ====================

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .catch(error => {
                console.error('Service Worker registration failed:', error);
            });
    });
}

// ==================== APPLICATION STARTUP ====================

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    // DOM already loaded
    init();
}
