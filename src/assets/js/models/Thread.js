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
        this.createdAt = data.createdAt || Date.now();
        this.updatedAt = data.updatedAt || Date.now();
        this.messageCount = data.messageCount || 0;
        this.userId = data.userId || null;
        this.isArchived = data.isArchived || false;
        this.isPinned = data.isPinned || false;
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

