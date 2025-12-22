/**
 * State Service
 * Centralized state management for the application
 */

export class StateService {
    constructor() {
        this.state = {
            db: null,
            currentThreadId: null,
            selectedCategory: 'Captured',
            starterMessage: null,
            currentModal: null,
            allThreadsData: [],
            deferredPrompt: null,
            lastHeight: window.innerHeight
        };
    }

    /**
     * Gets a state value
     * @param {string} key - State key
     * @returns {*} State value
     */
    get(key) {
        return this.state[key];
    }

    /**
     * Sets a state value
     * @param {string} key - State key
     * @param {*} value - State value
     * @returns {*} The set value
     */
    set(key, value) {
        this.state[key] = value;
        return value;
    }

    /**
     * Resets state to defaults
     */
    reset() {
        this.state.currentThreadId = null;
        this.state.selectedCategory = 'Captured';
        this.state.starterMessage = null;
    }
}

