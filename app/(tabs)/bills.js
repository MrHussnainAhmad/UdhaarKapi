// app/(tabs)/bills.js
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Storage } from '../../utils/storage';

const BillsScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [billGroups, setBillGroups] = useState([]);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddBillModal, setShowAddBillModal] = useState(false);
  const [showCategorySelectModal, setShowCategorySelectModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newBill, setNewBill] = useState({
    title: '',
    totalAmount: '',
    numberOfParticipants: '',
    participants: [],
    category: 'Other',
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const data = await Storage.loadData();
      setCategories(data.categories || []);
      setBillGroups(data.billGroups || []);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Auto-refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    if (categories.includes(newCategoryName.trim())) {
      Alert.alert('Error', 'Category already exists');
      return;
    }

    const success = await Storage.addCategory(newCategoryName.trim());
    if (success) {
      setCategories(prev => [...prev, newCategoryName.trim()]);
      setShowAddCategoryModal(false);
      setNewCategoryName('');
      Alert.alert('Success', 'Category added successfully');
    } else {
      Alert.alert('Error', 'Failed to add category');
    }
  };

  const handleDeleteCategory = (category) => {
    if (['Food', 'Travel', 'Shopping', 'Medical', 'Rent', 'Other'].includes(category)) {
      Alert.alert('Error', 'Default categories cannot be deleted');
      return;
    }

    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${category}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.deleteCategory(category);
            if (success) {
              setCategories(prev => prev.filter(cat => cat !== category));
            } else {
              Alert.alert('Error', 'Failed to delete category');
            }
          },
        },
      ]
    );
  };

  const handleAddBill = async () => {
    if (!newBill.title.trim()) {
      Alert.alert('Error', 'Please enter a bill title');
      return;
    }

    if (!newBill.totalAmount || isNaN(newBill.totalAmount) || parseFloat(newBill.totalAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid total amount');
      return;
    }

    if (!newBill.numberOfParticipants || parseInt(newBill.numberOfParticipants) <= 0) {
      Alert.alert('Error', 'Please enter a valid number of participants');
      return;
    }

    if (newBill.participants.length === 0) {
      Alert.alert('Error', 'Please add participant names');
      return;
    }

    const hasEmptyNames = newBill.participants.some(p => !p.name.trim());
    if (hasEmptyNames) {
      Alert.alert('Error', 'Please enter names for all participants');
      return;
    }

    const billData = {
      title: newBill.title.trim(),
      totalAmount: parseFloat(newBill.totalAmount),
      participants: newBill.participants.map(p => ({
        ...p,
        amount: parseFloat(p.amount),
        paid: false,
        paidAmount: 0,
        remainingAmount: parseFloat(p.amount),
        settlements: []
      })),
      category: newBill.category,
    };

    const newBillGroup = await Storage.createBillGroup(billData);
    if (newBillGroup) {
      setBillGroups(prev => [...prev, newBillGroup]);
      setShowAddBillModal(false);
      setNewBill({
        title: '',
        totalAmount: '',
        numberOfParticipants: '',
        participants: [],
        category: 'Other',
      });
      Alert.alert('Success', 'Bill group created successfully');
    } else {
      Alert.alert('Error', 'Failed to create bill group');
    }
  };

  const handleDeleteBill = (billId, billTitle) => {
    Alert.alert(
      'Delete Bill Group',
      `Are you sure you want to delete "${billTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await Storage.deleteBillGroup(billId);
            if (success) {
              setBillGroups(prev => prev.filter(bill => bill.id !== billId));
            } else {
              Alert.alert('Error', 'Failed to delete bill group');
            }
          },
        },
      ]
    );
  };

  const generateParticipants = () => {
    const numParticipants = parseInt(newBill.numberOfParticipants);
    
    if (isNaN(numParticipants) || numParticipants <= 0) {
      Alert.alert('Error', 'Please enter a valid number of participants');
      return;
    }

    if (numParticipants > 20) {
      Alert.alert('Error', 'Maximum 20 participants allowed');
      return;
    }

    const totalAmount = parseFloat(newBill.totalAmount) || 0;
    const equalShare = totalAmount / numParticipants;

    const participants = Array.from({ length: numParticipants }, (_, index) => ({
      name: `Person ${index + 1}`,
      amount: equalShare.toFixed(2),
      paid: false,
    }));

    setNewBill(prev => ({
      ...prev,
      participants: participants
    }));
  };

  const updateParticipant = (index, field, value) => {
    setNewBill(prev => {
      const updatedParticipants = [...prev.participants];
      updatedParticipants[index] = { 
        ...updatedParticipants[index], 
        [field]: value 
      };
      return { ...prev, participants: updatedParticipants };
    });
  };

  const selectCategory = (category) => {
    setNewBill(prev => ({ ...prev, category }));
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

  const renderCategoryItem = ({ item }) => {
    const isDefault = ['Food', 'Travel', 'Shopping', 'Medical', 'Rent', 'Other'].includes(item);
    
    return (
      <View style={[styles.categoryItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.categoryLeft}>
          <View style={[styles.categoryIcon, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons name="pricetag" size={20} color={colors.primary} />
          </View>
          <Text style={[styles.categoryName, { color: colors.text }]}>{item}</Text>
        </View>
        {!isDefault && (
          <TouchableOpacity
            onPress={() => handleDeleteCategory(item)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderBillItem = ({ item }) => {
    // Calculate actual progress based on paid amounts
    const totalPaid = item.participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    const totalAmount = item.totalAmount;
    const progress = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;
    
    // Count fully paid participants
    const fullyPaidParticipants = item.participants.filter(p => 
      (p.paidAmount || 0) >= p.amount
    ).length;
    const totalParticipants = item.participants.length;

    return (
      <TouchableOpacity
        style={[styles.billItem, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => router.push(`/details/bill/${item.id}`)}
      >
        <View style={styles.billHeader}>
          <View style={styles.billTitleSection}>
            <Text style={[styles.billTitle, { color: colors.text }]}>{item.title}</Text>
            <TouchableOpacity
              onPress={() => handleDeleteBill(item.id, item.title)}
              style={styles.deleteBillButton}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.billAmount, { color: colors.primary }]}>
            {formatCurrency(item.totalAmount)}
          </Text>
        </View>
        
        <View style={styles.billDetails}>
          <View style={styles.billCategory}>
            <Ionicons name="pricetag" size={14} color={colors.textSecondary} />
            <Text style={[styles.billCategoryText, { color: colors.textSecondary }]}>
              {item.category}
            </Text>
          </View>
          <Text style={[styles.billParticipants, { color: colors.textSecondary }]}>
            {item.participants.length} people
          </Text>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              Settlement Progress
            </Text>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              {fullyPaidParticipants}/{totalParticipants} paid
            </Text>
          </View>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  backgroundColor: progress === 100 ? colors.success : colors.primary,
                  width: `${progress}%` 
                }
              ]} 
            />
          </View>
        </View>

        <View style={styles.participantsList}>
          {item.participants.slice(0, 3).map((participant, index) => {
            const isFullyPaid = (participant.paidAmount || 0) >= participant.amount;
            return (
              <View key={index} style={styles.participantChip}>
                <Text style={[styles.participantName, { color: colors.text }]}>
                  {participant.name}
                </Text>
                <Text style={[styles.participantAmount, { color: colors.textSecondary }]}>
                  {formatCurrency(participant.amount)}
                </Text>
                <View 
                  style={[
                    styles.paymentStatus,
                    { backgroundColor: isFullyPaid ? colors.success : colors.danger }
                  ]}
                />
              </View>
            );
          })}
          {item.participants.length > 3 && (
            <View style={styles.moreParticipants}>
              <Text style={[styles.moreText, { color: colors.textSecondary }]}>
                +{item.participants.length - 3} more
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab Header */}
      <View style={[styles.tabHeader, { backgroundColor: colors.card }]}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'categories' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }
          ]}
          onPress={() => setActiveTab('categories')}
        >
          <Text style={[
            styles.tabButtonText,
            { color: activeTab === 'categories' ? colors.primary : colors.textSecondary }
          ]}>
            Categories
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'bills' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }
          ]}
          onPress={() => setActiveTab('bills')}
        >
          <Text style={[
            styles.tabButtonText,
            { color: activeTab === 'bills' ? colors.primary : colors.textSecondary }
          ]}>
            Bill Splitting
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'categories' ? (
        <View style={styles.tabContent}>
          {/* Categories Header */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Transaction Categories
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => setShowAddCategoryModal(true)}
            >
              <Ionicons name="add" size={16} color="white" />
              <Text style={styles.addButtonText}>Add Category</Text>
            </TouchableOpacity>
          </View>

          {/* Categories List */}
          {categories.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="pricetags-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
                No Categories
              </Text>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                Add your first category to organize transactions
              </Text>
            </View>
          ) : (
            <FlatList
              data={categories}
              renderItem={renderCategoryItem}
              keyExtractor={(item) => item}
              style={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      ) : (
        <View style={styles.tabContent}>
          {/* Bills Header */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Bill Groups
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => setShowAddBillModal(true)}
            >
              <Ionicons name="add" size={16} color="white" />
              <Text style={styles.addButtonText}>Create Bill</Text>
            </TouchableOpacity>
          </View>

          {/* Bills List */}
          {billGroups.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
                No Bill Groups
              </Text>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                Create your first bill group to split expenses
              </Text>
            </View>
          ) : (
            <FlatList
              data={billGroups}
              renderItem={renderBillItem}
              keyExtractor={(item) => item.id}
              style={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      )}

      {/* Add Category Modal */}
      <Modal
        visible={showAddCategoryModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Category</Text>
            <TouchableOpacity
              onPress={() => {
                setShowAddCategoryModal(false);
                setNewCategoryName('');
              }}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formSection}>
              <Text style={[styles.formLabel, { color: colors.text }]}>Category Name</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter category name"
                placeholderTextColor={colors.textSecondary}
                value={newCategoryName}
                onChangeText={setNewCategoryName}
                autoFocus
              />
            </View>

            <View style={styles.formActions}>
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => {
                  setShowAddCategoryModal(false);
                  setNewCategoryName('');
                }}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: colors.primary }]}
                onPress={handleAddCategory}
                disabled={!newCategoryName.trim()}
              >
                <Text style={styles.saveButtonText}>Add Category</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Add Bill Modal */}
      <Modal
        visible={showAddBillModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Create Bill Group</Text>
            <TouchableOpacity
              onPress={() => {
                setShowAddBillModal(false);
                setNewBill({
                  title: '',
                  totalAmount: '',
                  numberOfParticipants: '',
                  participants: [],
                  category: 'Other',
                });
              }}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Bill Title */}
            <View style={styles.formSection}>
              <Text style={[styles.formLabel, { color: colors.text }]}>Bill Title *</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter bill title"
                placeholderTextColor={colors.textSecondary}
                value={newBill.title}
                onChangeText={(text) => setNewBill(prev => ({ ...prev, title: text }))}
              />
            </View>

            {/* Total Amount */}
            <View style={styles.formSection}>
              <Text style={[styles.formLabel, { color: colors.text }]}>Total Amount (Rs) *</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter total amount"
                placeholderTextColor={colors.textSecondary}
                value={newBill.totalAmount}
                onChangeText={(text) => setNewBill(prev => ({ ...prev, totalAmount: text }))}
                keyboardType="numeric"
              />
            </View>

            {/* Number of Participants */}
            <View style={styles.formSection}>
              <Text style={[styles.formLabel, { color: colors.text }]}>Number of Participants *</Text>
              <View style={styles.participantGenerator}>
                <TextInput
                  style={[styles.numberInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                  placeholder="Enter number"
                  placeholderTextColor={colors.textSecondary}
                  value={newBill.numberOfParticipants}
                  onChangeText={(text) => setNewBill(prev => ({ ...prev, numberOfParticipants: text }))}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={[styles.generateButton, { backgroundColor: colors.primary }]}
                  onPress={generateParticipants}
                  disabled={!newBill.totalAmount || !newBill.numberOfParticipants}
                >
                  <Text style={styles.generateButtonText}>Generate</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Category Selection */}
            <View style={styles.formSection}>
              <Text style={[styles.formLabel, { color: colors.text }]}>Category</Text>
              <TouchableOpacity
                style={[styles.categorySelector, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setShowCategorySelectModal(true)}
              >
                <Text style={[styles.categorySelectorText, { color: colors.text }]}>
                  {newBill.category}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Participants List */}
            {newBill.participants.length > 0 && (
              <View style={styles.formSection}>
                <Text style={[styles.formLabel, { color: colors.text }]}>
                  Participants ({newBill.participants.length})
                </Text>
                <Text style={[styles.formSubLabel, { color: colors.textSecondary }]}>
                  Edit names and adjust amounts if needed
                </Text>

                {newBill.participants.map((participant, index) => (
                  <View key={index} style={[styles.participantRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.participantNumber}>
                      <Text style={[styles.participantIndex, { color: colors.textSecondary }]}>
                        {index + 1}
                      </Text>
                    </View>
                    <TextInput
                      style={[styles.participantNameInput, { color: colors.text }]}
                      placeholder={`Person ${index + 1}`}
                      placeholderTextColor={colors.textSecondary}
                      value={participant.name}
                      onChangeText={(text) => updateParticipant(index, 'name', text)}
                    />
                    <TextInput
                      style={[styles.participantAmountInput, { color: colors.text }]}
                      placeholder="Amount"
                      placeholderTextColor={colors.textSecondary}
                      value={participant.amount}
                      onChangeText={(text) => updateParticipant(index, 'amount', text)}
                      keyboardType="numeric"
                    />
                  </View>
                ))}

                <View style={styles.splitSummary}>
                  <Text style={[styles.splitText, { color: colors.textSecondary }]}>
                    Total Split: {formatCurrency(calculateTotalSplit())}
                  </Text>
                  <Text style={[
                    styles.splitText, 
                    { 
                      color: Math.abs(calculateTotalSplit() - parseFloat(newBill.totalAmount || 0)) < 0.01 ? 
                        colors.success : colors.warning 
                    }
                  ]}>
                    {Math.abs(calculateTotalSplit() - parseFloat(newBill.totalAmount || 0)) < 0.01 ? 
                      '✓ Amounts match' : '⚠ Amounts do not match'}
                  </Text>
                </View>
              </View>
            )}

            {/* Create Button */}
            <TouchableOpacity
              style={[
                styles.createButton,
                { 
                  backgroundColor: colors.primary,
                  opacity: newBill.title && newBill.totalAmount && newBill.participants.length > 0 ? 1 : 0.5
                }
              ]}
              onPress={handleAddBill}
              disabled={!newBill.title || !newBill.totalAmount || newBill.participants.length === 0}
            >
              <Text style={styles.createButtonText}>Create Bill Group</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Category Selection Modal */}
      <Modal
        visible={showCategorySelectModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Category</Text>
            <TouchableOpacity
              onPress={() => setShowCategorySelectModal(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={categories}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.categoryOption, { backgroundColor: colors.card }]}
                onPress={() => selectCategory(item)}
              >
                <Text style={[styles.categoryOptionText, { color: colors.text }]}>{item}</Text>
                {newBill.category === item && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item}
            style={styles.categoriesList}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  tabButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tabContent: {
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
  // UPDATED: Smaller Add Button
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 4,
  },
  billItem: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  billTitleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flex: 1,
  },
  billTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 8,
  },
  deleteBillButton: {
    padding: 4,
  },
  billAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  billDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  billCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  billCategoryText: {
    fontSize: 12,
  },
  billParticipants: {
    fontSize: 12,
  },
  progressSection: {
    marginBottom: 12,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressText: {
    fontSize: 12,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  participantsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  participantChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    gap: 6,
  },
  participantName: {
    fontSize: 12,
    fontWeight: '500',
  },
  participantAmount: {
    fontSize: 10,
  },
  paymentStatus: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  moreParticipants: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  moreText: {
    fontSize: 12,
  },
  emptyState: {
    flex: 1,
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
  modalContent: {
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
  formSubLabel: {
    fontSize: 14,
    marginBottom: 12,
  },
  formInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  participantGenerator: {
    flexDirection: 'row',
    gap: 12,
  },
  numberInput: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  generateButton: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generateButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  categorySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  categorySelectorText: {
    fontSize: 16,
  },
  categoriesList: {
    flex: 1,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  categoryOptionText: {
    fontSize: 16,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  participantNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  participantIndex: {
    fontSize: 12,
    fontWeight: '600',
  },
  participantNameInput: {
    flex: 2,
    fontSize: 14,
    padding: 8,
  },
  participantAmountInput: {
    flex: 1,
    fontSize: 14,
    padding: 8,
    textAlign: 'right',
  },
  splitSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  splitText: {
    fontSize: 14,
    fontWeight: '500',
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
  createButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BillsScreen;