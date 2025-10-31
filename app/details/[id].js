// app/details/[id].js
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';

const ContactDetailsScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const [contact, setContact] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadContactData();
  }, [id]);

  const loadContactData = async () => {
    try {
      const data = await Storage.loadData();
      const contactData = data.contacts.find(c => c.id === id);
      
      if (!contactData) {
        Alert.alert('Error', 'Contact not found');
        router.back();
        return;
      }

      setContact(contactData);
      
      const contactTransactions = data.transactions
        .filter(t => t.contactId === id)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setTransactions(contactTransactions);
      
      const contactBalance = Storage.calculateBalance(data.transactions, id);
      setBalance(contactBalance);
    } catch (error) {
      console.error('Error loading contact data:', error);
      Alert.alert('Error', 'Failed to load contact data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTransaction = (transactionId, amount, type) => {
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete this ${type === 'lent' ? 'lent' : 'borrowed'} transaction of Rs ${amount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.deleteTransaction(transactionId);
            if (success) {
              loadContactData();
            } else {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const formatCurrency = (amount) => {
    return `Rs ${Math.abs(amount).toLocaleString()}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderTransactionItem = ({ item }) => {
    const isLent = item.type === 'lent';
    
    return (
      <TouchableOpacity
        style={[styles.transactionItem, { backgroundColor: colors.card, borderColor: colors.border }]}
        onLongPress={() => handleDeleteTransaction(item.id, item.amount, item.type)}
        delayLongPress={500}
      >
        <View style={styles.transactionLeft}>
          <View 
            style={[
              styles.transactionIcon,
              { backgroundColor: isLent ? colors.success : colors.danger }
            ]}
          >
            <Ionicons 
              name={isLent ? 'arrow-down' : 'arrow-up'} 
              size={16} 
              color="white" 
            />
          </View>
          <View style={styles.transactionInfo}>
            <Text style={[styles.transactionType, { color: colors.text }]}>
              {isLent ? 'You gave money' : 'You took money'}
            </Text>
            <Text style={[styles.transactionDate, { color: colors.textSecondary }]}>
              {formatDate(item.date)}
            </Text>
            {item.note ? (
              <Text style={[styles.transactionNote, { color: colors.textSecondary }]}>
                {item.note}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.transactionRight}>
          <Text 
            style={[
              styles.transactionAmount,
              { color: isLent ? colors.success : colors.danger }
            ]}
          >
            {isLent ? '+' : '-'}{formatCurrency(item.amount)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: colors.text }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!contact) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: colors.text }}>Contact not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isPositive = balance > 0;
  const isNegative = balance < 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView}>
        {/* Contact Info Card */}
        <View style={[styles.contactCard, { backgroundColor: colors.card }]}>
          <View 
            style={[
              styles.avatarLarge, 
              { 
                backgroundColor: isPositive ? colors.success : isNegative ? colors.danger : colors.primary 
              }
            ]}
          >
            <Text style={styles.avatarLargeText}>{getInitials(contact.name)}</Text>
          </View>
          <Text style={[styles.contactName, { color: colors.text }]}>{contact.name}</Text>
          {contact.phone ? (
            <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>{contact.phone}</Text>
          ) : null}
          
          <View style={styles.balanceSection}>
            <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>Current Balance</Text>
            <Text 
              style={[
                styles.balanceAmount,
                { 
                  color: isPositive ? colors.success : isNegative ? colors.danger : colors.text 
                }
              ]}
            >
              {isPositive ? '+' : isNegative ? '-' : ''}{formatCurrency(balance)}
            </Text>
            <Text style={[styles.balanceStatus, { color: colors.textSecondary }]}>
              {isPositive ? `${contact.name} owes you` : 
               isNegative ? `You owe ${contact.name}` : 
               'All settled up'}
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: colors.success }]}
            onPress={() => router.push({
              pathname: '/(tabs)/add',
              params: { prefillContact: contact.id, type: 'lent' }
            })}
          >
            <Ionicons name="arrow-down" size={20} color="white" />
            <Text style={styles.quickActionText}>I Gave Money</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: colors.danger }]}
            onPress={() => router.push({
              pathname: '/(tabs)/add',
              params: { prefillContact: contact.id, type: 'borrowed' }
            })}
          >
            <Ionicons name="arrow-up" size={20} color="white" />
            <Text style={styles.quickActionText}>I Took Money</Text>
          </TouchableOpacity>
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Transaction History ({transactions.length})
            </Text>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyTransactions}>
              <Ionicons name="receipt-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyTransactionsTitle, { color: colors.text }]}>
                No Transactions
              </Text>
              <Text style={[styles.emptyTransactionsText, { color: colors.textSecondary }]}>
                Add your first transaction with {contact.name}
              </Text>
            </View>
          ) : (
            <FlatList
              data={transactions}
              renderItem={renderTransactionItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contactCard: {
    alignItems: 'center',
    padding: 24,
    margin: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarLargeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 24,
  },
  contactName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: 16,
    marginBottom: 20,
  },
  balanceSection: {
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  balanceStatus: {
    fontSize: 14,
  },
  quickActions: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  quickActionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  transactionsSection: {
    flex: 1,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  transactionNote: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyTransactions: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTransactionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyTransactionsText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ContactDetailsScreen;