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

