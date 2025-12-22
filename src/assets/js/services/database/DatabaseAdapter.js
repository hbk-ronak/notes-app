/**
 * Database Adapter
 * Allows switching between different database implementations
 * without changing application code
 */

import { IDatabaseService } from './IDatabaseService.js';
import { IndexedDBService } from './IndexedDBService.js';
import { LocalStorageService } from './LocalStorageService.js';
import { FirebaseService } from './FirebaseService.js';
import { CONFIG } from '../../config.js';

export class DatabaseAdapter extends IDatabaseService {
    constructor(implementation) {
        super();
        this.implementation = implementation;
        this.implementationType = this.getImplementationType(implementation);
    }

    /**
     * Gets the type of database implementation
     */
    getImplementationType(implementation) {
        if (implementation instanceof IndexedDBService) return 'IndexedDB';
        if (implementation instanceof LocalStorageService) return 'LocalStorage';
        if (implementation instanceof FirebaseService) return 'Firebase';
        return 'Unknown';
    }

    /**
     * Logs database operation for debugging
     */
    logOperation(operation, ...args) {
        // Logging disabled in production
    }

    async initialize() {
        this.logOperation('initialize');
        return await this.implementation.initialize();
    }

    async createThread(firstMessage, category) {
        this.logOperation('createThread', { firstMessage, category });
        return await this.implementation.createThread(firstMessage, category);
    }

    async addMessage(threadId, content) {
        this.logOperation('addMessage', { threadId, content });
        return await this.implementation.addMessage(threadId, content);
    }

    async getMessages(threadId) {
        this.logOperation('getMessages', { threadId });
        return await this.implementation.getMessages(threadId);
    }

    async getThreads() {
        this.logOperation('getThreads');
        return await this.implementation.getThreads();
    }

    async getThread(threadId) {
        this.logOperation('getThread', { threadId });
        return await this.implementation.getThread(threadId);
    }

    async updateThreadTitle(threadId, newTitle) {
        this.logOperation('updateThreadTitle', { threadId, newTitle });
        return await this.implementation.updateThreadTitle(threadId, newTitle);
    }

    async deleteThread(threadId) {
        this.logOperation('deleteThread', { threadId });
        return await this.implementation.deleteThread(threadId);
    }

    async saveAppState(key, value) {
        this.logOperation('saveAppState', { key, value });
        return await this.implementation.saveAppState(key, value);
    }

    async getAppState(key) {
        this.logOperation('getAppState', { key });
        return await this.implementation.getAppState(key);
    }

    /**
     * Gets current implementation type
     */
    getType() {
        return this.implementationType;
    }

    /**
     * Checks if implementation is available
     */
    async isAvailable() {
        try {
            await this.implementation.initialize();
            return true;
        } catch (error) {
            return false;
        }
    }
}

