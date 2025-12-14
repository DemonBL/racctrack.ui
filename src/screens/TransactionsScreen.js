import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';import api from '../services/api';
import theme from '../constants/theme';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Модалка додавання/редагування
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState(null);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState('expense');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [categories, setCategories] = useState([]);

  // Нові стани для модалки підтвердження видалення (як у CategoriesScreen)
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState(null);

  useEffect(() => {
    fetchTransactions();
    fetchCategories();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/Transaction');
      setTransactions(response.data || []);
    } catch (err) {
      Alert.alert('Помилка', 'Не вдалося завантажити транзакції');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/Category');
      const cats = response.data || [];
      setCategories(cats);
      if (cats.length > 0) {
        setSelectedCategoryId(cats[0].id);
      }
    } catch (err) {
      console.log('Помилка завантаження категорій', err);
    }
  };

  const resetForm = () => {
    setDescription('');
    setAmount('');
    setTransactionType('expense');
    setSelectedCategoryId(categories[0]?.id || null);
    setIsEditMode(false);
    setEditingTransactionId(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (transaction) => {
    setIsEditMode(true);
    setEditingTransactionId(transaction.id);
    setDescription(transaction.description || '');
    setAmount(Math.abs(transaction.amount).toString());
    setTransactionType(transaction.type);
    setSelectedCategoryId(transaction.categoryId);
    setModalVisible(true);
  };

  const saveTransaction = async () => {
    if (!description.trim()) {
      Alert.alert('Помилка', 'Введіть опис');
      return;
    }
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      Alert.alert('Помилка', 'Введіть позитивну суму');
      return;
    }
    if (!selectedCategoryId) {
      Alert.alert('Помилка', 'Оберіть категорію');
      return;
    }

    const payload = {
      description: description.trim(),
      amount: Number(amount),
      type: transactionType,
      categoryId: selectedCategoryId,
      date: new Date().toISOString(),
    };

    try {
      if (isEditMode) {
        await api.put(`/Transaction/${editingTransactionId}`, payload);
        Alert.alert('Успіх', 'Транзакцію оновлено');
      } else {
        await api.post('/Transaction', payload);
        Alert.alert('Успіх', 'Транзакцію додано');
      }

      resetForm();
      setModalVisible(false);
      fetchTransactions();
    } catch (err) {
      Alert.alert('Помилка', err.response?.data?.message || 'Не вдалося зберегти');
    }
  };

  // === Функції видалення (аналогічно CategoriesScreen) ===
  const deleteTransaction = (transaction) => {
    if (!transaction.id) {
      Alert.alert('Помилка', 'Неможливо видалити: відсутній ID');
      return;
    }

    setTransactionToDelete(transaction);
    setDeleteConfirmVisible(true);
  };

  const confirmDelete = async () => {
    if (!transactionToDelete) return;

    try {
      await api.delete(`/Transaction/${transactionToDelete.id}`);
      // Миттєве оновлення списку
      setTransactions((prev) => prev.filter((t) => t.id !== transactionToDelete.id));
      Alert.alert('Успіх', 'Транзакцію видалено');
    } catch (err) {
      console.error('Помилка видалення транзакції:', err);
      Alert.alert(
        'Помилка',
        err.response?.data?.message || 'Не вдалося видалити транзакцію'
      );
    } finally {
      setDeleteConfirmVisible(false);
      setTransactionToDelete(null);
    }
  };

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  const renderTransaction = ({ item }) => (
    <View style={styles.transactionItem}>
      <View style={{ flex: 1 }}>
        <TouchableOpacity onPress={() => openEditModal(item)}>
          <Text style={styles.transactionDescription}>
            {item.description || 'Без опису'}
          </Text>
          <Text style={styles.transactionCategory}>
            {item.category?.name ||
              categories.find((cat) => cat.id === item.categoryId)?.name ||
              'Без категорії'}
          </Text>
          <Text style={styles.transactionDate}>
            {new Date(item.date).toLocaleDateString('uk-UA')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.amountAndActions}>
        <Text
          style={[
            styles.transactionAmount,
            { color: item.type === 'income' ? '#4CAF50' : '#F44336' },
          ]}
        >
          {item.type === 'income' ? '+' : '-'} {item.amount.toFixed(2)} грн
        </Text>

        {/* Кнопка видалення з іконкою смітника */}
        <TouchableOpacity
          onPress={() => deleteTransaction(item)}
          style={styles.deleteIcon}
        >
          <Ionicons name="trash-outline" size={24} color="#F44336" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Транзакції</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Пошук..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'all' && styles.filterActive]}
          onPress={() => setFilterType('all')}
        >
          <Text style={styles.filterText}>Всі</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'income' && styles.filterActive]}
          onPress={() => setFilterType('income')}
        >
          <Text style={styles.filterText}>Дохід</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'expense' && styles.filterActive]}
          onPress={() => setFilterType('expense')}
        >
          <Text style={styles.filterText}>Витрата</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.loading}>Завантаження...</Text>
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderTransaction}
          ListEmptyComponent={<Text style={styles.empty}>Немає транзакцій</Text>}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>

      {/* Основна модалка додавання/редагування */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {isEditMode ? 'Редагувати транзакцію' : 'Нова транзакція'}
            </Text>

            <TextInput
              style={[styles.input, styles.inputEnhanced]}
              placeholder="Опис"
              placeholderTextColor={theme.colors.textLight}
              value={description}
              onChangeText={setDescription}
            />

            <TextInput
              style={[styles.input, styles.inputEnhanced]}
              placeholder="Сума (позитивне число)"
              placeholderTextColor={theme.colors.textLight}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />

            <Text style={styles.pickerLabel}>Тип</Text>
            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[styles.typeButton, transactionType === 'expense' && styles.typeActive]}
                onPress={() => setTransactionType('expense')}
              >
                <Text style={styles.typeText}>Витрата</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, transactionType === 'income' && styles.typeActive]}
                onPress={() => setTransactionType('income')}
              >
                <Text style={styles.typeText}>Дохід</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.pickerLabel}>Категорія</Text>
            <View style={styles.categoryContainer}>
              {categories
                .filter((cat) => cat.type === transactionType)
                .map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryButton,
                      selectedCategoryId === cat.id && styles.categoryActive,
                    ]}
                    onPress={() => setSelectedCategoryId(cat.id)}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        selectedCategoryId === cat.id && { color: '#FFF' },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  resetForm();
                  setModalVisible(false);
                }}
              >
                <Text style={styles.cancelText}>Скасувати</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.saveButton} onPress={saveTransaction}>
                <Text style={styles.saveText}>
                  {isEditMode ? 'Зберегти' : 'Додати'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка підтвердження видалення — точно як у CategoriesScreen */}
      <Modal visible={deleteConfirmVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Видалити транзакцію?</Text>
            <Text style={{ textAlign: 'center', marginBottom: 20, fontSize: 16, color: theme.colors.text }}>
              Ви впевнені, що хочете видалити транзакцію "{transactionToDelete?.description || 'без опису'}"?
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setDeleteConfirmVisible(false);
                  setTransactionToDelete(null);
                }}
              >
                <Text style={styles.cancelText}>Ні</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: '#F44336' }]}
                onPress={confirmDelete}
              >
                <Text style={styles.saveText}>Так, видалити</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    textAlign: 'center',
    marginVertical: 20,
  },
  searchInput: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 20,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  filterButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: theme.borderRadius,
    backgroundColor: '#f0f0f0',
    width: '32%',
  },
  filterActive: {
    backgroundColor: theme.colors.primary,
  },
  filterText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 12,
  },
  transactionDescription: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  transactionCategory: {
    fontSize: 14,
    color: theme.colors.textLight,
    marginTop: 4,
  },
  transactionDate: {
    fontSize: 14,
    color: theme.colors.textLight,
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  amountAndActions: {
    alignItems: 'flex-end',
  },
  deleteIcon: {
    marginTop: 8,
  },
  loading: {
    textAlign: 'center',
    fontSize: 18,
    color: theme.colors.textLight,
    marginTop: 50,
  },
  empty: {
    textAlign: 'center',
    fontSize: 18,
    color: theme.colors.textLight,
    marginTop: 50,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    backgroundColor: theme.colors.primary,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    padding: 30,
    borderRadius: theme.borderRadius,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 20,
  },
  inputEnhanced: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius,
    padding: 16,
    marginBottom: 20,
    backgroundColor: '#fff',
    color: theme.colors.text,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pickerLabel: {
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: 10,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    marginRight: 10,
  },
  cancelText: {
    textAlign: 'center',
    color: theme.colors.textLight,
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    flex: 1,
    padding: 12,
    borderRadius: theme.borderRadius,
    marginLeft: 10,
  },
  saveText: {
    textAlign: 'center',
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  typeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 14,
    marginHorizontal: 5,
    borderRadius: theme.borderRadius,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeActive: {
    backgroundColor: theme.colors.primary,
  },
  typeText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 16,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  categoryButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius,
    backgroundColor: '#f0f0f0',
    margin: 5,
  },
  categoryActive: {
    backgroundColor: theme.colors.primary,
  },
  categoryText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
});