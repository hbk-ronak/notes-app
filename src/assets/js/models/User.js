/**
 * User Model
 * Represents an authenticated user
 */

import { generateId } from '../utils.js';

export class User {
    constructor(data = {}) {
        this.id = data.id || generateId();
        this.email = data.email || null;
        this.displayName = data.displayName || 'Anonymous';
        this.photoURL = data.photoURL || null;
        this.createdAt = data.createdAt || Date.now();
        this.lastLoginAt = data.lastLoginAt || Date.now();
        
        this.preferences = data.preferences || {
            theme: 'dark',
            defaultTag: 'captured'
        };
    }

    /**
     * Validates the user data
     * @returns {boolean}
     */
    isValid() {
        return this.id && this.displayName;
    }

    /**
     * Converts to plain object for storage
     * @returns {Object}
     */
    toJSON() {
        return {
            id: this.id,
            email: this.email,
            displayName: this.displayName,
            photoURL: this.photoURL,
            createdAt: this.createdAt,
            lastLoginAt: this.lastLoginAt,
            preferences: this.preferences
        };
    }

    /**
     * Creates from database object
     * @param {Object} data - Raw data from database
     * @returns {User}
     */
    static fromJSON(data) {
        return new User(data);
    }

    /**
     * Creates from Firebase Auth user
     * @param {Object} firebaseUser - Firebase auth user object
     * @returns {User}
     */
    static fromFirebaseAuth(firebaseUser) {
        return new User({
            id: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Anonymous',
            photoURL: firebaseUser.photoURL,
            lastLoginAt: Date.now()
        });
    }
}

