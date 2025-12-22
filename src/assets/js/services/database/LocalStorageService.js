/**
 * LocalStorage Implementation
 * Lightweight fallback when IndexedDB is not available
 */

import { IDatabaseService } from './IDatabaseService.js';
import { CONFIG } from '../../config.js';
import { generateId } from '../../utils.js';

export class LocalStorageService extends IDatabaseService {
    constructor(stateService) {
        super();
        this.stateService = stateService;
        this.storageKey = CONFIG.DATABASE.NAME;
    }

    /**
     * Initializes LocalStorage structure
     */
    async initialize() {
        try {
            const data = this.getData();
            if (!data.threads) {
                this.setData({
                    threads: [],
                    messages: [],
                    appState: {}
                });
            }
            this.stateService.set('db', 'localstorage');
            return 'localstorage';
        } catch (error) {
            throw new Error('LocalStorage not available');
        }
    }

    /**
     * Gets all data from LocalStorage
     */
    getData() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : { threads: [], messages: [], appState: {} };
    }

    /**
     * Saves all data to LocalStorage
     */
    setData(data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    async createThread(firstMessage, category) {
        const data = this.getData();
        
        const words = firstMessage.trim().split(/\s+/).slice(0, 5);
        const title = words.join(' ') + (words.length === 5 ? '...' : '');
        
        const thread = {
            id: generateId(),
            title: title,
            category: category,
            timestamp: Date.now(),
            messageCount: 0
        };
        
        data.threads.push(thread);
        this.setData(data);
        
        return thread.id;
    }

    async addMessage(threadId, content) {
        const data = this.getData();
        
        const message = {
            id: generateId(),
            threadId: threadId,
            content: content,
            timestamp: Date.now()
        };
        
        data.messages.push(message);
        
        // Update thread message count
        const thread = data.threads.find(t => t.id === threadId);
        if (thread) {
            thread.messageCount = (thread.messageCount || 0) + 1;
        }
        
        this.setData(data);
        return message;
    }

    async getMessages(threadId) {
        const data = this.getData();
        return data.messages.filter(m => m.threadId === threadId);
    }

    async getThreads() {
        const data = this.getData();
        return data.threads.sort((a, b) => b.timestamp - a.timestamp);
    }

    async getThread(threadId) {
        const data = this.getData();
        return data.threads.find(t => t.id === threadId) || null;
    }

    async updateThreadTitle(threadId, newTitle) {
        const data = this.getData();
        const thread = data.threads.find(t => t.id === threadId);
        
        if (!thread) throw new Error('Thread not found');
        
        thread.title = newTitle;
        this.setData(data);
    }

    async deleteThread(threadId) {
        const data = this.getData();
        
        data.threads = data.threads.filter(t => t.id !== threadId);
        data.messages = data.messages.filter(m => m.threadId !== threadId);
        
        this.setData(data);
    }

    async saveAppState(key, value) {
        const data = this.getData();
        data.appState[key] = value;
        this.setData(data);
    }

    async getAppState(key) {
        const data = this.getData();
        return data.appState[key] || null;
    }
}

