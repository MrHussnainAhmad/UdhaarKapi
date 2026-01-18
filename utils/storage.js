// utils/storage.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  CONTACTS: 'udhaarkapi_contacts',
  TRANSACTIONS: 'udhaarkapi_transactions',
  THEME: 'udhaarkapi_theme',
  CURRENCY: 'udhaarkapi_currency',
  CATEGORIES: 'udhaarkapi_categories',
  BILL_GROUPS: 'udhaarkapi_bill_groups',
  SECURITY: 'udhaarkapi_security',
};

const DEFAULT_CATEGORIES = ['Food', 'Travel', 'Shopping', 'Medical', 'Rent', 'Other'];

export const Storage = {
  // Core Data Methods
  async loadData() {
    try {
      const [contacts, transactions, categories, billGroups] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CONTACTS),
        AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.CATEGORIES),
        AsyncStorage.getItem(STORAGE_KEYS.BILL_GROUPS),
      ]);

      let data = {
        contacts: contacts ? JSON.parse(contacts) : [],
        transactions: transactions ? JSON.parse(transactions) : [],
        categories: categories ? JSON.parse(categories) : DEFAULT_CATEGORIES,
        billGroups: billGroups ? JSON.parse(billGroups) : [],
      };

      // Ensure all participants in bill groups have unique IDs
      data.billGroups = data.billGroups.map(billGroup => ({
        ...billGroup,
        participants: billGroup.participants.map((participant, index) => ({
          ...participant,
          id: participant.id || `participant-${billGroup.id}-${index}`
        }))
      }));

      return data;
    } catch (error) {
      console.error('Error loading data:', error);
      return {
        contacts: [],
        transactions: [],
        categories: DEFAULT_CATEGORIES,
        billGroups: [],
      };
    }
  },

  async saveData(data) {
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(data.contacts || [])),
        AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(data.transactions || [])),
        AsyncStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories || DEFAULT_CATEGORIES)),
        AsyncStorage.setItem(STORAGE_KEYS.BILL_GROUPS, JSON.stringify(data.billGroups || [])),
      ]);
      return true;
    } catch (error) {
      console.error('Error saving data:', error);
      return false;
    }
  },

  // Contact Methods
  async addContact(contact) {
    try {
      const data = await this.loadData();
      const newContact = {
        id: Date.now().toString(),
        name: contact.name,
        phone: contact.phone || '',
        transactions: [],
        createdAt: new Date().toISOString(),
      };

      data.contacts.push(newContact);
      const success = await this.saveData(data);
      return success ? newContact : null;
    } catch (error) {
      console.error('Error adding contact:', error);
      return null;
    }
  },

  async deleteContact(contactId) {
    try {
      const data = await this.loadData();
      data.contacts = data.contacts.filter(contact => contact.id !== contactId);
      // Also remove related transactions
      data.transactions = data.transactions.filter(transaction => transaction.contactId !== contactId);
      return await this.saveData(data);
    } catch (error) {
      console.error('Error deleting contact:', error);
      return false;
    }
  },

  // Transaction Methods
  async addTransaction(transaction) {
    try {
      const data = await this.loadData();
      const newTransaction = {
        id: Date.now().toString(),
        ...transaction,
        date: new Date().toISOString(),
      };

      data.transactions.push(newTransaction);
      const success = await this.saveData(data);
      return success ? newTransaction : null;
    } catch (error) {
      console.error('Error adding transaction:', error);
      return null;
    }
  },

  async deleteTransaction(transactionId) {
    try {
      const data = await this.loadData();
      data.transactions = data.transactions.filter(transaction => transaction.id !== transactionId);
      return await this.saveData(data);
    } catch (error) {
      console.error('Error deleting transaction:', error);
      return false;
    }
  },

  // Balance Calculations
  calculateBalance(transactions = [], contactId = null) {
    const filteredTransactions = contactId
      ? transactions.filter(t => t.contactId === contactId)
      : transactions;

    return filteredTransactions.reduce((balance, transaction) => {
      const type = (transaction.type || 'lent').toLowerCase();
      const amount = Math.abs(transaction.amount || 0);

      if (type === 'borrowed') {
        return balance - amount;
      }
      // Default to adding for 'lent' or unknown types (safe fallback)
      return balance + amount;
    }, 0);
  },

  calculateSummary(transactions = []) {
    const summary = transactions.reduce((acc, transaction) => {
      const type = (transaction.type || 'lent').toLowerCase();
      const amount = Math.abs(transaction.amount || 0);

      if (type === 'borrowed') {
        acc.youGive += amount;
        acc.totalBalance -= amount;
      } else {
        acc.youGet += amount;
        acc.totalBalance += amount;
      }
      return acc;
    }, { youGet: 0, youGive: 0, totalBalance: 0 });

    return summary;
  },

  // Theme Methods
  async getTheme() {
    try {
      const theme = await AsyncStorage.getItem(STORAGE_KEYS.THEME);
      return theme || 'system';
    } catch (error) {
      console.error('Error getting theme:', error);
      return 'system';
    }
  },

  async saveTheme(theme) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME, theme);
      return true;
    } catch (error) {
      console.error('Error saving theme:', error);
      return false;
    }
  },

  // Currency Methods
  async getCurrency() {
    try {
      const currency = await AsyncStorage.getItem(STORAGE_KEYS.CURRENCY);
      return currency || 'PKR';
    } catch (error) {
      console.error('Error getting currency:', error);
      return 'PKR';
    }
  },

  async saveCurrency(currency) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENCY, currency);
      return true;
    } catch (error) {
      console.error('Error saving currency:', error);
      return false;
    }
  },

  // Security Methods - REMOVED APPLOCK DEFAULT
  async getSecuritySettings() {
    try {
      const settings = await AsyncStorage.getItem(STORAGE_KEYS.SECURITY);
      // Default only involves privacyMode now
      return settings ? JSON.parse(settings) : { privacyMode: false };
    } catch (error) {
      console.error('Error getting security settings:', error);
      return { privacyMode: false };
    }
  },

  async saveSecuritySettings(settings) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SECURITY, JSON.stringify(settings));
      return true;
    } catch (error) {
      console.error('Error saving security settings:', error);
      return false;
    }
  },

  // Category Methods
  async addCategory(category) {
    try {
      const data = await this.loadData();
      if (!data.categories.includes(category)) {
        data.categories.push(category);
        await this.saveData(data);
      }
      return true;
    } catch (error) {
      console.error('Error adding category:', error);
      return false;
    }
  },

  async deleteCategory(category) {
    try {
      const data = await this.loadData();
      data.categories = data.categories.filter(cat => cat !== category);
      await this.saveData(data);
      return true;
    } catch (error) {
      console.error('Error deleting category:', error);
      return false;
    }
  },

  // Bill Group Methods
  async createBillGroup(billGroup) {
    try {
      const data = await this.loadData();
      const newBillGroup = {
        id: Date.now().toString(),
        ...billGroup,
        participants: billGroup.participants.map(participant => ({
          ...participant,
          id: participant.id || `participant-${Date.now()}-${Math.random()}`,
          paid: false,
          paidAmount: 0,
          remainingAmount: parseFloat(participant.amount),
          settlements: []
        })),
        createdAt: new Date().toISOString(),
      };

      data.billGroups.push(newBillGroup);
      await this.saveData(data);
      return newBillGroup;
    } catch (error) {
      console.error('Error creating bill group:', error);
      return null;
    }
  },

  async deleteBillGroup(billGroupId) {
    try {
      const data = await this.loadData();
      data.billGroups = data.billGroups.filter(group => group.id !== billGroupId);
      await this.saveData(data);
      return true;
    } catch (error) {
      console.error('Error deleting bill group:', error);
      return false;
    }
  },

  // Backup Methods
  async exportData() {
    try {
      const data = await this.loadData();
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Error exporting data:', error);
      return null;
    }
  },

  async clearAllData() {
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.CONTACTS),
        AsyncStorage.removeItem(STORAGE_KEYS.TRANSACTIONS),
        AsyncStorage.removeItem(STORAGE_KEYS.CATEGORIES),
        AsyncStorage.removeItem(STORAGE_KEYS.BILL_GROUPS),
        AsyncStorage.removeItem(STORAGE_KEYS.THEME),
        AsyncStorage.removeItem(STORAGE_KEYS.CURRENCY),
        AsyncStorage.removeItem(STORAGE_KEYS.SECURITY),
      ]);
      return true;
    } catch (error) {
      console.error('Error clearing data:', error);
      return false;
    }
  },
};