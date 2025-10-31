// app/(tabs)/settings.js
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';

const SettingsScreen = () => {
  const { colors, themePreference, setTheme } = useTheme();
  const [currency, setCurrency] = useState('PKR');
  const [securitySettings, setSecuritySettings] = useState({
    appLock: false,
    privacyMode: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [savedCurrency, savedSecurity] = await Promise.all([
        Storage.getCurrency(),
        Storage.getSecuritySettings(),
      ]);
      
      setCurrency(savedCurrency);
      setSecuritySettings(savedSecurity);
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
  };

  const handleCurrencyChange = async (newCurrency) => {
    try {
      setCurrency(newCurrency);
      await Storage.saveCurrency(newCurrency);
      Alert.alert('Success', `Currency changed to ${newCurrency}`);
    } catch (error) {
      console.error('Error saving currency:', error);
      Alert.alert('Error', 'Failed to save currency preference');
    }
  };

  const handleSecuritySettingChange = async (setting, value) => {
    try {
      const newSettings = { ...securitySettings, [setting]: value };
      setSecuritySettings(newSettings);
      await Storage.saveSecuritySettings(newSettings);
    } catch (error) {
      console.error('Error saving security settings:', error);
      Alert.alert('Error', 'Failed to save security settings');
    }
  };

  const handleExportData = async () => {
    try {
      const data = await Storage.exportData();
      Alert.alert(
        'Export Data', 
        'Data exported successfully! Check console for JSON data.',
        [{ text: 'OK' }]
      );
      console.log('Exported Data:', data);
    } catch (error) {
      console.error('Error exporting data:', error);
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all your contacts, transactions, and settings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Everything',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.clearAllData();
            if (success) {
              Alert.alert('Success', 'All data has been cleared');
            } else {
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const CURRENCIES = [
    { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee' },
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  ];

  const THEMES = [
    { value: 'light', label: 'Light Mode', icon: 'sunny', description: 'Bright theme' },
    { value: 'dark', label: 'Dark Mode', icon: 'moon', description: 'Easy on eyes' },
    { value: 'system', label: 'System Default', icon: 'phone-portrait', description: 'Follow device' },
  ];

  const SettingSection = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={[styles.sectionContent, { backgroundColor: colors.card }]}>
        {children}
      </View>
    </View>
  );

  const SettingItem = ({ icon, title, subtitle, rightComponent, onPress }) => (
    <TouchableOpacity
      style={[styles.settingItem, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        {icon && (
          <View style={[styles.settingIcon, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons name={icon} size={20} color={colors.primary} />
          </View>
        )}
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: colors.text }]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: colors.text }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView}>
        {/* Current Theme Display */}
        <View style={[styles.currentTheme, { backgroundColor: colors.card }]}>
          <View style={styles.themeHeader}>
            <Ionicons 
              name={THEMES.find(t => t.value === themePreference)?.icon || 'contrast'} 
              size={32} 
              color={colors.primary} 
            />
            <View style={styles.themeInfo}>
              <Text style={[styles.currentThemeLabel, { color: colors.text }]}>
                Current Theme
              </Text>
              <Text style={[styles.currentThemeValue, { color: colors.primary }]}>
                {THEMES.find(t => t.value === themePreference)?.label}
              </Text>
            </View>
          </View>
          <Text style={[styles.themeDescription, { color: colors.textSecondary }]}>
            Tap the theme icon in header to quickly switch themes
          </Text>
        </View>

        {/* Appearance Section */}
        <SettingSection title="Appearance">
          {THEMES.map((theme) => (
            <TouchableOpacity
              key={theme.value}
              style={[
                styles.themeOption,
                { backgroundColor: colors.card },
                themePreference === theme.value && { borderColor: colors.primary, borderWidth: 2 }
              ]}
              onPress={() => handleThemeChange(theme.value)}
            >
              <View style={styles.themeOptionLeft}>
                <Ionicons 
                  name={theme.icon} 
                  size={24} 
                  color={themePreference === theme.value ? colors.primary : colors.textSecondary} 
                />
                <View style={styles.themeText}>
                  <Text style={[
                    styles.themeOptionLabel,
                    { color: themePreference === theme.value ? colors.primary : colors.text }
                  ]}>
                    {theme.label}
                  </Text>
                  <Text style={[styles.themeOptionDesc, { color: colors.textSecondary }]}>
                    {theme.description}
                  </Text>
                </View>
              </View>
              {themePreference === theme.value && (
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </SettingSection>

        {/* Currency Section */}
        <SettingSection title="Currency">
          <Text style={[styles.currencySubtitle, { color: colors.textSecondary }]}>
            Select your preferred currency for all transactions
          </Text>
          <View style={styles.currencyGrid}>
            {CURRENCIES.map((curr) => (
              <TouchableOpacity
                key={curr.code}
                style={[
                  styles.currencyOption,
                  { backgroundColor: colors.card },
                  currency === curr.code && { borderColor: colors.primary, borderWidth: 2 }
                ]}
                onPress={() => handleCurrencyChange(curr.code)}
              >
                <Text style={[
                  styles.currencySymbol,
                  { color: currency === curr.code ? colors.primary : colors.text }
                ]}>
                  {curr.symbol}
                </Text>
                <View style={styles.currencyInfo}>
                  <Text style={[
                    styles.currencyCode,
                    { color: currency === curr.code ? colors.primary : colors.text }
                  ]}>
                    {curr.code}
                  </Text>
                  <Text style={[
                    styles.currencyName,
                    { color: colors.textSecondary }
                  ]}>
                    {curr.name}
                  </Text>
                </View>
                {currency === curr.code && (
                  <Ionicons name="checkmark" size={16} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </SettingSection>

        {/* Security Section */}
        <SettingSection title="Security & Privacy">
          <SettingItem
            icon="lock-closed"
            title="App Lock"
            subtitle="Secure your app with PIN or biometric"
            rightComponent={
              <Switch
                value={securitySettings.appLock}
                onValueChange={(value) => handleSecuritySettingChange('appLock', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={securitySettings.appLock ? colors.primary : '#f4f3f4'}
              />
            }
          />
          
          <SettingItem
            icon="eye-off"
            title="Privacy Mode"
            subtitle="Hide amounts when app is in background"
            rightComponent={
              <Switch
                value={securitySettings.privacyMode}
                onValueChange={(value) => handleSecuritySettingChange('privacyMode', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={securitySettings.privacyMode ? colors.primary : '#f4f3f4'}
              />
            }
          />
        </SettingSection>

        {/* Data Management Section */}
        <SettingSection title="Data Management">
          <SettingItem
            icon="download"
            title="Export Data"
            subtitle="Download your data as JSON file"
            rightComponent={
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            }
            onPress={handleExportData}
          />
          
          <SettingItem
            icon="trash"
            title="Clear All Data"
            subtitle="Permanently delete all your data"
            rightComponent={
              <Ionicons name="chevron-forward" size={20} color={colors.danger} />
            }
            onPress={handleClearData}
          />
        </SettingSection>

        {/* App Info Section */}
        <SettingSection title="About">
          <SettingItem
            icon="information-circle"
            title="Version"
            subtitle="1.0.0"
          />
          
          <SettingItem
            icon="heart"
            title="UdhaarKapi"
            subtitle="Personal Loan & Expense Tracker"
          />
          
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              Made with ❤️ for You.
            </Text>
          </View>
        </SettingSection>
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
  currentTheme: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  themeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  themeInfo: {
    marginLeft: 12,
  },
  currentThemeLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  currentThemeValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
  },
  themeDescription: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  sectionContent: {
    borderRadius: 12,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
  },
  settingRight: {
    marginLeft: 12,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    margin: 8,
  },
  themeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  themeText: {
    marginLeft: 12,
  },
  themeOptionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  themeOptionDesc: {
    fontSize: 14,
  },
  currencySubtitle: {
    fontSize: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    gap: 8,
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
    minWidth: 30,
  },
  currencyInfo: {
    flex: 1,
  },
  currencyCode: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  currencyName: {
    fontSize: 12,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default SettingsScreen;