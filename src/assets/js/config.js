/**
 * Application Configuration
 * Central configuration for all constants and settings
 */

export const CONFIG = {
    DATABASE: {
        NAME: 'ChatNoteTakerDB',
        VERSION: 2,
        STORES: {
            THREADS: 'threads',
            MESSAGES: 'messages',
            APP_STATE: 'appState'
        },
        // Database implementation selector
        // Options: 'indexeddb', 'firebase', 'localstorage'
        IMPLEMENTATION: 'indexeddb'
    },
    UI: {
        BREAKPOINTS: {
            MOBILE: 768,
            MOBILE_SMALL: 480
        },
        TIMEOUTS: {
            FOCUS_DELAY: 100,
            TOAST_DURATION: 3000,
            ANNOUNCEMENT_REMOVAL: 1000,
            SCROLL_DELAY: 300
        },
        THRESHOLDS: {
            KEYBOARD_HEIGHT: 100,
            KEYBOARD_DETECTION: 150
        },
        ANIMATION: {
            MODAL_DURATION: 300
        }
    },
    CATEGORIES: {
        captured: "What did you capture?",
        blocked: "What's blocking you?",
        idea: "What's your idea?",
        daily: "How was your day?",
        state: "What's your current state?"
    },
    VALIDATION: {
        MAX_TITLE_LENGTH: 200,
        MAX_MESSAGE_LENGTH: 10000
    }
};

