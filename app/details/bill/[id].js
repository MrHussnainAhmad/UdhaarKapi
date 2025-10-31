// app/details/bill/[id].js
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { Storage } from '../../../utils/storage';

const BillDetailScreen = () => {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const [bill, setBill] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSettlementModal, setShowSettlementModal] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [settlementAmount, setSettlementAmount] = useState('');
  const [settlementNote, setSettlementNote] = useState('');

  useEffect(() => {
    loadBillData();
  }, [id]);

  const loadBillData = async () => {
    try {
      const data = await Storage.loadData();
      const billData = data.billGroups.find(b => b.id === id);
      
      if (!billData) {
        Alert.alert('Error', 'Bill not found');
        router.back();
        return;
      }

      setBill(billData);
    } catch (error) {
      console.error('Error loading bill:', error);
      Alert.alert('Error', 'Failed to load bill data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettlement = (participant) => {
    setSelectedParticipant(participant);
    setSettlementAmount('');
    setSettlementNote('');
    setShowSettlementModal(true);
  };

  const saveSettlement = async () => {
    if (!settlementAmount || isNaN(settlementAmount) || parseFloat(settlementAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid settlement amount');
      return;
    }

    const settlement = parseFloat(settlementAmount);
    const remainingAmount = selectedParticipant.remainingAmount || selectedParticipant.amount;
    
    if (settlement > remainingAmount) {
      Alert.alert('Error', 'Settlement amount cannot exceed remaining amount');
      return;
    }

    try {
      const data = await Storage.loadData();
      const updatedBillGroups = data.billGroups.map(b => {
        if (b.id === id) {
          const updatedParticipants = b.participants.map(p => {
            if (p.name === selectedParticipant.name) {
              const currentPaidAmount = p.paidAmount || 0;
              const newPaidAmount = currentPaidAmount + settlement;
              const newRemainingAmount = p.amount - newPaidAmount;
              
              return {
                ...p,
                paidAmount: newPaidAmount,
                remainingAmount: newRemainingAmount,
                paid: newRemainingAmount <= 0,
                settlements: [
                  ...(p.settlements || []),
                  {
                    amount: settlement,
                    note: settlementNote,
                    date: new Date().toISOString(),
                  }
                ]
              };
            }
            return p;
          });

          return {
            ...b,
            participants: updatedParticipants
          };
        }
        return b;
      });

      const success = await Storage.saveData({ ...data, billGroups: updatedBillGroups });
      
      if (success) {
        // Reload bill data
        const updatedData = await Storage.loadData();
        const updatedBill = updatedData.billGroups.find(b => b.id === id);
        setBill(updatedBill);
        
        setShowSettlementModal(false);
        setSelectedParticipant(null);
        setSettlementAmount('');
        setSettlementNote('');
        
        Alert.alert('Success', 'Payment recorded successfully');
      } else {
        Alert.alert('Error', 'Failed to save payment');
      }
    } catch (error) {
      console.error('Error saving settlement:', error);
      Alert.alert('Error', 'Failed to save payment');
    }
  };

  const markAsFullyPaid = (participant) => {
    const remainingAmount = participant.remainingAmount || participant.amount;
    setSelectedParticipant(participant);
    setSettlementAmount(remainingAmount.toString());
    setSettlementNote('Full settlement');
    setShowSettlementModal(true);
  };

  const formatCurrency = (amount) => {
    return `Rs ${parseFloat(amount).toLocaleString()}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateProgress = () => {
    if (!bill) return 0;
    const totalAmount = bill.totalAmount;
    const totalPaid = bill.participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    return (totalPaid / totalAmount) * 100;
  };

  const renderParticipantItem = ({ item, index }) => {
    const paidAmount = item.paidAmount || 0;
    const remainingAmount = item.remainingAmount !== undefined ? item.remainingAmount : item.amount;
    const isFullyPaid = remainingAmount <= 0;

    return (
      <View style={[styles.participantCard, { backgroundColor: colors.card }]}>
        <View style={styles.participantHeader}>
          <View style={styles.participantInfo}>
            <View style={styles.participantNumber}>
              <Text style={[styles.participantIndex, { color: 'white' }]}>
                {index + 1}
              </Text>
            </View>
            <View>
              <Text style={[styles.participantName, { color: colors.text }]}>
                {item.name}
              </Text>
              <Text style={[styles.participantStatus, { 
                color: isFullyPaid ? colors.success : colors.textSecondary 
              }]}>
                {isFullyPaid ? 'Fully Paid' : 'Pending'}
              </Text>
            </View>
          </View>
          <View style={styles.amountInfo}>
            <Text style={[styles.totalAmount, { color: colors.text }]}>
              {formatCurrency(item.amount)}
            </Text>
            <Text style={[styles.paidAmount, { color: colors.success }]}>
              Paid: {formatCurrency(paidAmount)}
            </Text>
            <Text style={[styles.remainingAmount, { 
              color: isFullyPaid ? colors.success : colors.danger 
            }]}>
              Due: {formatCurrency(remainingAmount)}
            </Text>
          </View>
        </View>

        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { 
                backgroundColor: isFullyPaid ? colors.success : colors.primary,
                width: `${(paidAmount / item.amount) * 100}%` 
              }
            ]} 
          />
        </View>

        <View style={styles.actionButtons}>
          {!isFullyPaid && (
            <>
              <TouchableOpacity
                style={[styles.settleButton, { backgroundColor: colors.primary }]}
                onPress={() => handleSettlement(item)}
              >
                <Ionicons name="cash" size={16} color="white" />
                <Text style={styles.settleButtonText}>Add Payment</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.fullSettleButton, { backgroundColor: colors.success }]}
                onPress={() => markAsFullyPaid(item)}
              >
                <Ionicons name="checkmark-circle" size={16} color="white" />
                <Text style={styles.fullSettleButtonText}>Mark Paid</Text>
              </TouchableOpacity>
            </>
          )}
          
          {isFullyPaid && (
            <View style={[styles.fullyPaidBadge, { backgroundColor: colors.success }]}>
              <Ionicons name="checkmark-done" size={16} color="white" />
              <Text style={styles.fullyPaidText}>Fully Settled</Text>
            </View>
          )}
        </View>

        {/* Settlement History */}
        {item.settlements && item.settlements.length > 0 && (
          <View style={styles.settlementHistory}>
            <Text style={[styles.historyTitle, { color: colors.textSecondary }]}>
              Payment History:
            </Text>
            {item.settlements.slice().reverse().map((settlement, idx) => (
              <View key={idx} style={styles.settlementItem}>
                <View style={styles.settlementLeft}>
                  <Text style={[styles.settlementAmount, { color: colors.success }]}>
                    +{formatCurrency(settlement.amount)}
                  </Text>
                  <Text style={[styles.settlementDate, { color: colors.textSecondary }]}>
                    {formatDate(settlement.date)}
                  </Text>
                </View>
                {settlement.note && settlement.note !== 'Full settlement' && (
                  <Text style={[styles.settlementNote, { color: colors.textSecondary }]}>
                    {settlement.note}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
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

  if (!bill) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text style={{ color: colors.text }}>Bill not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const progress = calculateProgress();
  const totalPaid = bill.participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
  const totalRemaining = bill.totalAmount - totalPaid;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Bill Summary */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.billTitle, { color: colors.text }]}>{bill.title}</Text>
          <Text style={[styles.billCategory, { color: colors.textSecondary }]}>
            {bill.category}
          </Text>
          
          <View style={styles.amountSummary}>
            <View style={styles.amountItem}>
              <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Total Amount</Text>
              <Text style={[styles.amountValue, { color: colors.text }]}>
                {formatCurrency(bill.totalAmount)}
              </Text>
            </View>
            <View style={styles.amountItem}>
              <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Total Paid</Text>
              <Text style={[styles.amountValue, { color: colors.success }]}>
                {formatCurrency(totalPaid)}
              </Text>
            </View>
            <View style={styles.amountItem}>
              <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Remaining</Text>
              <Text style={[styles.amountValue, { 
                color: totalRemaining > 0 ? colors.danger : colors.success 
              }]}>
                {formatCurrency(totalRemaining)}
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.overallProgress}>
            <View style={styles.progressLabels}>
              <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                Overall Progress
              </Text>
              <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                {Math.round(progress)}%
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
        </View>

        {/* Participants List */}
        <View style={styles.participantsSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Participants ({bill.participants.length})
          </Text>
          
          <FlatList
            data={bill.participants}
            renderItem={renderParticipantItem}
            keyExtractor={(item, index) => `${item.name}-${index}`}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </ScrollView>

      {/* Settlement Modal */}
      <Modal
        visible={showSettlementModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Record Payment</Text>
            <TouchableOpacity
              onPress={() => {
                setShowSettlementModal(false);
                setSelectedParticipant(null);
                setSettlementAmount('');
                setSettlementNote('');
              }}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedParticipant && (
              <>
                <View style={styles.participantSummary}>
                  <Text style={[styles.participantLabel, { color: colors.text }]}>
                    Recording payment for:
                  </Text>
                  <Text style={[styles.participantName, { color: colors.primary }]}>
                    {selectedParticipant.name}
                  </Text>
                  <Text style={[styles.remainingLabel, { color: colors.textSecondary }]}>
                    Total Amount: {formatCurrency(selectedParticipant.amount)}
                  </Text>
                  <Text style={[styles.remainingLabel, { color: colors.textSecondary }]}>
                    Already Paid: {formatCurrency(selectedParticipant.paidAmount || 0)}
                  </Text>
                  <Text style={[styles.remainingLabel, { color: colors.danger, fontWeight: 'bold' }]}>
                    Remaining: {formatCurrency(selectedParticipant.remainingAmount || selectedParticipant.amount)}
                  </Text>
                </View>

                <View style={styles.formSection}>
                  <Text style={[styles.formLabel, { color: colors.text }]}>Payment Amount (Rs) *</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="Enter payment amount"
                    placeholderTextColor={colors.textSecondary}
                    value={settlementAmount}
                    onChangeText={setSettlementAmount}
                    keyboardType="numeric"
                    autoFocus
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={[styles.formLabel, { color: colors.text }]}>Note (Optional)</Text>
                  <TextInput
                    style={[styles.noteInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="Add a note for this payment"
                    placeholderTextColor={colors.textSecondary}
                    value={settlementNote}
                    onChangeText={setSettlementNote}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    { 
                      backgroundColor: colors.primary,
                      opacity: settlementAmount ? 1 : 0.5
                    }
                  ]}
                  onPress={saveSettlement}
                  disabled={!settlementAmount}
                >
                  <Text style={styles.saveButtonText}>Record Payment</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  summaryCard: {
    padding: 20,
    margin: 16,
    marginTop: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  billTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  billCategory: {
    fontSize: 16,
    marginBottom: 16,
  },
  amountSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  amountItem: {
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  overallProgress: {
    marginTop: 8,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  participantsSection: {
    flex: 1,
    padding: 16,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  participantCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  participantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  participantNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  participantIndex: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  participantStatus: {
    fontSize: 12,
  },
  amountInfo: {
    alignItems: 'flex-end',
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  paidAmount: {
    fontSize: 12,
    marginBottom: 2,
  },
  remainingAmount: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  settleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  settleButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  fullSettleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  fullSettleButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  fullyPaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  fullyPaidText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  settlementHistory: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  historyTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  settlementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 6,
  },
  settlementLeft: {
    flex: 1,
  },
  settlementAmount: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  settlementDate: {
    fontSize: 10,
  },
  settlementNote: {
    fontSize: 10,
    fontStyle: 'italic',
    textAlign: 'right',
    flex: 1,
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
  participantSummary: {
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  participantLabel: {
    fontSize: 14,
    marginBottom: 4,
    textAlign: 'center',
  },
  participantName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  remainingLabel: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 2,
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
  noteInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 100,
  },
  saveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BillDetailScreen;