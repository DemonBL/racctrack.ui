import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import theme from '../constants/theme';

export default function CategoriesScreen() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState('expense');

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');

  // Нові стани для модалки підтвердження видалення
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      console.log('🔄 Починаємо завантаження категорій...');
      const response = await api.get('/Category');
      console.log('✅ Категорії отримані з API:', response.data);
      setCategories(response.data || []);
    } catch (err) {
      console.log('❌ Помилка завантаження категорій:', err.response || err);
      Alert.alert('Помилка', 'Не вдалося завантажити категорії');
      setCategories([]);
    } finally {
      setLoading(false);
      console.log('🏁 Завантаження категорій завершено');
    }
  };

  const addCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Помилка', 'Введіть назву');
      return;
    }

    try {
      console.log('➕ Додаємо нову категорію:', { name: newCategoryName.trim(), type: newCategoryType });
      await api.post('/Category', {
        name: newCategoryName.trim(),
        type: newCategoryType,
      });
      setNewCategoryName('');
      setAddModalVisible(false);
      fetchCategories();
      Alert.alert('Успіх', 'Категорію додано');
    } catch (err) {
      console.log('❌ Помилка додавання:', err.response?.data || err);
      Alert.alert('Помилка', err.response?.data?.message || 'Не вдалося додати');
    }
  };

  const updateCategory = async () => {
    if (!editCategoryName.trim()) {
      Alert.alert('Помилка', 'Введіть назву');
      return;
    }

    try {
      console.log('✏️ Оновлюємо категорію:', { id: editingCategory.id, name: editCategoryName.trim() });
      await api.put(`/Category/${editingCategory.id}`, {
        name: editCategoryName.trim(),
        type: editingCategory.type,
      });
      setEditModalVisible(false);
      setEditingCategory(null);
      fetchCategories();
      Alert.alert('Успіх', 'Категорію оновлено');
    } catch (err) {
      console.log('❌ Помилка оновлення:', err.response?.data || err);
      Alert.alert('Помилка', err.response?.data?.message || 'Не вдалося оновити');
    }
  };

  const deleteCategory = async (category) => {
    console.log('🗑️ Викликана функція deleteCategory для:', category.name, 'ID:', category.id);
    console.log('Повний обʼєкт категорії:', category);

    if (!category.id) {
      Alert.alert('Помилка', 'Неможливо видалити: відсутній ID');
      return;
    }

    const isDefault = category.isDefault === true || category.IsDefault === true;
    console.log('🔒 Чи є дефолтною?', isDefault);

    if (isDefault) {
      Alert.alert('Неможливо', 'Дефолтні категорії видалити не можна');
      return;
    }

    // Відкриваємо кастомну модалку підтвердження
    setCategoryToDelete(category);
    setDeleteConfirmVisible(true);
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;

    try {
      console.log('🚀 Відправляємо DELETE запит на /Category/', categoryToDelete.id);
      await api.delete(`/Category/${categoryToDelete.id}`);
      console.log('✅ Категорію успішно видалено з сервера');
      fetchCategories();
      Alert.alert('Успіх', 'Категорію видалено');
    } catch (err) {
      console.log('❌ Помилка видалення:', err.response?.data || err);
      Alert.alert('Помилка', err.response?.data?.message || 'Не вдалося видалити');
    } finally {
      setDeleteConfirmVisible(false);
      setCategoryToDelete(null);
    }
  };

  const openEditModal = (category) => {
    console.log('✏️ Відкриваємо модалку редагування для:', category.name);
    const isDefault = category.isDefault === true || category.IsDefault === true;
    if (isDefault) {
      Alert.alert('Неможливо', 'Дефолтні категорії редагувати не можна');
      return;
    }
    setEditingCategory(category);
    setEditCategoryName(category.name);
    setEditModalVisible(true);
  };

  const renderCategory = ({ item }) => {
    const isDefault = item.isDefault === true || item.IsDefault === true;
    const typeColor = item.type === 'income' ? '#4CAF50' : '#F44336';

    console.log(`🎨 Рендеримо категорію: ${item.name} (ID: ${item.id}), дефолтна: ${isDefault}`);

    return (
      <View style={styles.categoryItem}>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName}>{item.name}</Text>
          <Text style={[styles.categoryType, { color: typeColor }]}>
            {item.type === 'income' ? 'Дохід' : 'Витрата'}
            {isDefault && ' (дефолтна)'}
          </Text>
        </View>

        <View style={styles.actions}>
          {!isDefault && (
            <>
              <TouchableOpacity
                onPress={() => {
                  console.log('✏️ Натиснуто редагувати:', item.name);
                  openEditModal(item);
                }}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={styles.actionButton}
              >
                <Ionicons name="pencil" size={24} color={theme.colors.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  console.log('🗑️ Натиснуто кнопку видалення для:', item.name, 'ID:', item.id);
                  deleteCategory(item);
                }}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={styles.actionButton}
              >
                <Ionicons name="trash-outline" size={24} color={theme.colors.error} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Категорії</Text>

      {loading ? (
        <Text style={styles.loading}>Завантаження...</Text>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderCategory}
          ListEmptyComponent={<Text style={styles.empty}>Немає категорій</Text>}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setAddModalVisible(true)}>
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>

      {/* Модалка додавання */}
      <Modal visible={addModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Нова категорія</Text>

            <TextInput
              style={styles.input}
              placeholder="Назва"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />

            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[styles.typeButton, newCategoryType === 'expense' && styles.typeActive]}
                onPress={() => setNewCategoryType('expense')}
              >
                <Text style={styles.typeText}>Витрата</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, newCategoryType === 'income' && styles.typeActive]}
                onPress={() => setNewCategoryType('income')}
              >
                <Text style={styles.typeText}>Дохід</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setAddModalVisible(false)}>
                <Text style={styles.cancelText}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={addCategory}>
                <Text style={styles.saveText}>Додати</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка редагування */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Редагувати категорію</Text>

            <TextInput
              style={styles.input}
              placeholder="Назва"
              value={editCategoryName}
              onChangeText={setEditCategoryName}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelText}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={updateCategory}>
                <Text style={styles.saveText}>Зберегти</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка підтвердження видалення */}
      <Modal visible={deleteConfirmVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Видалити категорію?</Text>
            <Text style={{ textAlign: 'center', marginBottom: 20, fontSize: 16, color: theme.colors.text }}>
              Ви впевнені, що хочете видалити "{categoryToDelete?.name}"?
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setDeleteConfirmVisible(false);
                  setCategoryToDelete(null);
                }}
              >
                <Text style={styles.cancelText}>Ні</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: theme.colors.error }]}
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
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  categoryType: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 20,
  },
  actionButton: {
    padding: 12,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 20,
  },
  input: {
    width: '100%',
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 20,
    color: theme.colors.text,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 30,
  },
  typeButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: theme.borderRadius,
    marginHorizontal: 10,
    backgroundColor: '#f0f0f0',
  },
  typeActive: {
    backgroundColor: theme.colors.primary,
  },
  typeText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  cancelButton: {
    padding: 12,
    flex: 1,
    marginRight: 10,
  },
  cancelText: {
    textAlign: 'center',
    color: theme.colors.textLight,
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: theme.borderRadius,
    flex: 1,
    marginLeft: 10,
  },
  saveText: {
    textAlign: 'center',
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});