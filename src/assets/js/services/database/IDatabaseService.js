/**
 * Database Interface
 * All implementations must follow this contract
 * This ensures any database backend can be swapped without changing app code
 */

export class IDatabaseService {
    async initialize() { 
        throw new Error('Not implemented'); 
    }
    
    async createThread(firstMessage, category) { 
        throw new Error('Not implemented'); 
    }
    
    async addMessage(threadId, content) { 
        throw new Error('Not implemented'); 
    }
    
    async getMessages(threadId) { 
        throw new Error('Not implemented'); 
    }
    
    async getThreads() { 
        throw new Error('Not implemented'); 
    }
    
    async getThread(threadId) { 
        throw new Error('Not implemented'); 
    }
    
    async updateThreadTitle(threadId, newTitle) { 
        throw new Error('Not implemented'); 
    }
    
    async deleteThread(threadId) { 
        throw new Error('Not implemented'); 
    }
    
    async saveAppState(key, value) { 
        throw new Error('Not implemented'); 
    }
    
    async getAppState(key) { 
        throw new Error('Not implemented'); 
    }
}

