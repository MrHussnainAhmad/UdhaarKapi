// app/(tabs)/add.js

//added keyboard avoiding view
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Contacts from 'expo-contacts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';

const AddTransactionScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();

  const [contacts, setContacts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  // Refactored to boolean to prevent string errors
  const [isLent, setIsLent] = useState(true);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [showContactModal, setShowContactModal] = useState(false);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currency, setCurrency] = useState('PKR');

  // Phone Contacts State
  const [phoneContacts, setPhoneContacts] = useState([]);
  const [showPhoneContactsModal, setShowPhoneContactsModal] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const { prefillContact, type } = useLocalSearchParams();

  useFocusEffect(
    useCallback(() => {
      loadCurrency();

      // Handle prefill params if they exist
      if (prefillContact && contacts.length > 0) {
        const contact = contacts.find(c => c.id === prefillContact);
        if (contact) {
          setSelectedContact(contact);
        }
      }
      if (type) {
        setIsLent(type === 'lent');
      }
    }, [prefillContact, type, contacts])
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await Storage.loadData();
      setContacts(data.contacts);
      setTransactions(data.transactions);
      await loadCurrency();
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCurrency = async () => {
    try {
      const savedCurrency = await Storage.getCurrency();
      setCurrency(savedCurrency);
    } catch (error) {
      console.error('Error loading currency:', error);
    }
  };

  const handleImportContacts = async () => {
    setLoadingContacts(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();

      if (status === 'granted') {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers],
          sort: Contacts.SortTypes.FirstName
        });

        if (data.length > 0) {
          // Filter contacts that have a name and at least one phone number
          const validContacts = data.filter(c => c.name && c.phoneNumbers && c.phoneNumbers.length > 0);
          setPhoneContacts(validContacts);
          setShowPhoneContactsModal(true);
          setShowAddContactModal(false); // Hide the manual add modal temporarily
        } else {
          Alert.alert('No Contacts', 'No contacts found on your phone.');
        }
      } else {
        Alert.alert(
          'Permission Required',
          'Giving Contact Permission will make it easier! You can still add contacts manually.'
        );
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
      Alert.alert('Error', 'Failed to fetch contacts');
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleSelectPhoneContact = (contact) => {
    const name = contact.name || '';
    // Get the first phone number available
    let phone = '';
    if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
      phone = contact.phoneNumbers[0].number || '';
    }

    setNewContactName(name);
    setNewContactPhone(phone);

    setShowPhoneContactsModal(false);
    setShowAddContactModal(true); // Re-open the add modal with filled data
  };

  const handleAddContact = async () => {
    if (!newContactName.trim()) {
      Alert.alert('Error', 'Please enter a contact name');
      return;
    }

    const newContact = await Storage.addContact({
      name: newContactName.trim(),
      phone: newContactPhone.trim()
    });

    if (newContact) {
      setContacts(prev => [...prev, newContact]);
      setSelectedContact(newContact);
      setShowAddContactModal(false);
      setShowContactModal(false);
      setNewContactName('');
      setNewContactPhone('');
      Alert.alert('Success', 'Contact added successfully');
    } else {
      Alert.alert('Error', 'Failed to add contact');
    }
  };

  const handleSubmit = async () => {
    if (!selectedContact) {
      Alert.alert('Error', 'Please select a contact');
      return;
    }

    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const transactionData = {
      contactId: selectedContact.id,
      contactName: selectedContact.name,
      type: isLent ? 'lent' : 'borrowed', // Explicitly set type based on boolean
      amount: parseFloat(amount),
      note: note.trim(),
      currency: currency,
    };

    const newTransaction = await Storage.addTransaction(transactionData);

    if (newTransaction) {
      // Update local state immediately so balance reflects correctly
      setTransactions(prev => [...prev, newTransaction]);

      Alert.alert(
        'Success',
        `Transaction added successfully`,
        [
          {
            text: 'OK',
            onPress: () => {
              setAmount('');
              setNote('');
              router.back();
            }
          }
        ]
      );
    } else {
      Alert.alert('Error', 'Failed to add transaction');
    }
  };

  const getContactBalance = (contactId) => {
    return Storage.calculateBalance(transactions, contactId);
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatCurrency = (amount) => {
    return `${currency} ${Math.abs(amount).toLocaleString()}`;
  };

  const renderContactItem = ({ item }) => {
    const balance = getContactBalance(item.id);
    const isPositive = balance > 0;
    const isNegative = balance < 0;

    return (
      <TouchableOpacity
        style={[styles.contactModalItem, { backgroundColor: colors.card }]}
        onPress={() => {
          setSelectedContact(item);
          setShowContactModal(false);
        }}
      >
        <View style={styles.contactModalLeft}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: isPositive ? colors.success : isNegative ? colors.danger : colors.primary }
            ]}
          >
            <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          </View>
          <View>
            <Text style={[styles.contactModalName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.contactModalBalance, { color: colors.textSecondary }]}>
              Balance: {isPositive ? '+' : isNegative ? '-' : ''}{formatCurrency(balance)}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text style={{ color: colors.text }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Transaction Type Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Transaction Type</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  { backgroundColor: colors.card },
                  isLent && { borderColor: colors.success, borderWidth: 2 }
                ]}
                onPress={() => setIsLent(true)}
              >
                <Ionicons
                  name="arrow-down-circle"
                  size={24}
                  color={isLent ? colors.success : colors.textSecondary}
                />
                <Text style={[
                  styles.typeButtonText,
                  { color: isLent ? colors.success : colors.textSecondary }
                ]}>
                  Maine Diye
                </Text>
                <Text style={[styles.typeButtonSubtext, { color: colors.textSecondary }]}>
                  (You Gave)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  { backgroundColor: colors.card },
                  !isLent && { borderColor: colors.danger, borderWidth: 2 }
                ]}
                onPress={() => setIsLent(false)}
              >
                <Ionicons
                  name="arrow-up-circle"
                  size={24}
                  color={!isLent ? colors.danger : colors.textSecondary}
                />
                <Text style={[
                  styles.typeButtonText,
                  { color: !isLent ? colors.danger : colors.textSecondary }
                ]}>
                  Maine Liye
                </Text>
                <Text style={[styles.typeButtonSubtext, { color: colors.textSecondary }]}>
                  (You Took)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Contact Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Contact</Text>
            <TouchableOpacity
              style={[styles.contactSelector, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowContactModal(true)}
            >
              {selectedContact ? (
                <View style={styles.selectedContact}>
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: colors.primary,
                        marginRight: 12
                      }
                    ]}
                  >
                    <Text style={styles.avatarText}>{getInitials(selectedContact.name)}</Text>
                  </View>
                  <View>
                    <Text style={[styles.selectedContactName, { color: colors.text }]}>
                      {selectedContact.name}
                    </Text>
                    <Text style={[styles.selectedContactBalance, { color: colors.textSecondary }]}>
                      Balance: {formatCurrency(getContactBalance(selectedContact.id))}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.contactPlaceholder}>
                  <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.contactPlaceholderText, { color: colors.textSecondary }]}>
                    Select a contact
                  </Text>
                </View>
              )}
              <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Amount Input */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Amount ({currency})</Text>
            <View style={[styles.amountContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>{currency}</Text>
              <TextInput
                style={[styles.amountInput, { color: colors.text }]}
                placeholder={`Enter amount in ${currency}`}
                placeholderTextColor={colors.textSecondary}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                returnKeyType="done"
              />
            </View>
          </View>

          {/* Note Input */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Note (Optional)</Text>
            <TextInput
              style={[styles.noteInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
              placeholder="Add a note for this transaction"
              placeholderTextColor={colors.textSecondary}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              returnKeyType="done"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              {
                backgroundColor: isLent ? colors.success : colors.danger,
                opacity: selectedContact && amount ? 1 : 0.5
              }
            ]}
            onPress={handleSubmit}
            disabled={!selectedContact || !amount}
          >
            <Ionicons
              name={isLent ? 'arrow-down-circle' : 'arrow-up-circle'}
              size={20}
              color="white"
            />
            <Text style={styles.submitButtonText}>
              {isLent ? 'I Gave Money' : 'I Took Money'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Add Contact Modal */}
        <Modal
          visible={showAddContactModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Contact</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowAddContactModal(false);
                  setNewContactName('');
                  setNewContactPhone('');
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.addContactForm}>
              {/* Import Button */}
              <TouchableOpacity
                style={[styles.importButton, { borderColor: colors.primary }]}
                onPress={handleImportContacts}
                disabled={loadingContacts}
              >
                {loadingContacts ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : (
                  <>
                    <Ionicons name="people" size={20} color={colors.primary} />
                    <Text style={[styles.importButtonText, { color: colors.primary }]}>Import from Phonebook</Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={[styles.orText, { color: colors.textSecondary }]}>- OR -</Text>

              <View style={styles.formSection}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Name *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                  placeholder="Enter contact name"
                  placeholderTextColor={colors.textSecondary}
                  value={newContactName}
                  onChangeText={setNewContactName}
                  autoFocus
                />
              </View>

              <View style={styles.formSection}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Phone Number (Optional)</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                  placeholder="Enter phone number"
                  placeholderTextColor={colors.textSecondary}
                  value={newContactPhone}
                  onChangeText={setNewContactPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => {
                    setShowAddContactModal(false);
                    setNewContactName('');
                    setNewContactPhone('');
                  }}
                >
                  <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: colors.primary }]}
                  onPress={handleAddContact}
                  disabled={!newContactName.trim()}
                >
                  <Text style={styles.saveButtonText}>Add Contact</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* Phone Contacts Selection Modal */}
        <Modal
          visible={showPhoneContactsModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Phone Contact</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowPhoneContactsModal(false);
                  setShowAddContactModal(true);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={phoneContacts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.contactModalItem, { borderColor: colors.border }]}
                  onPress={() => handleSelectPhoneContact(item)}
                >
                  <View style={styles.contactModalLeft}>
                    <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                      <Text style={styles.avatarText}>{item.name?.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View>
                      <Text style={[styles.contactModalName, { color: colors.text }]}>{item.name}</Text>
                      {item.phoneNumbers && item.phoneNumbers.length > 0 && (
                        <Text style={{ color: colors.textSecondary }}>{item.phoneNumbers[0].number}</Text>
                      )}
                    </View>
                  </View>
                  <Ionicons name="add-circle" size={24} color={colors.primary} />
                </TouchableOpacity>
              )}
            />
          </SafeAreaView>
        </Modal>

        {/* Contact Selection Modal */}
        <Modal
          visible={showContactModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Contact</Text>
              <TouchableOpacity
                onPress={() => setShowContactModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Add Contact Button in Contact Modal */}
            <TouchableOpacity
              style={[styles.addContactHeader, { backgroundColor: colors.primary }]}
              onPress={() => setShowAddContactModal(true)}
            >
              <Ionicons name="person-add" size={20} color="white" />
              <Text style={styles.addContactHeaderText}>Add New Contact</Text>
            </TouchableOpacity>

            {contacts.length === 0 ? (
              <View style={styles.emptyContacts}>
                <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyContactsTitle, { color: colors.text }]}>
                  No Contacts
                </Text>
                <Text style={[styles.emptyContactsText, { color: colors.textSecondary }]}>
                  Add your first contact to get started
                </Text>
              </View>
            ) : (
              <FlatList
                data={contacts}
                renderItem={renderContactItem}
                keyExtractor={(item) => item.id}
                style={styles.contactsList}
              />
            )}
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    padding: 16,
    flexGrow: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  typeButtonSubtext: {
    fontSize: 12,
  },
  contactSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectedContact: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectedContactName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  selectedContactBalance: {
    fontSize: 12,
  },
  contactPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  contactPlaceholderText: {
    fontSize: 16,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  noteInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 100,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  addContactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
    margin: 16,
    borderRadius: 12,
  },
  addContactHeaderText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  contactsList: {
    flex: 1,
  },
  contactModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  contactModalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactModalName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  contactModalBalance: {
    fontSize: 12,
  },
  emptyContacts: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyContactsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyContactsText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  addContactForm: {
    flex: 1,
    padding: 16,
  },
  formSection: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    borderStyle: 'dashed',
    marginBottom: 16
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: '600'
  },
  orText: {
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 12,
    fontWeight: '600'
  }
});

export default AddTransactionScreen;