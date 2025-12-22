/**
 * Database Factory
 * Creates appropriate database service based on configuration
 */

import { CONFIG } from '../../config.js';
import { DatabaseAdapter } from './DatabaseAdapter.js';
import { IndexedDBService } from './IndexedDBService.js';
import { LocalStorageService } from './LocalStorageService.js';
import { FirebaseService } from './FirebaseService.js';

export class DatabaseFactory {
    /**
     * Creates database service based on configuration
     */
    static create(stateService, config = {}) {
        const implementation = CONFIG.DATABASE.IMPLEMENTATION;
        
        let dbService;
        
        switch (implementation) {
            case 'firebase':
                dbService = new FirebaseService(stateService, config.firebaseConfig);
                break;
                
            case 'localstorage':
                dbService = new LocalStorageService(stateService);
                break;
                
            case 'indexeddb':
            default:
                dbService = new IndexedDBService(stateService);
                break;
        }
        
        return new DatabaseAdapter(dbService);
    }

    /**
     * Creates database with automatic fallback
     * Tries IndexedDB first, falls back to LocalStorage
     */
    static async createWithFallback(stateService) {
        // Try IndexedDB first
        try {
            const indexedDB = new DatabaseAdapter(new IndexedDBService(stateService));
            await indexedDB.initialize();
            return indexedDB;
        } catch (error) {
            console.warn('IndexedDB not available, falling back to LocalStorage', error);
        }

        // Fallback to LocalStorage
        try {
            const localStorage = new DatabaseAdapter(new LocalStorageService(stateService));
            await localStorage.initialize();
            return localStorage;
        } catch (error) {
            throw new Error('No database implementation available');
        }
    }
}

