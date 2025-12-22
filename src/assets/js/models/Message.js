/**
 * Message Model
 * Represents a single message within a thread
 */

import { generateId } from '../utils.js';

export class Message {
    constructor(data = {}) {
        this.id = data.id || generateId();
        this.text = data.text || '';
        this.threadId = data.threadId || null;
        this.sentAt = data.sentAt || Date.now();
        this.sender = data.sender || 'user';
        this.userId = data.userId || null;
        this.isEdited = data.isEdited || false;
        this.editedAt = data.editedAt || null;
        this.isDeleted = data.isDeleted || false;
        
        this._author = null;
    }

    /**
     * Gets the author (lazy loaded)
     * @param {Object} dbService - Database service to fetch user
     * @returns {Promise<User|null>}
     */
    async getAuthor(dbService) {
        if (!this._author && this.userId) {
            this._author = await dbService.getUser(this.userId);
        }
        return this._author;
    }

    /**
     * Sets the author user object (for caching)
     * @param {User} user
     */
    setAuthor(user) {
        if (user && user.id === this.userId) {
            this._author = user;
        }
    }

    /**
     * Checks if user authored this message
     * @param {string} userId
     * @returns {boolean}
     */
    isAuthoredBy(userId) {
        return this.userId === userId;
    }

    /**
     * Validates the message data
     * @returns {boolean}
     */
    isValid() {
        return (
            this.id &&
            this.text.length > 0 &&
            this.text.length <= 10000 &&
            this.threadId
        );
    }

    /**
     * Converts to plain object for storage
     * @returns {Object}
     */
    toJSON() {
        return {
            id: this.id,
            text: this.text,
            threadId: this.threadId,
            sentAt: this.sentAt,
            sender: this.sender,
            userId: this.userId,
            isEdited: this.isEdited,
            editedAt: this.editedAt,
            isDeleted: this.isDeleted
        };
    }

    /**
     * Creates from database object
     * @param {Object} data - Raw data from database
     * @returns {Message}
     */
    static fromJSON(data) {
        return new Message(data);
    }
}

