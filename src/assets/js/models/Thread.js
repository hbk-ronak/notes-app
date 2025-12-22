/**
 * Thread Model
 * Represents a conversation/note thread
 */

import { generateId } from '../utils.js';

export class Thread {
    constructor(data = {}) {
        this.id = data.id || generateId();
        this.title = data.title || '';
        this.tag = data.tag || 'captured';
        this.userId = data.userId || null;
        this.createdAt = data.createdAt || Date.now();
        this.updatedAt = data.updatedAt || Date.now();
        this.messageCount = data.messageCount || 0;
        this.isArchived = data.isArchived || false;
        this.isPinned = data.isPinned || false;
        
        this._owner = null;
    }

    /**
     * Gets the owner (lazy loaded)
     * @param {Object} dbService - Database service to fetch user
     * @returns {Promise<User|null>}
     */
    async getOwner(dbService) {
        if (!this._owner && this.userId) {
            this._owner = await dbService.getUser(this.userId);
        }
        return this._owner;
    }

    /**
     * Sets the owner user object (for caching)
     * @param {User} user
     */
    setOwner(user) {
        if (user && user.id === this.userId) {
            this._owner = user;
        }
    }

    /**
     * Checks if user owns this thread
     * @param {string} userId
     * @returns {boolean}
     */
    isOwnedBy(userId) {
        return this.userId === userId;
    }

    /**
     * Validates the thread data
     * @returns {boolean}
     */
    isValid() {
        return (
            this.id &&
            this.title.length > 0 &&
            this.title.length <= 200 &&
            ['captured', 'blocked', 'idea', 'daily', 'state'].includes(this.tag.toLowerCase())
        );
    }

    /**
     * Converts to plain object for storage
     * @returns {Object}
     */
    toJSON() {
        return {
            id: this.id,
            title: this.title,
            tag: this.tag,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt,
            messageCount: this.messageCount,
            userId: this.userId,
            isArchived: this.isArchived,
            isPinned: this.isPinned
        };
    }

    /**
     * Creates from database object
     * @param {Object} data - Raw data from database
     * @returns {Thread}
     */
    static fromJSON(data) {
        return new Thread(data);
    }
}

