// app/details/[id].js
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";
import { Storage } from "../../utils/storage";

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
      const contactData = data.contacts.find((c) => c.id === id);
      if (!contactData) {
        Alert.alert("Ghalti", "Banda nahi mila");
        router.back();
        return;
      }

      setContact(contactData);

      const contactTransactions = data.transactions
        .filter((t) => t.contactId === id)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setTransactions(contactTransactions);

      const contactBalance = Storage.calculateBalance(data.transactions, id);
      setBalance(contactBalance);
    } catch (error) {
      console.error("Error loading contact data:", error);
      Alert.alert("Ghalti", "Data load nahi hua");
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTotals = () => {
    const totalGiven = transactions
      .filter((t) => t.type === "lent")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalTaken = transactions
      .filter((t) => t.type === "borrowed")
      .reduce((sum, t) => sum + t.amount, 0);
    return { totalGiven, totalTaken };
  };

  // ✅ Generate full HTML for PDF
  const generatePDFContent = () => {
    const { totalGiven, totalTaken } = calculateTotals();
    const currentDate = new Date().toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const dates = transactions.map((t) => new Date(t.date));
    const fromDate =
      dates.length > 0
        ? new Date(Math.min(...dates)).toLocaleDateString("en-PK", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        : currentDate;
    const toDate =
      dates.length > 0
        ? new Date(Math.max(...dates)).toLocaleDateString("en-PK", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        : currentDate;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Khata Statement - ${contact.name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #333; }
          h1,h2 { margin: 0; }
          .header { text-align:center; border-bottom:2px solid #333; padding-bottom:10px; margin-bottom:20px; }
          .info { text-align:center; margin-bottom:20px; }
          .summary { background:#f8f9fa; padding:15px; border-radius:8px; border-left:4px solid #007AFF; margin-bottom:20px; }
          table { width:100%; border-collapse:collapse; }
          th, td { border-bottom:1px solid #ddd; padding:8px; font-size:12px; text-align:left; }
          th { background:#007AFF; color:white; }
          .lent { color:#28a745; font-weight:bold; }
          .borrowed { color:#dc3545; font-weight:bold; }
          .footer { text-align:center; margin-top:30px; font-size:11px; color:#777; border-top:1px solid #ccc; padding-top:10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Khata Statement (Hisaab)</h1>
          <p>${fromDate} - ${toDate}</p>
        </div>
        <div class="info">
          <p><b>${contact.name}</b></p>
          <p>${contact.phone || "Phone N/A"}</p>
        </div>
        <div class="summary">
          <p><b>Total Diye (Given):</b> Rs. ${totalGiven.toLocaleString()}</p>
          <p><b>Total Liye (Taken):</b> Rs. ${totalTaken.toLocaleString()}</p>
          <p><b>Net Bqaiya:</b> Rs. ${Math.abs(balance).toLocaleString()} (${balance > 0 ? "Aapne lene hain" : balance < 0 ? "Aapne dene hain" : "Barabar"
      })</p>
          <p><b>Kul Entries:</b> ${transactions.length}</p>
        </div>
        <table>
          <thead>
            <tr><th>Tareekh (Date)</th><th>Qism (Type)</th><th>Raqam (Amount)</th><th>Note</th></tr>
          </thead>
          <tbody>
            ${transactions
        .map(
          (t) => `
              <tr>
                <td>${new Date(t.date).toLocaleString("en-PK")}</td>
                <td class="${t.type}">${t.type === "lent" ? "Diye" : "Liye"
            }</td>
                <td>Rs. ${t.amount.toLocaleString()}</td>
                <td>${t.note || "-"}</td>
              </tr>`
        )
        .join("")}
          </tbody>
        </table>
        <div class="footer">
          <p>Generated by UdhaarKapi App</p>
          <p>${currentDate}</p>
        </div>
      </body>
      </html>`;
  };

  // ✅ Safe Export (Expo SDK 54+)
  const handleExportTransactions = async () => {
    if (transactions.length === 0) {
      Alert.alert(
        "Khali Hai",
        "Is bande ka koi hisaab record nahi hai."
      );
      return;
    }

    try {
      const html = generatePDFContent();
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const fileName = `UdhaarKapi_${contact.name.replace(
        /\s+/g,
        "_"
      )}_Statement_${Date.now()}.pdf`;
      const newUri = FileSystem.documentDirectory + fileName;
      await FileSystem.copyAsync({ from: uri, to: newUri });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Saved", `File save ho gayi hai:\n${newUri}`);
        return;
      }

      await Sharing.shareAsync(newUri, {
        mimeType: "application/pdf",
        dialogTitle: `Share Statement - ${contact.name}`,
        UTI: "com.adobe.pdf",
      });
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Ghalti", "PDF nahi ban saki.");
    }
  };

  const showExportOptions = () => {
    Alert.alert(
      "PDF Nikalein",
      `Kya aap ${contact?.name} ka hisaab PDF main share karna chahte hain?`,
      [
        { text: "Rehne Dein", style: "cancel" },
        { text: "Haan, PDF Banayein", onPress: handleExportTransactions },
      ]
    );
  };

  const handleDeleteTransaction = async (transactionId, amount, type) => {
    Alert.alert(
      "Entry Delete Karein?",
      `Kya ye ${amount} rupay wali entry delete karni hai?`,
      [
        { text: "Nahi", style: "cancel" },
        {
          text: "Haan, Delete Karein",
          style: "destructive",
          onPress: async () => {
            const success = await Storage.deleteTransaction(transactionId);
            if (success) loadContactData();
            else Alert.alert("Ghalti", "Delete nahi hua.");
          },
        },
      ]
    );
  };

  const formatCurrency = (amount) => `Rs ${Math.abs(amount).toLocaleString()}`;
  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-PK", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const getInitials = (name) =>
    name ? name.charAt(0).toUpperCase() : '?';

  const renderTransactionItem = ({ item }) => {
    const isLent = item.type === "lent";
    return (
      <TouchableOpacity
        style={[
          styles.transactionItem,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        onLongPress={() =>
          handleDeleteTransaction(item.id, item.amount, item.type)
        }
        delayLongPress={500}
      >
        <View style={styles.transactionLeft}>
          <View
            style={[
              styles.transactionIcon,
              { backgroundColor: isLent ? colors.success : colors.danger },
            ]}
          >
            <Ionicons
              name={isLent ? "arrow-down" : "arrow-up"}
              size={24}
              color="white"
            />
          </View>
          <View style={styles.transactionInfo}>
            <Text style={[styles.transactionType, { color: colors.text }]}>
              {isLent ? "Maine Diye" : "Maine Liye"}
            </Text>
            <Text
              style={[styles.transactionDate, { color: colors.textSecondary }]}
            >
              {formatDate(item.date)}
            </Text>
            {item.note ? (
              <Text
                style={[
                  styles.transactionNote,
                  { color: colors.textSecondary },
                ]}
              >
                Note: {item.note}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.transactionRight}>
          <Text
            style={[
              styles.transactionAmount,
              { color: isLent ? colors.success : colors.danger },
            ]}
          >
            {isLent ? "+" : "-"}
            {formatCurrency(item.amount)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            justifyContent: "center",
            alignItems: "center",
          },
        ]}
      >
        <Text style={{ color: colors.text }}>Sabr Karein...</Text>
      </SafeAreaView>
    );
  }

  if (!contact) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            justifyContent: "center",
            alignItems: "center",
          },
        ]}
      >
        <Text style={{ color: colors.text }}>Banda nahi mila</Text>
      </SafeAreaView>
    );
  }

  const isPositive = balance > 0;
  const isNegative = balance < 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.contactCard, { backgroundColor: colors.card }]}>
            <View
              style={[
                styles.avatarLarge,
                {
                  backgroundColor: isPositive
                    ? colors.success
                    : isNegative
                      ? colors.danger
                      : colors.primary,
                },
              ]}
            >
              <Text style={styles.avatarLargeText}>
                {getInitials(contact.name)}
              </Text>
            </View>
            <Text style={[styles.contactName, { color: colors.text }]}>
              {contact.name}
            </Text>
            {contact.phone && (
              <Text
                style={[styles.contactPhone, { color: colors.textSecondary }]}
              >
                {contact.phone}
              </Text>
            )}

            {/* Balance Box */}
            <View style={[styles.balanceSection, { borderColor: colors.border }]}>
              <Text
                style={[styles.balanceLabel, { color: colors.textSecondary }]}
              >
                Mojooda Hisaab (Balance)
              </Text>
              <Text
                style={[
                  styles.balanceAmount,
                  {
                    color: isPositive
                      ? colors.success
                      : isNegative
                        ? colors.danger
                        : colors.text,
                  },
                ]}
              >
                {isPositive ? "+" : isNegative ? "-" : ""}
                {formatCurrency(balance)}
              </Text>
              <Text
                style={[styles.balanceStatus, { color: colors.textSecondary }]}
              >
                {isPositive
                  ? `${contact.name} se lene hain`
                  : isNegative
                    ? `${contact.name} ko dene hain`
                    : "Hisaab Barabar Hai"}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.exportButton, { backgroundColor: colors.primary + '20' }]}
              onPress={showExportOptions}
            >
              <Ionicons name="share-social" size={24} color={colors.primary} />
              <Text style={[styles.exportButtonText, { color: colors.primary }]}>
                PDF Share Karein
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick Actions - BIG BUTTONS */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.quickAction, { backgroundColor: colors.success, shadowColor: colors.success }]}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { prefillContact: contact.id, type: "lent" },
                })
              }
            >
              <Ionicons name="arrow-down-circle" size={32} color="white" />
              <Text style={styles.quickActionText}>Maine Diye</Text>
              <Text style={styles.quickActionSubText}>(Udhaar Diya)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickAction, { backgroundColor: colors.danger, shadowColor: colors.danger }]}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { prefillContact: contact.id, type: "borrowed" },
                })
              }
            >
              <Ionicons name="arrow-up-circle" size={32} color="white" />
              <Text style={styles.quickActionText}>Maine Liye</Text>
              <Text style={styles.quickActionSubText}>(Udhaar Liya)</Text>
            </TouchableOpacity>
          </View>

          {/* Transactions */}
          <View style={styles.transactionsSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Purana Hisaab ({transactions.length})
            </Text>
            {transactions.length === 0 ? (
              <View style={styles.emptyTransactions}>
                <Ionicons
                  name="list"
                  size={64}
                  color={colors.textSecondary}
                />
                <Text
                  style={[
                    styles.emptyTransactionsTitle,
                    { color: colors.text },
                  ]}
                >
                  Khali Hai
                </Text>
                <Text
                  style={[
                    styles.emptyTransactionsText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Uper wale buttons se hisaab add karein
                </Text>
              </View>
            ) : (
              <FlatList
                data={transactions}
                renderItem={renderTransactionItem}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
              />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollViewContent: { flexGrow: 1 },
  contactCard: {
    alignItems: "center",
    padding: 20,
    margin: 16,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarLargeText: { color: "white", fontWeight: "bold", fontSize: 32 },
  contactName: { fontSize: 24, fontWeight: "bold", marginBottom: 4 },
  contactPhone: { fontSize: 16, marginBottom: 20 },
  balanceSection: {
    alignItems: "center",
    marginBottom: 20,
    width: '100%',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 15
  },
  balanceLabel: { fontSize: 16, marginBottom: 8, fontWeight: '600' },
  balanceAmount: { fontSize: 36, fontWeight: "bold", marginBottom: 4 },
  balanceStatus: { fontSize: 16, fontWeight: '500' },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 12,
    gap: 8,
    width: "100%",
  },
  exportButtonText: { fontSize: 16, fontWeight: "bold" },
  quickActions: { flexDirection: "row", padding: 16, gap: 16 },
  quickAction: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    borderRadius: 16,
    elevation: 4,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 3 }
  },
  quickActionText: { color: "white", fontSize: 18, fontWeight: "bold", marginTop: 8 },
  quickActionSubText: { color: "white", fontSize: 12, opacity: 0.9 },
  transactionsSection: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 16 },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 1,
  },
  transactionLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  transactionInfo: { flex: 1 },
  transactionType: { fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  transactionDate: { fontSize: 14, marginBottom: 4 },
  transactionNote: { fontSize: 13, fontStyle: "italic" },
  transactionRight: { alignItems: "flex-end" },
  transactionAmount: { fontSize: 18, fontWeight: "bold" },
  emptyTransactions: { alignItems: "center", paddingVertical: 40 },
  emptyTransactionsTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyTransactionsText: { fontSize: 16, textAlign: "center", lineHeight: 22 },
});

export default ContactDetailsScreen;