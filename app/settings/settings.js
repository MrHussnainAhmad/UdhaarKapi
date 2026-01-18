// app/(tabs)/settings.js
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';


const SettingsScreen = () => {
  const { colors, themePreference, setTheme } = useTheme();
  const [currency, setCurrency] = useState('PKR');
  const [securitySettings, setSecuritySettings] = useState({ privacyMode: false });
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
      setSecuritySettings(savedSecurity || { privacyMode: false });
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSecuritySettingChange = async (setting, value) => {
    try {
      const newSettings = { ...securitySettings, [setting]: value };
      setSecuritySettings(newSettings);
      await Storage.saveSecuritySettings(newSettings);
    } catch (error) {
      Alert.alert('Ghalti', 'Setting save nahi hui');
    }
  };

  const handleCurrencyChange = async (newCurrency) => {
      setCurrency(newCurrency);
      await Storage.saveCurrency(newCurrency);
  };

  const generateTextSummary = (data) => {
    const jsonData = JSON.parse(data);
    const currentDate = new Date().toLocaleDateString('en-PK');
    let summary = `UdhaarKapi Report - ${currentDate}\n\n`;
    const summaryData = Storage.calculateSummary(jsonData.transactions || []);
    summary += `Lene Hain: Rs ${summaryData.youGet}\nDene Hain: Rs ${summaryData.youGive}\nNet: Rs ${summaryData.totalBalance}\n`;
    return summary;
  };

  const handleExportData = async () => {
    try {
      Alert.alert('Report', 'Ban rahi hai...');
      const data = await Storage.exportData();
      const text = generateTextSummary(data);
      const fileUri = FileSystem.documentDirectory + 'UdhaarKapi_Report.txt';
      await FileSystem.writeAsStringAsync(fileUri, text, { encoding: 'utf8' });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Saved', fileUri);
        return;
      }
      await Sharing.shareAsync(fileUri);
    } catch (error) {
      Alert.alert('Error', 'Failed');
    }
  };

  const handleClearData = () => {
    Alert.alert('Delete?', 'Sab data urr jayega. Wapis nahi ayega.', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete Sab Kuch', 
        style: 'destructive', 
        onPress: async () => {
           await Storage.clearAllData();
           loadSettings();
           Alert.alert('Done', 'Safaya ho gaya.');
        }
      }
    ]);
  };

  const THEMES = [
    { value: 'light', label: 'Roshan', icon: 'sunny' },
    { value: 'dark', label: 'Andhera', icon: 'moon' },
    { value: 'system', label: 'Auto', icon: 'phone-portrait' },
  ];

  const CURRENCIES = ['PKR', 'USD', 'EUR', 'INR', 'AED', 'SAR'];

  // ✨ UI Components
  const SectionHeader = ({ title }) => (
    <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>{title.toUpperCase()}</Text>
  );

  const SettingsGroup = ({ children }) => (
    <View style={[styles.group, { backgroundColor: colors.card }]}>{children}</View>
  );

  const SettingsRow = ({ icon, color, label, value, isLast, rightElement, onPress }) => (
    <TouchableOpacity 
        style={[styles.row, !isLast && { borderBottomColor: colors.border, borderBottomWidth: 1 }]} 
        onPress={onPress}
        disabled={!onPress}
    >
        <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: color }]}>
                <Ionicons name={icon} size={18} color="white" />
            </View>
            <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
        </View>
        <View style={styles.rowRight}>
            {value && <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{value}</Text>}
            {rightElement}
        </View>
    </TouchableOpacity>
  );

  if (isLoading) return <View style={{flex:1, backgroundColor: colors.background}} />;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Appearance */}
        <SectionHeader title="Dikhlawa (Appearance)" />
        <SettingsGroup>
            {THEMES.map((theme, index) => (
                <SettingsRow
                    key={theme.value}
                    icon={theme.icon}
                    color={theme.value === 'dark' ? '#333' : theme.value === 'light' ? '#FFA500' : '#8E8E93'}
                    label={theme.label}
                    isLast={index === THEMES.length - 1}
                    rightElement={themePreference === theme.value && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                    onPress={() => setTheme(theme.value)}
                />
            ))}
        </SettingsGroup>

        {/* Currency */}
        <SectionHeader title="Currency (Sikka)" />
        <View style={styles.currencyContainer}>
            {CURRENCIES.map(curr => (
                <TouchableOpacity 
                    key={curr}
                    style={[
                        styles.currencyBadge, 
                        { backgroundColor: currency === curr ? colors.primary : colors.card },
                        currency !== curr && { borderWidth: 1, borderColor: colors.border }
                    ]}
                    onPress={() => handleCurrencyChange(curr)}
                >
                    <Text style={{ 
                        color: currency === curr ? 'white' : colors.text,
                        fontWeight: 'bold' 
                    }}>{curr}</Text>
                </TouchableOpacity>
            ))}
        </View>

        {/* Privacy */}
        <SectionHeader title="Hifazat (Privacy)" />
        <SettingsGroup>
            <SettingsRow
                icon="eye-off"
                color="#5856D6"
                label="Privacy Mode"
                isLast={true}
                rightElement={
                    <Switch
                        value={securitySettings.privacyMode}
                        onValueChange={(val) => handleSecuritySettingChange('privacyMode', val)}
                        trackColor={{ false: colors.border, true: colors.primary }}
                        thumbColor={Platform.OS === 'ios' ? '#fff' : '#fff'}
                    />
                }
            />
        </SettingsGroup>
        <Text style={[styles.note, { color: colors.textSecondary }]}>
            Privacy Mode on hone par home screen par paise **** nazar ayenge.
        </Text>

        {/* Data */}
        <SectionHeader title="Data" />
        <SettingsGroup>
            <SettingsRow
                icon="download"
                color="#007AFF"
                label="Report Share Karein"
                onPress={handleExportData}
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
            />
            <SettingsRow
                icon="trash"
                color="#FF3B30"
                label="Sab Delete Karein"
                isLast={true}
                onPress={handleClearData}
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
            />
        </SettingsGroup>

        <View style={styles.footer}>
            <Text style={[styles.version, { color: colors.textSecondary }]}>UdhaarKapi v1.0</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 10 },
  
  sectionHeader: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 8, marginTop: 16 },
  group: { borderRadius: 12, overflow: 'hidden' },
  
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 30, height: 30, borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowLabel: { fontSize: 16, fontWeight: '500' },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowValue: { fontSize: 16 },
  
  currencyContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  currencyBadge: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  
  note: { fontSize: 12, marginTop: 8, marginLeft: 8, lineHeight: 18 },
  
  footer: { marginTop: 40, alignItems: 'center', marginBottom: 20 },
  version: { fontSize: 14 },
});

export default SettingsScreen;