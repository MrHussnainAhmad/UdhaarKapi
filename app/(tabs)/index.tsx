// app/(tabs)/index.js
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [currency, setCurrency] = useState('PKR');

  // ✅ Privacy Mode State
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [showSensitiveAmounts, setShowSensitiveAmounts] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [data, securitySettings, savedCurrency] = await Promise.all([
        Storage.loadData(),
        Storage.getSecuritySettings(),
        Storage.getCurrency()
      ]);

      setContacts(data.contacts);
      setTransactions(data.transactions);

      // ✅ Load Privacy Setting
      const privacyEnabled = securitySettings?.privacyMode || false;
      setIsPrivacyMode(privacyEnabled);
      setShowSensitiveAmounts(!privacyEnabled);

      // ✅ Load Currency
      setCurrency(savedCurrency || 'PKR');

      const summaryData = Storage.calculateSummary(data.transactions);
      setSummary(summaryData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Ghalti', 'Data load nahi hua');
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
      'Delete?',
      `${contactName} ko delete karna hai?`,
      [
        { text: 'Nahi', style: 'cancel' },
        {
          text: 'Haan',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.deleteContact(contactId);
            if (success) loadData();
          },
        },
      ]
    );
  };

  const getInitials = (name) => name ? name.charAt(0).toUpperCase() : '?';

  const getContactBalance = (contactId) => Storage.calculateBalance(transactions, contactId);

  // ✅ Helper to Hide Money
  const formatCurrency = (amount) => {
    if (isPrivacyMode && !showSensitiveAmounts) return '****';
    return `${currency} ${Math.abs(amount).toLocaleString()}`;
  };

  const toggleAmountVisibility = () => {
    if (!isPrivacyMode) return;
    setShowSensitiveAmounts((prev) => !prev);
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
        style={[styles.contactItem, { backgroundColor: colors.card, shadowColor: colors.text }]}
        onPress={() => handleContactPress(item.id)}
        onLongPress={() => handleDeleteContact(item.id, item.name)}
        activeOpacity={0.7}
      >
        <View style={styles.contactLeft}>
          <View style={[
            styles.avatar,
            { backgroundColor: isPositive ? colors.success : isNegative ? colors.danger : colors.border }
          ]}>
            <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          </View>
          <View style={styles.contactInfo}>
            <Text style={[styles.contactName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.contactSub, { color: colors.textSecondary }]}>
              {isPositive ? "Lene hain" : isNegative ? "Dene hain" : "Hisab Barabar"}
            </Text>
          </View>
        </View>

        <View style={styles.contactRight}>
          <Text style={[
            styles.balanceAmount,
            { color: isPositive ? colors.success : isNegative ? colors.danger : colors.textSecondary }
          ]}>
            {formatCurrency(balance)}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
        </View>
      </TouchableOpacity>
    );
  };

  // Modern Summary Card Design
  const renderSummaryCard = (title, amount, color, icon, type) => (
    <View style={[styles.summaryCard, { backgroundColor: colors.card, shadowColor: color }]}>
      <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <View style={styles.cardTextContainer}>
        <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>{title}</Text>
        <Text style={[styles.cardAmount, { color: color }]}>
          {formatCurrency(amount)}
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={{ color: colors.text }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerContainer}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Assalam-o-Alaikum,</Text>
            <Text style={[styles.appName, { color: colors.text }]}>
              Udhaar Khata <Text style={{ fontSize: 12, fontWeight: 'normal', color: colors.primary }}>
                v{Constants.expoConfig?.version || Constants.manifest?.version || Constants.manifest2?.extra?.expoClient?.version || '1.0.3'}
              </Text>
            </Text>
          </View>
          {/* Privacy Toggle Indicator */}
          {isPrivacyMode && (
            <TouchableOpacity
              onPress={toggleAmountVisibility}
              style={{ backgroundColor: colors.primary + '20', padding: 8, borderRadius: 20 }}
            >
              <Ionicons name={showSensitiveAmounts ? "eye" : "eye-off"} size={20} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Main Balance Hero Card */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
          <Text style={styles.heroLabel}>Kul Bqaiya (Net Total)</Text>
          <Text style={styles.heroAmount}>
            {(isPrivacyMode && !showSensitiveAmounts) ? '****' : `${currency} ${summary.totalBalance.toLocaleString()}`}
          </Text>
          <Text style={styles.heroStatus}>
            {summary.totalBalance > 0 ? "Aapne logon se lene hain" :
              summary.totalBalance < 0 ? "Aapne logon ko dene hain" : "Sab Clear Hai"}
          </Text>
        </View>

        {/* Summary Grid */}
        <View style={styles.gridContainer}>
          {renderSummaryCard("Maine Lene Hain", summary.youGet, colors.success, 'arrow-down-circle')}
          {renderSummaryCard("Maine Dene Hain", summary.youGive, colors.danger, 'arrow-up-circle')}
        </View>

        {/* Contacts List */}
        <View style={styles.listContainer}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Log ({contacts.length})</Text>
            {contacts.length > 0 && (
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Recent</Text>
            )}
          </View>

          {contacts.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <Ionicons name="people" size={40} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.text }]}>Koi banda add nahi hua</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Niche + button dabayein</Text>
            </View>
          ) : (
            <FlatList
              data={contacts}
              renderItem={renderContactItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          )}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1, paddingHorizontal: 20 },

  headerContainer: {
    marginTop: 10,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  greeting: { fontSize: 14, fontWeight: '500' },
  appName: { fontSize: 24, fontWeight: '800' },

  heroCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  heroAmount: { color: 'white', fontSize: 42, fontWeight: '800', marginVertical: 10 },
  heroStatus: { color: 'white', fontSize: 14, fontWeight: '500', opacity: 0.9 },

  gridContainer: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    justifyContent: 'space-between'
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  cardAmount: { fontSize: 20, fontWeight: '800' },

  listContainer: { flex: 1 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },

  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 18,
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  contactLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: { color: 'white', fontWeight: '700', fontSize: 18 },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  contactSub: { fontSize: 12 },
  contactRight: { alignItems: 'flex-end', gap: 4 },
  balanceAmount: { fontSize: 16, fontWeight: '700' },

  emptyState: { padding: 40, alignItems: 'center', borderRadius: 20, gap: 10 },
  emptyText: { fontSize: 16, fontWeight: '600' },
});

export default HomeScreen;

