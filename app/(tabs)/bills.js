// app/(tabs)/bills.js

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";
import { Storage } from "../../utils/storage";

const BillsScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("categories");
  const [categories, setCategories] = useState([]);
  const [billGroups, setBillGroups] = useState([]);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddBillModal, setShowAddBillModal] = useState(false);
  const [showCategorySelectModal, setShowCategorySelectModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newBill, setNewBill] = useState({
    title: "",
    totalAmount: "",
    numberOfParticipants: "",
    participants: [],
    category: "Other",
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const data = await Storage.loadData();
      setCategories(data.categories || []);
      setBillGroups(data.billGroups || []);
    } catch (error) {
      console.error("Error loading data:", error);
      Alert.alert("Ghalti", "Data load nahi hua");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert("Rukein", "Category ka naam likhein");
      return;
    }

    if (categories.includes(newCategoryName.trim())) {
      Alert.alert("Ghalti", "Ye category pehle se hai");
      return;
    }

    const success = await Storage.addCategory(newCategoryName.trim());
    if (success) {
      setCategories((prev) => [...prev, newCategoryName.trim()]);
      setShowAddCategoryModal(false);
      setNewCategoryName("");
      Alert.alert("Mubarak", "Nayi Category ban gayi");
    } else {
      Alert.alert("Ghalti", "Category nahi bani");
    }
  };

  const handleDeleteCategory = (category) => {
    if (
      ["Food", "Travel", "Shopping", "Medical", "Rent", "Other"].includes(
        category
      )
    ) {
      Alert.alert("Ghalti", "Ye wali category delete nahi ho sakti");
      return;
    }

    Alert.alert(
      "Category Hataein",
      `Kya aap "${category}" ko hatana chahte hain?`,
      [
        { text: "Rehne Dein", style: "cancel" },
        {
          text: "Hata Dein",
          style: "destructive",
          onPress: async () => {
            const success = await Storage.deleteCategory(category);
            if (success) {
              setCategories((prev) => prev.filter((cat) => cat !== category));
            } else {
              Alert.alert("Ghalti", "Delete nahi hua");
            }
          },
        },
      ]
    );
  };

  const handleAddBill = async () => {
    if (!newBill.title.trim()) {
      Alert.alert("Ghalti", "Bill ka naam likhein (Jaise: Khana, Hotel...)");
      return;
    }

    if (
      !newBill.totalAmount ||
      isNaN(newBill.totalAmount) ||
      parseFloat(newBill.totalAmount) <= 0
    ) {
      Alert.alert("Ghalti", "Sahi paise likhein");
      return;
    }

    if (
      !newBill.numberOfParticipants ||
      parseInt(newBill.numberOfParticipants) <= 0
    ) {
      Alert.alert("Ghalti", "Kitne log hain? Sahi number likhein");
      return;
    }

    if (newBill.participants.length === 0) {
      Alert.alert("Ghalti", "'Generate' button dabayen");
      return;
    }

    const hasEmptyNames = newBill.participants.some((p) => !p.name.trim());
    if (hasEmptyNames) {
      Alert.alert("Ghalti", "Sab logon ke naam likhein");
      return;
    }

    const billData = {
      title: newBill.title.trim(),
      totalAmount: parseFloat(newBill.totalAmount),
      participants: newBill.participants.map((p) => ({
        ...p,
        amount: parseFloat(p.amount),
        paid: false,
        paidAmount: 0,
        remainingAmount: parseFloat(p.amount),
        settlements: [],
      })),
      category: newBill.category,
    };

    const newBillGroup = await Storage.createBillGroup(billData);
    if (newBillGroup) {
      setBillGroups((prev) => [...prev, newBillGroup]);
      setShowAddBillModal(false);
      setNewBill({
        title: "",
        totalAmount: "",
        numberOfParticipants: "",
        participants: [],
        category: "Other",
      });
      Alert.alert("Mubarak", "Bill Batwara shuru ho gaya");
    } else {
      Alert.alert("Ghalti", "Bill group nahi bana");
    }
  };

  const handleDeleteBill = (billId, billTitle) => {
    Alert.alert(
      "Bill Delete Karein",
      `Kya "${billTitle}" wala hisaab delete karna hai?`,
      [
        { text: "Rehne Dein", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const success = await Storage.deleteBillGroup(billId);
            if (success) {
              setBillGroups((prev) =>
                prev.filter((bill) => bill.id !== billId)
              );
            } else {
              Alert.alert("Ghalti", "Delete nahi hua");
            }
          },
        },
      ]
    );
  };

  const generateParticipants = () => {
    const numParticipants = parseInt(newBill.numberOfParticipants);

    if (isNaN(numParticipants) || numParticipants <= 0) {
      Alert.alert("Ghalti", "Logon ki tadaad likhein");
      return;
    }

    if (numParticipants > 20) {
      Alert.alert("Rukein", "20 se zyada log nahi ho sakte");
      return;
    }

    const totalAmount = parseFloat(newBill.totalAmount) || 0;
    const equalShare = totalAmount / numParticipants;

    const participants = Array.from(
      { length: numParticipants },
      (_, index) => ({
        id: `participant-${Date.now()}-${index}`, 
        name: `Banda ${index + 1}`,
        amount: equalShare.toFixed(2),
        paid: false,
      })
    );

    setNewBill((prev) => ({
      ...prev,
      participants: participants,
    }));
  };

  const updateParticipant = (index, field, value) => {
    setNewBill((prev) => {
      const updatedParticipants = [...prev.participants];
      updatedParticipants[index] = {
        ...updatedParticipants[index],
        [field]: value,
      };
      return { ...prev, participants: updatedParticipants };
    });
  };

  const selectCategory = (category) => {
    setNewBill((prev) => ({ ...prev, category }));
    setShowCategorySelectModal(false);
  };

  const calculateTotalSplit = () => {
    return newBill.participants.reduce((total, participant) => {
      return total + (parseFloat(participant.amount) || 0);
    }, 0);
  };

  const formatCurrency = (amount) => {
    return `Rs ${parseFloat(amount).toLocaleString()}`;
  };

  // Helper for pinglish categories
  const getCategoryPinglish = (cat) => {
      switch(cat) {
          case "Food": return "Khana Peena";
          case "Travel": return "Safar / Kiraya";
          case "Shopping": return "Kharidari";
          case "Medical": return "Dawaii";
          case "Rent": return "Rent / Bill";
          case "Other": return "Deegar";
          default: return cat;
      }
  };

  const renderCategoryItem = ({ item }) => {
    const isDefault = [
      "Food",
      "Travel",
      "Shopping",
      "Medical",
      "Rent",
      "Other",
    ].includes(item);

    return (
      <View
        style={[
          styles.categoryItem,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.categoryLeft}>
          <View
            style={[
              styles.categoryIcon,
              { backgroundColor: colors.primary + "20" },
            ]}
          >
            <Ionicons name="pricetag" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.categoryName, { color: colors.text }]}>
            {getCategoryPinglish(item)}
          </Text>
        </View>
        {!isDefault && (
          <TouchableOpacity
            onPress={() => handleDeleteCategory(item)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash" size={24} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderBillItem = ({ item }) => {
    // Calculate actual progress based on paid amounts
    const totalPaid = item.participants.reduce(
      (sum, p) => sum + (p.paidAmount || 0),
      0
    );
    const totalAmount = item.totalAmount;
    const progress = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;

    // Count fully paid participants
    const fullyPaidParticipants = item.participants.filter(
      (p) => (p.paidAmount || 0) >= p.amount
    ).length;
    const totalParticipants = item.participants.length;

    return (
      <TouchableOpacity
        style={[
          styles.billItem,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        onPress={() => router.push(`/details/bill/${item.id}`)}
      >
        <View style={styles.billHeader}>
          <View style={styles.billTitleSection}>
            <Text style={[styles.billTitle, { color: colors.text }]}>
              {item.title}
            </Text>
          </View>
          <Text style={[styles.billAmount, { color: colors.primary }]}>
            {formatCurrency(item.totalAmount)}
          </Text>
        </View>

        <View style={styles.billDetails}>
          <View style={styles.billCategory}>
            <Ionicons name="pricetag" size={16} color={colors.textSecondary} />
            <Text
              style={[styles.billCategoryText, { color: colors.textSecondary }]}
            >
              {getCategoryPinglish(item.category)}
            </Text>
          </View>
          <Text
            style={[styles.billParticipants, { color: colors.textSecondary }]}
          >
            {item.participants.length} Log
          </Text>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text
              style={[styles.progressText, { color: colors.textSecondary }]}
            >
              Wapsi Ki Raftar:
            </Text>
            <Text
              style={[styles.progressText, { color: colors.textSecondary, fontWeight: 'bold' }]}
            >
              {fullyPaidParticipants}/{totalParticipants} ne de diye
            </Text>
          </View>
          <View
            style={[styles.progressBar, { backgroundColor: colors.border }]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor:
                    progress === 100 ? colors.success : colors.primary,
                  width: `${progress}%`,
                },
              ]}
            />
          </View>
        </View>
        
        <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 10}}>
             <Text style={{color: colors.primary, fontWeight: 'bold'}}>Tafseel Dekhein &gt;</Text>
             <TouchableOpacity
              onPress={() => handleDeleteBill(item.id, item.title)}
              style={styles.deleteBillButton}
            >
              <Ionicons name="trash" size={20} color={colors.danger} />
            </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text style={{ color: colors.text }}>Sabr Karein...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
          {/* Tab Header */}
          <View style={[styles.tabHeader, { backgroundColor: colors.card }]}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === "categories" && {
                  borderBottomColor: colors.primary,
                  borderBottomWidth: 4,
                },
              ]}
              onPress={() => setActiveTab("categories")}
            >
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color:
                      activeTab === "categories"
                        ? colors.primary
                        : colors.textSecondary,
                    fontWeight: activeTab === "categories" ? 'bold' : 'normal'
                  },
                ]}
              >
                Qismein (Categories)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === "bills" && {
                  borderBottomColor: colors.primary,
                  borderBottomWidth: 4,
                },
              ]}
              onPress={() => setActiveTab("bills")}
            >
              <Text
                style={[
                  styles.tabButtonText,
                  {
                    color:
                      activeTab === "bills"
                        ? colors.primary
                        : colors.textSecondary,
                     fontWeight: activeTab === "bills" ? 'bold' : 'normal'
                  },
                ]}
              >
                Kharcha Batwara
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === "categories" ? (
            <View style={styles.tabContent}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Kharchay Ki Qismein
                </Text>
                <TouchableOpacity
                  style={[
                    styles.addButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setShowAddCategoryModal(true)}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.addButtonText}>Nayi Qism</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={categories}
                renderItem={renderCategoryItem}
                keyExtractor={(item) => item}
                style={styles.list}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{paddingBottom: 100}}
              />
            </View>
          ) : (
            <View style={styles.tabContent}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Doston Ka Kharcha
                </Text>
                <TouchableOpacity
                  style={[
                    styles.addButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setShowAddBillModal(true)}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.addButtonText}>Naya Bill</Text>
                </TouchableOpacity>
              </View>

              {billGroups.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons
                    name="receipt-outline"
                    size={80}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[styles.emptyStateTitle, { color: colors.text }]}
                  >
                    Koi Bill Nahi Hai
                  </Text>
                  <Text
                    style={[
                      styles.emptyStateText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Jab sab doston ne mil kar khana khaya ho ya safar kia ho, to yahan hisaab karein.
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={billGroups}
                  renderItem={renderBillItem}
                  keyExtractor={(item) => item.id}
                  style={styles.list}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{paddingBottom: 100}}
                />
              )}
            </View>
          )}

          {/* Add Category Modal */}
          <Modal
            visible={showAddCategoryModal}
            animationType="slide"
            presentationStyle="overFullScreen"
            transparent={true}
            onRequestClose={() => setShowAddCategoryModal(false)}
          >
             <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'}}>
                <View style={[styles.modalContainer, { backgroundColor: colors.background, borderTopLeftRadius: 20, borderTopRightRadius: 20 }]}>
                  <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      Nayi Category
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowAddCategoryModal(false)}
                      style={styles.closeButton}
                    >
                      <Ionicons name="close-circle" size={30} color={colors.danger} />
                    </TouchableOpacity>
                  </View>

                  <View style={{padding: 20}}>
                    <Text style={[styles.formLabel, { color: colors.text }]}>
                      Category Ka Naam
                    </Text>
                    <TextInput
                      style={[styles.formInput, { color: colors.text, borderColor: colors.border }]}
                      placeholder="Jaise: Internet Bill, Bike Repair..."
                      placeholderTextColor={colors.textSecondary}
                      value={newCategoryName}
                      onChangeText={setNewCategoryName}
                      autoFocus
                    />
                    
                    <TouchableOpacity
                      style={[styles.saveButton, { backgroundColor: colors.primary, marginTop: 20 }]}
                      onPress={handleAddCategory}
                    >
                      <Text style={styles.saveButtonText}>Add Karein</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{height: 300}} /> 
                </View>
            </View>
          </Modal>

          {/* Add Bill Modal - Full Screen */}
          <Modal
            visible={showAddBillModal}
            animationType="slide"
            presentationStyle="pageSheet"
          >
            <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { backgroundColor: colors.card }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Naya Bill Banayein
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAddBillModal(false)}
                >
                  <Ionicons name="close-circle" size={32} color={colors.danger} />
                </TouchableOpacity>
              </View>

              <KeyboardAvoidingView 
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              >
                <ScrollView style={styles.modalContent}>
                  {/* Bill Title */}
                  <View style={styles.formSection}>
                    <Text style={[styles.formLabel, { color: colors.text }]}>
                      Kis Cheez Ka Kharcha? *
                    </Text>
                    <TextInput
                      style={[styles.formInput, { color: colors.text, borderColor: colors.border }]}
                      placeholder="Jaise: Doston ki party..."
                      placeholderTextColor={colors.textSecondary}
                      value={newBill.title}
                      onChangeText={(text) => setNewBill((prev) => ({ ...prev, title: text }))}
                    />
                  </View>

                  {/* Total Amount */}
                  <View style={styles.formSection}>
                    <Text style={[styles.formLabel, { color: colors.text }]}>
                      Kul Kitne Paise Lage? *
                    </Text>
                    <TextInput
                      style={[styles.formInput, { color: colors.text, borderColor: colors.border, fontSize: 22, fontWeight: 'bold' }]}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      value={newBill.totalAmount}
                      onChangeText={(text) => setNewBill((prev) => ({ ...prev, totalAmount: text }))}
                      keyboardType="numeric"
                    />
                  </View>

                  {/* Number of Participants */}
                  <View style={styles.formSection}>
                    <Text style={[styles.formLabel, { color: colors.text }]}>
                      Kitne Log Thay? *
                    </Text>
                    <View style={styles.participantGenerator}>
                      <TextInput
                        style={[styles.numberInput, { color: colors.text, borderColor: colors.border }]}
                        placeholder="Number likhein"
                        placeholderTextColor={colors.textSecondary}
                        value={newBill.numberOfParticipants}
                        onChangeText={(text) => setNewBill((prev) => ({...prev, numberOfParticipants: text,}))}
                        keyboardType="numeric"
                      />
                      <TouchableOpacity
                        style={[styles.generateButton, { backgroundColor: colors.primary }]}
                        onPress={generateParticipants}
                      >
                        <Text style={styles.generateButtonText}>Hisaab Karein</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                   {/* Category Selection */}
                  <View style={styles.formSection}>
                    <Text style={[styles.formLabel, { color: colors.text }]}>Category</Text>
                    <TouchableOpacity
                      style={[styles.categorySelector, { borderColor: colors.border, backgroundColor: colors.card }]}
                      onPress={() => setShowCategorySelectModal(true)}
                    >
                      <Text style={[styles.categorySelectorText, { color: colors.text }]}>
                        {getCategoryPinglish(newBill.category)}
                      </Text>
                      <Ionicons name="chevron-down" size={24} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  {/* Participants List */}
                  {newBill.participants.length > 0 && (
                    <View style={styles.formSection}>
                      <Text style={[styles.formLabel, { color: colors.text, fontSize: 20, marginTop: 10 }]}>
                        Logon Ke Naam Aur Paise
                      </Text>
                      
                      {newBill.participants.map((participant, index) => (
                        <View
                          key={participant.id}
                          style={[styles.participantRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                        >
                          <View style={[styles.participantNumber, {backgroundColor: colors.primary}]}>
                            <Text style={{color: 'white', fontWeight: 'bold'}}>{index + 1}</Text>
                          </View>
                          <TextInput
                            style={[styles.participantNameInput, { color: colors.text }]}
                            placeholder={`Banda ${index + 1}`}
                            placeholderTextColor={colors.textSecondary}
                            value={participant.name}
                            onChangeText={(text) => updateParticipant(index, "name", text)}
                          />
                          <TextInput
                            style={[styles.participantAmountInput, { color: colors.text }]}
                            value={participant.amount.toString()}
                            onChangeText={(text) => updateParticipant(index, "amount", text)}
                            keyboardType="numeric"
                          />
                        </View>
                      ))}

                      <View style={styles.splitSummary}>
                        <Text style={[styles.splitText, { color: colors.textSecondary }]}>
                          Total Jor: {formatCurrency(calculateTotalSplit())}
                        </Text>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: 'bold',
                            color: Math.abs(calculateTotalSplit() - parseFloat(newBill.totalAmount || 0)) < 0.1
                                  ? colors.success : colors.danger
                          }}
                        >
                          {Math.abs(calculateTotalSplit() - parseFloat(newBill.totalAmount || 0)) < 0.1
                            ? "✓ Hisaab Barabar Hai"
                            : "⚠ Hisaab Match Nahi Kar Raha"}
                        </Text>
                      </View>
                    </View>
                  )}

                  <TouchableOpacity
                    style={[
                      styles.createButton,
                      {
                        backgroundColor: colors.primary,
                        opacity: (newBill.title && newBill.totalAmount && newBill.participants.length > 0) ? 1 : 0.5,
                      },
                    ]}
                    onPress={handleAddBill}
                    disabled={!newBill.title || !newBill.totalAmount || newBill.participants.length === 0}
                  >
                    <Text style={styles.createButtonText}>Bill Save Karein</Text>
                  </TouchableOpacity>
                  
                  <View style={{height: 50}} />
                </ScrollView>
              </KeyboardAvoidingView>
            </SafeAreaView>
          </Modal>

          {/* Category Select Modal */}
          <Modal
            visible={showCategorySelectModal}
            animationType="slide"
            presentationStyle="pageSheet"
          >
             <View style={{flex: 1, backgroundColor: colors.background, padding: 20}}>
                <Text style={{fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: colors.text}}>Category Chunein</Text>
                <FlatList 
                    data={categories}
                    keyExtractor={(item) => item}
                    renderItem={({item}) => (
                        <TouchableOpacity 
                            style={{padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', justifyContent: 'space-between'}}
                            onPress={() => selectCategory(item)}
                        >
                            <Text style={{fontSize: 18, color: colors.text}}>{getCategoryPinglish(item)}</Text>
                            {newBill.category === item && <Ionicons name="checkmark" size={24} color={colors.primary} />}
                        </TouchableOpacity>
                    )}
                />
                <TouchableOpacity style={{marginTop: 20, alignSelf: 'center'}} onPress={() => setShowCategorySelectModal(false)}>
                    <Text style={{color: colors.danger, fontSize: 18}}>Band Karein</Text>
                </TouchableOpacity>
             </View>
          </Modal>

      </View>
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
      alignItems: 'center'
  },
  tabHeader: {
    flexDirection: "row",
    paddingHorizontal: 16,
    elevation: 2,
    shadowOpacity: 0.1,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
  },
  tabButtonText: {
    fontSize: 16,
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    gap: 6,
  },
  addButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  list: {
    flex: 1,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  categoryLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: "600",
  },
  deleteButton: {
    padding: 8,
  },
  billItem: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 2,
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 2}
  },
  billHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  billTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  billAmount: {
    fontSize: 20,
    fontWeight: "bold",
  },
  billDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  billCategory: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  billCategoryText: {
    fontSize: 14,
  },
  billParticipants: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressSection: {
    marginBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.03)',
    padding: 10,
    borderRadius: 8
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progressText: {
    fontSize: 12,
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  deleteBillButton: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 30
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
  },
  modalContent: {
    padding: 20,
  },
  formSection: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  formInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 18,
  },
  participantGenerator: {
    flexDirection: "row",
    gap: 12,
  },
  numberInput: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 18,
  },
  generateButton: {
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  generateButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: 'center'
  },
  categorySelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  categorySelectorText: {
    fontSize: 18,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    gap: 10,
  },
  participantNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  participantNameInput: {
    flex: 2,
    fontSize: 16,
    padding: 4,
  },
  participantAmountInput: {
    flex: 1,
    fontSize: 16,
    padding: 4,
    textAlign: "right",
    fontWeight: 'bold'
  },
  splitSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  splitText: {
    fontSize: 14,
  },
  saveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  createButton: {
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 40
  },
  createButtonText: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
  },
});

export default BillsScreen;