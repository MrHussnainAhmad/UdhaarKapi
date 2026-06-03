// app/details/bill/[id].js

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
        Alert.alert('Ghalti', 'Bill nahi mila');
        router.back();
        return;
      }

      const updatedParticipants = billData.participants.map((participant, index) => ({
        ...participant,
        id: participant.id || `participant-${billData.id}-${index}`
      }));

      setBill({
        ...billData,
        participants: updatedParticipants
      });
    } catch (error) {
      console.error('Error loading bill:', error);
      Alert.alert('Ghalti', 'Data load nahi hua');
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
      Alert.alert('Ghalti', 'Sahi raqam likhein');
      return;
    }

    const settlement = parseFloat(settlementAmount);
    const remainingAmount = selectedParticipant.remainingAmount || selectedParticipant.amount;
    
    if (settlement > remainingAmount) {
      Alert.alert('Ghalti', 'Bqaiya se zyada paise nahi ho sakte');
      return;
    }

    try {
      const data = await Storage.loadData();
      const updatedBillGroups = data.billGroups.map(b => {
        if (b.id === id) {
          const updatedParticipants = b.participants.map(p => {
            if (p.id === selectedParticipant.id) {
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
        const updatedData = await Storage.loadData();
        const updatedBill = updatedData.billGroups.find(b => b.id === id);
        
        const updatedParticipants = updatedBill.participants.map((participant, index) => ({
          ...participant,
          id: participant.id || `participant-${updatedBill.id}-${index}`
        }));

        setBill({
          ...updatedBill,
          participants: updatedParticipants
        });
        
        setShowSettlementModal(false);
        setSelectedParticipant(null);
        setSettlementAmount('');
        setSettlementNote('');
        
        Alert.alert('Zabardast', 'Payment note ho gayi');
      } else {
        Alert.alert('Ghalti', 'Save nahi hua');
      }
    } catch (error) {
      console.error('Error saving settlement:', error);
      Alert.alert('Ghalti', 'Save nahi hua');
    }
  };

  const markAsFullyPaid = (participant) => {
    const remainingAmount = participant.remainingAmount || participant.amount;
    setSelectedParticipant(participant);
    setSettlementAmount(remainingAmount.toString());
    setSettlementNote('Pura ada kar diya');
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
    });
  };

  const calculateProgress = () => {
    if (!bill) return 0;
    const totalAmount = bill.totalAmount;
    const totalPaid = bill.participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    return (totalPaid / totalAmount) * 100;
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

  const renderParticipantItem = ({ item, index }) => {
    const paidAmount = item.paidAmount || 0;
    const remainingAmount = item.remainingAmount !== undefined ? item.remainingAmount : item.amount;
    const isFullyPaid = remainingAmount <= 0;

    return (
      <View style={[styles.participantCard, { backgroundColor: colors.card }]}>
        <View style={styles.participantHeader}>
          <View style={styles.participantInfo}>
            <View style={[styles.participantNumber, {backgroundColor: colors.primary}]}>
              <Text style={[styles.participantIndex, { color: 'white' }]}>
                {index + 1}
              </Text>
            </View>
            <View>
              <Text style={[styles.participantName, { color: colors.text }]}>
                {item.name}
              </Text>
              <Text style={[styles.participantStatus, { 
                color: isFullyPaid ? colors.success : colors.danger, fontWeight: '600'
              }]}>
                {isFullyPaid ? 'Sab Ada Hogaya' : 'Paise Baqi Hain'}
              </Text>
            </View>
          </View>
          <View style={styles.amountInfo}>
            <Text style={[styles.totalAmount, { color: colors.text }]}>
              Kul: {formatCurrency(item.amount)}
            </Text>
            <Text style={[styles.paidAmount, { color: colors.success }]}>
              Diye: {formatCurrency(paidAmount)}
            </Text>
            <Text style={[styles.remainingAmount, { 
              color: isFullyPaid ? colors.success : colors.danger 
            }]}>
              Bqaiya: {formatCurrency(remainingAmount)}
            </Text>
          </View>
        </View>

        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { 
                backgroundColor: isFullyPaid ? colors.success : colors.danger,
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
                <Ionicons name="cash" size={20} color="white" />
                <Text style={styles.settleButtonText}>Paise Aye</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.fullSettleButton, { backgroundColor: colors.success }]}
                onPress={() => markAsFullyPaid(item)}
              >
                <Ionicons name="checkmark-circle" size={20} color="white" />
                <Text style={styles.fullSettleButtonText}>Pura Clear</Text>
              </TouchableOpacity>
            </>
          )}
          
          {isFullyPaid && (
            <View style={[styles.fullyPaidBadge, { backgroundColor: colors.success }]}>
              <Ionicons name="checkmark-done" size={20} color="white" />
              <Text style={styles.fullyPaidText}>Hisaab Clear</Text>
            </View>
          )}
        </View>

        {/* Settlement History */}
        {item.settlements && item.settlements.length > 0 && (
          <View style={styles.settlementHistory}>
            <Text style={[styles.historyTitle, { color: colors.textSecondary }]}>
              Wapsi Ka Record:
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
                {settlement.note && (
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
          <Text style={{ color: colors.text }}>Sabr Karein...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!bill) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text style={{ color: colors.text }}>Bill nahi mila</Text>
        </View>
      </SafeAreaView>
    );
  }

  const progress = calculateProgress();
  const totalPaid = bill.participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
  const totalRemaining = bill.totalAmount - totalPaid;

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollViewContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Bill Summary - Looks like a receipt */}
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderTopWidth: 5, borderTopColor: colors.primary }]}>
            <Text style={[styles.billTitle, { color: colors.text }]}>{bill.title}</Text>
            <Text style={[styles.billCategory, { color: colors.textSecondary }]}>
              Qism: {getCategoryPinglish(bill.category)}
            </Text>
            
            <View style={styles.amountSummary}>
              <View style={styles.amountItem}>
                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Kul Kharcha</Text>
                <Text style={[styles.amountValue, { color: colors.text }]}>
                  {formatCurrency(bill.totalAmount)}
                </Text>
              </View>
              <View style={styles.amountItem}>
                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Wapis Agaye</Text>
                <Text style={[styles.amountValue, { color: colors.success }]}>
                  {formatCurrency(totalPaid)}
                </Text>
              </View>
              <View style={styles.amountItem}>
                <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>Rehte Hain</Text>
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
                  Wapsi Ki Raftar
                </Text>
                <Text style={[styles.progressText, { color: colors.textSecondary, fontWeight: 'bold' }]}>
                  {Math.round(progress)}%
                </Text>
              </View>
              <View style={[styles.progressBar, { backgroundColor: colors.border, height: 12 }]}>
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
              Shamil Log ({bill.participants.length})
            </Text>
            
            <FlatList
              data={bill.participants}
              renderItem={renderParticipantItem}
              keyExtractor={(item) => item.id} 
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
          <KeyboardAvoidingView 
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Wapsi Likhein</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowSettlementModal(false);
                    setSelectedParticipant(null);
                    setSettlementAmount('');
                    setSettlementNote('');
                  }}
                  style={styles.closeButton}
                >
                  <Ionicons name="close-circle" size={30} color={colors.danger} />
                </TouchableOpacity>
              </View>

              <ScrollView 
                style={styles.modalContent}
                keyboardShouldPersistTaps="handled"
              >
                {selectedParticipant && (
                  <>
                    <View style={styles.participantSummary}>
                      <Text style={[styles.participantLabel, { color: colors.text }]}>
                        Kiske paise aye?
                      </Text>
                      <Text style={[styles.settlementParticipantName, { color: colors.primary }]}>
                        {selectedParticipant.name}
                      </Text>
                      
                      <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 10}}>
                          <Text style={{color: colors.textSecondary}}>Kul Hissa:</Text>
                          <Text style={{color: colors.text, fontWeight: 'bold'}}>{formatCurrency(selectedParticipant.amount)}</Text>
                      </View>
                      <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 5}}>
                          <Text style={{color: colors.textSecondary}}>Pehle de diye:</Text>
                          <Text style={{color: colors.success, fontWeight: 'bold'}}>{formatCurrency(selectedParticipant.paidAmount || 0)}</Text>
                      </View>
                      <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 5, borderTopWidth: 1, borderTopColor: '#ccc', paddingTop: 5}}>
                          <Text style={{color: colors.danger}}>Bqaiya (Rehte hain):</Text>
                          <Text style={{color: colors.danger, fontWeight: 'bold'}}>{formatCurrency(selectedParticipant.remainingAmount || selectedParticipant.amount)}</Text>
                      </View>
                    </View>

                    <View style={styles.formSection}>
                      <Text style={[styles.formLabel, { color: colors.text }]}>Kitne Paise Wapis Kiye?</Text>
                      <TextInput
                        style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text, fontSize: 24, fontWeight: 'bold' }]}
                        placeholder="0"
                        placeholderTextColor={colors.textSecondary}
                        value={settlementAmount}
                        onChangeText={setSettlementAmount}
                        keyboardType="numeric"
                        autoFocus
                      />
                    </View>

                    <View style={styles.formSection}>
                      <Text style={[styles.formLabel, { color: colors.text }]}>Note (Yaad dehani ke liye)</Text>
                      <TextInput
                        style={[styles.noteInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                        placeholder="Jaise: EasyPaisa kia, Cash diya..."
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
                      <Text style={styles.saveButtonText}>Save Karein</Text>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            </SafeAreaView>
          </KeyboardAvoidingView>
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
    flexGrow: 1,
  },
  summaryCard: {
    padding: 24,
    margin: 16,
    marginTop: 10,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  billTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  billCategory: {
    fontSize: 16,
    marginBottom: 20,
  },
  amountSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.03)',
    padding: 15,
    borderRadius: 12
  },
  amountItem: {
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 12,
    marginBottom: 4,
    fontWeight: '600'
  },
  amountValue: {
    fontSize: 16,
    fontWeight: 'bold',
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
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  participantsSection: {
    flex: 1,
    padding: 16,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  participantCard: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)'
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
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  participantIndex: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  participantName: {
    fontSize: 18,
    fontWeight: 'bold',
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
    marginBottom: 2,
  },
  paidAmount: {
    fontSize: 12,
    marginBottom: 2,
  },
  remainingAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  settleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    flex: 1,
  },
  settleButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  fullSettleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    flex: 1,
  },
  fullSettleButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  fullyPaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    flex: 1,
  },
  fullyPaidText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  settlementHistory: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  settlementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 8,
  },
  settlementLeft: {
    flex: 1,
  },
  settlementAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  settlementDate: {
    fontSize: 12,
  },
  settlementNote: {
    fontSize: 12,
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
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  participantSummary: {
    marginBottom: 24,
    padding: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  participantLabel: {
    fontSize: 16,
    marginBottom: 4,
    textAlign: 'center',
  },
  settlementParticipantName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  formSection: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 10,
  },
  formInput: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 18,
  },
  noteInput: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 100,
  },
  saveButton: {
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default BillDetailScreen;
