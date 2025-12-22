/**
 * IndexedDB Implementation
 * Production-ready database service using IndexedDB
 */

import { IDatabaseService } from './IDatabaseService.js';
import { CONFIG } from '../../config.js';
import { generateId, escapeHtml } from '../../utils.js';

export class IndexedDBService extends IDatabaseService {
    constructor(stateService) {
        super();
        this.stateService = stateService;
    }

    /**
     * Initializes IndexedDB
     * @returns {Promise<IDBDatabase>}
     */
    async initialize() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(CONFIG.DATABASE.NAME, CONFIG.DATABASE.VERSION);
            
            request.onerror = () => reject(new Error('Failed to open database'));
            request.onsuccess = (event) => {
                const db = event.target.result;
                this.stateService.set('db', db);
                resolve(db);
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Threads store
                if (!db.objectStoreNames.contains(CONFIG.DATABASE.STORES.THREADS)) {
                    const threadStore = db.createObjectStore(CONFIG.DATABASE.STORES.THREADS, { keyPath: 'id' });
                    threadStore.createIndex('timestamp', 'timestamp', { unique: false });
                    threadStore.createIndex('category', 'category', { unique: false });
                }
                
                // Messages store
                if (!db.objectStoreNames.contains(CONFIG.DATABASE.STORES.MESSAGES)) {
                    const messageStore = db.createObjectStore(CONFIG.DATABASE.STORES.MESSAGES, { keyPath: 'id' });
                    messageStore.createIndex('threadId', 'threadId', { unique: false });
                    messageStore.createIndex('timestamp', 'timestamp', { unique: false });
                }
                
                // App state store
                if (!db.objectStoreNames.contains(CONFIG.DATABASE.STORES.APP_STATE)) {
                    db.createObjectStore(CONFIG.DATABASE.STORES.APP_STATE, { keyPath: 'key' });
                }
            };
        });
    }

    /**
     * Wraps IDBRequest in Promise
     * @param {IDBRequest} request
     * @returns {Promise}
     */
    promisifyRequest(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Wraps IDBTransaction in Promise
     * @param {IDBTransaction} transaction
     * @returns {Promise}
     */
    promisifyTransaction(transaction) {
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    /**
     * Creates a new thread
     * @param {string} firstMessage - First message content
     * @param {string} category - Thread category
     * @returns {Promise<string>} Thread ID
     */
    async createThread(firstMessage, category) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const words = firstMessage.trim().split(/\s+/).slice(0, 5);
        const title = words.join(' ') + (words.length === 5 ? '...' : '');
        
        const thread = {
            id: generateId(),
            title: title,
            category: category,
            timestamp: Date.now(),
            messageCount: 0
        };
        
        const tx = db.transaction([CONFIG.DATABASE.STORES.THREADS], 'readwrite');
        await this.promisifyRequest(tx.objectStore(CONFIG.DATABASE.STORES.THREADS).add(thread));
        await this.promisifyTransaction(tx);
        
        return thread.id;
    }

    /**
     * Adds message to thread
     * @param {string} threadId - Thread ID
     * @param {string} content - Message content
     * @returns {Promise<Object>} Created message
     */
    async addMessage(threadId, content) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const message = {
            id: generateId(),
            threadId: threadId,
            content: content,
            timestamp: Date.now()
        };
        
        const tx = db.transaction([CONFIG.DATABASE.STORES.MESSAGES, CONFIG.DATABASE.STORES.THREADS], 'readwrite');
        
        // Add message
        await this.promisifyRequest(tx.objectStore(CONFIG.DATABASE.STORES.MESSAGES).add(message));
        
        // Update thread message count
        const thread = await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.THREADS).get(threadId)
        );
        
        if (thread) {
            thread.messageCount = (thread.messageCount || 0) + 1;
            await this.promisifyRequest(tx.objectStore(CONFIG.DATABASE.STORES.THREADS).put(thread));
        }
        
        await this.promisifyTransaction(tx);
        return message;
    }

    /**
     * Gets all messages for a thread
     * @param {string} threadId - Thread ID
     * @returns {Promise<Array>} Messages
     */
    async getMessages(threadId) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.MESSAGES], 'readonly');
        const index = tx.objectStore(CONFIG.DATABASE.STORES.MESSAGES).index('threadId');
        return await this.promisifyRequest(index.getAll(threadId));
    }

    /**
     * Gets all threads sorted by timestamp
     * @returns {Promise<Array>} Threads
     */
    async getThreads() {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.THREADS], 'readonly');
        const threads = await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.THREADS).getAll()
        );
        return threads.sort((a, b) => b.timestamp - a.timestamp);
    }

    /**
     * Gets a single thread
     * @param {string} threadId - Thread ID
     * @returns {Promise<Object|null>} Thread object
     */
    async getThread(threadId) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.THREADS], 'readonly');
        return await this.promisifyRequest(tx.objectStore(CONFIG.DATABASE.STORES.THREADS).get(threadId));
    }

    /**
     * Updates thread title
     * @param {string} threadId - Thread ID
     * @param {string} newTitle - New title
     * @returns {Promise<void>}
     */
    async updateThreadTitle(threadId, newTitle) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.THREADS], 'readwrite');
        const thread = await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.THREADS).get(threadId)
        );
        
        if (!thread) throw new Error('Thread not found');
        
        thread.title = newTitle;
        await this.promisifyRequest(tx.objectStore(CONFIG.DATABASE.STORES.THREADS).put(thread));
        await this.promisifyTransaction(tx);
    }

    /**
     * Deletes thread and its messages
     * @param {string} threadId - Thread ID
     * @returns {Promise<void>}
     */
    async deleteThread(threadId) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction(
            [CONFIG.DATABASE.STORES.THREADS, CONFIG.DATABASE.STORES.MESSAGES],
            'readwrite'
        );
        
        // Delete all messages
        const messagesStore = tx.objectStore(CONFIG.DATABASE.STORES.MESSAGES);
        const messagesIndex = messagesStore.index('threadId');
        const messages = await this.promisifyRequest(messagesIndex.getAll(threadId));
        
        for (const msg of messages) {
            await this.promisifyRequest(messagesStore.delete(msg.id));
        }
        
        // Delete thread
        await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.THREADS).delete(threadId)
        );
        
        await this.promisifyTransaction(tx);
    }

    /**
     * Saves app state
     * @param {string} key - State key
     * @param {*} value - State value
     * @returns {Promise<void>}
     */
    async saveAppState(key, value) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.APP_STATE], 'readwrite');
        await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.APP_STATE).put({ key, value })
        );
        await this.promisifyTransaction(tx);
    }

    /**
     * Gets app state
     * @param {string} key - State key
     * @returns {Promise<*>} State value
     */
    async getAppState(key) {
        const db = this.stateService.get('db');
        if (!db) throw new Error('Database not initialized');

        const tx = db.transaction([CONFIG.DATABASE.STORES.APP_STATE], 'readonly');
        const result = await this.promisifyRequest(
            tx.objectStore(CONFIG.DATABASE.STORES.APP_STATE).get(key)
        );
        return result ? result.value : null;
    }
}

