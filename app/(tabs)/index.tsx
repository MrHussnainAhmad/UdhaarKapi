// app/(tabs)/index.js
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';

const HomeScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();
  const [contacts, setContacts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ youGet: 0, youGive: 0, totalBalance: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const data = await Storage.loadData();
      setContacts(data.contacts);
      setTransactions(data.transactions);
      
      const summaryData = Storage.calculateSummary(data.transactions);
      setSummary(summaryData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, []);

  const handleDeleteContact = (contactId, contactName) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contactName}? All related transactions will also be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.deleteContact(contactId);
            if (success) {
              loadData();
            } else {
              Alert.alert('Error', 'Failed to delete contact');
            }
          },
        },
      ]
    );
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getContactBalance = (contactId) => {
    return Storage.calculateBalance(transactions, contactId);
  };

  const formatCurrency = (amount) => {
    return `Rs ${Math.abs(amount).toLocaleString()}`;
  };

  const handleContactPress = (contactId) => {
    router.push(`/details/${contactId}`);
  };

  const renderContactItem = ({ item }) => {
    const balance = getContactBalance(item.id);
    const isPositive = balance > 0;
    const isNegative = balance < 0;

    return (
      <TouchableOpacity
        style={[styles.contactItem, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => handleContactPress(item.id)}
        onLongPress={() => handleDeleteContact(item.id, item.name)}
        delayLongPress={500}
      >
        <View style={styles.contactLeft}>
          <View 
            style={[
              styles.avatar, 
              { backgroundColor: isPositive ? colors.success : isNegative ? colors.danger : colors.primary }
            ]}
          >
            <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          </View>
          <View style={styles.contactInfo}>
            <Text style={[styles.contactName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>
              {item.phone || 'No phone number'}
            </Text>
          </View>
        </View>
        <View style={styles.contactRight}>
          <Text 
            style={[
              styles.balance, 
              { 
                color: isPositive ? colors.success : isNegative ? colors.danger : colors.textSecondary 
              }
            ]}
          >
            {isPositive ? '+' : isNegative ? '-' : ''}{formatCurrency(balance)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
      <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
        No Contacts Yet
      </Text>
      <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
        Add your first contact and transaction to get started
      </Text>
    </View>
  );

  const renderSummaryCard = (title, amount, color, icon) => (
    <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
      <View style={styles.summaryHeader}>
        <Ionicons name={icon} size={20} color={color} />
        <Text style={[styles.summaryTitle, { color: colors.textSecondary }]}>{title}</Text>
      </View>
      <Text style={[styles.summaryAmount, { color }]}>{formatCurrency(amount)}</Text>
    </View>
  );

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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Summary Section */}
        <View style={styles.summaryGrid}>
          {renderSummaryCard("You'll Get", summary.youGet, colors.success, 'arrow-down-circle')}
          {renderSummaryCard("You'll Give", summary.youGive, colors.danger, 'arrow-up-circle')}
        </View>
        
        {/* Total Balance */}
        <View style={[styles.totalBalance, { backgroundColor: colors.card }]}>
          <Text style={[styles.totalBalanceLabel, { color: colors.textSecondary }]}>
            Total Balance
          </Text>
          <Text 
            style={[
              styles.totalBalanceAmount,
              { 
                color: summary.totalBalance > 0 ? colors.success : 
                       summary.totalBalance < 0 ? colors.danger : colors.text 
              }
            ]}
          >
            {formatCurrency(summary.totalBalance)}
          </Text>
          <Text style={[styles.totalBalanceNote, { color: colors.textSecondary }]}>
            {summary.totalBalance > 0 ? 'You are owed' : 
             summary.totalBalance < 0 ? 'You owe' : 'All settled up'}
          </Text>
        </View>

        {/* Contacts Section */}
        <View style={styles.contactsSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Contacts ({contacts.length})
            </Text>
          </View>
          
          {contacts.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={contacts}
              renderItem={renderContactItem}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  summaryGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalBalance: {
    alignItems: 'center',
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
  },
  totalBalanceLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  totalBalanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  totalBalanceNote: {
    fontSize: 12,
  },
  contactsSection: {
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
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  contactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: 12,
  },
  contactRight: {
    alignItems: 'flex-end',
  },
  balance: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default HomeScreen;