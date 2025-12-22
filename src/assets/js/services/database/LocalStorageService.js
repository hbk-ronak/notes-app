/**
 * LocalStorage Implementation
 * Lightweight fallback when IndexedDB is not available
 */

import { IDatabaseService } from './IDatabaseService.js';
import { CONFIG } from '../../config.js';
import { Thread, Message } from '../../models/index.js';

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

    async createThread(firstMessage, tag) {
        const data = this.getData();
        
        const words = firstMessage.trim().split(/\s+/).slice(0, 5);
        const title = words.join(' ') + (words.length === 5 ? '...' : '');
        
        const thread = new Thread({
            title: title,
            tag: tag.toLowerCase()
        });
        
        if (!thread.isValid()) {
            throw new Error('Invalid thread data');
        }
        
        data.threads.push(thread.toJSON());
        this.setData(data);
        
        return thread.id;
    }

    async addMessage(threadId, text) {
        const data = this.getData();
        
        const message = new Message({
            text: text,
            threadId: threadId
        });
        
        if (!message.isValid()) {
            throw new Error('Invalid message data');
        }
        
        data.messages.push(message.toJSON());
        
        // Update thread message count and updatedAt
        const threadData = data.threads.find(t => t.id === threadId);
        if (threadData) {
            const thread = Thread.fromJSON(threadData);
            thread.messageCount++;
            thread.updatedAt = Date.now();
            Object.assign(threadData, thread.toJSON());
        }
        
        this.setData(data);
        return message;
    }

    async getMessages(threadId) {
        const data = this.getData();
        return data.messages
            .filter(m => m.threadId === threadId)
            .map(m => Message.fromJSON(m));
    }

    async getThreads() {
        const data = this.getData();
        return data.threads
            .map(t => Thread.fromJSON(t))
            .sort((a, b) => b.updatedAt - a.updatedAt);
    }

    async getThread(threadId) {
        const data = this.getData();
        const threadData = data.threads.find(t => t.id === threadId);
        return threadData ? Thread.fromJSON(threadData) : null;
    }

    async updateThreadTitle(threadId, newTitle) {
        const data = this.getData();
        const threadData = data.threads.find(t => t.id === threadId);
        
        if (!threadData) throw new Error('Thread not found');
        
        const thread = Thread.fromJSON(threadData);
        thread.title = newTitle;
        thread.updatedAt = Date.now();
        
        Object.assign(threadData, thread.toJSON());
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

