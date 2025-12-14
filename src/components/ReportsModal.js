import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// ПЕРЕВІРТЕ: ці бібліотеки мають бути встановлені
import { VictoryBar, VictoryChart, VictoryAxis, VictoryPie } from 'victory-native'; 
import useAuthStore from '../store/authStore';
import theme from '../constants/theme';
import api from '../services/api'; // ПЕРЕВІРТЕ: коректність шляху до вашого API

// =========================================================================
// ВБУДОВАНИЙ КОМПОНЕНТ ПОВНИХ ЗВІТІВ (ReportContent)
// =========================================================================

const ReportContent = ({ isVisible, onClose }) => {
  // Тип звіту за замовчуванням
  const [reportType, setReportType] = useState('month'); 
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const REPORT_TYPES = [
    { type: 'day', label: 'День' },
    { type: 'week', label: 'Тиждень' },
    { type: 'month', label: 'Місяць' },
    { type: 'year', label: 'Рік' },
  ];

  // Ефект для завантаження даних при зміні видимості або типу звіту
  useEffect(() => {
    if (isVisible) {
      console.log(`[Reports] Модалка видима. Завантажуємо звіт за: ${reportType}`);
      fetchReportData(reportType);
    }
  }, [isVisible, reportType]); 

  const fetchReportData = async (currentReportType) => {
    console.log(`[Reports] Початок завантаження даних для типу: ${currentReportType}`);
    setLoading(true);
    setData([]);
    
    try {
      // 1. ОТРИМАННЯ ДАНИХ
      console.log('[Reports] Виклик API: /Transaction');
      const response = await api.get('/Transaction');
      // Припускаємо, що дані транзакцій знаходяться у response.data
      const transactions = response.data || [];
      console.log(`[Reports] Отримано ${transactions.length} транзакцій.`);

      // 2. ФІЛЬТРАЦІЯ ЗА ПЕРІОДОМ
      const now = new Date();
      let startDate;

      if (currentReportType === 'day') {
        // Початок поточного дня
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (currentReportType === 'week') {
        // 7 днів тому
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (currentReportType === 'month') {
        // 1 місяць тому
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      } else if (currentReportType === 'year') {
        // 1 рік тому
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      }
      
      const filtered = transactions.filter(t => new Date(t.date) >= startDate);
      console.log(`[Reports] Відфільтровано ${filtered.length} транзакцій за період.`);

      // 3. ГРУПУВАННЯ ПО КАТЕГОРІЯХ
      const grouped = {};
      filtered.forEach(t => {
        const catName = t.category?.name || 'Без категорії';
        const catId = t.category?.id || 'none';
        
        if (!grouped[catId]) {
            grouped[catId] = { income: 0, expense: 0, category: catName };
        }
        
        // Конвертуємо, щоб уникнути помилок, якщо amount - рядок
        const amount = Number(t.amount);
        if (t.type === 'income') grouped[catId].income += amount;
        else if (t.type === 'expense') grouped[catId].expense += amount;
      });

      // 4. ФОРМУВАННЯ ДАНИХ ДЛЯ ГРАФІКА
      const chartData = Object.values(grouped).map(item => ({
        category: item.category,
        // amount: чистий баланс (Дохід - Витрата)
        amount: item.income - item.expense, 
        expense: item.expense, // окремо для кругової діаграми
        income: item.income,
      })).filter(d => d.expense > 0 || d.income > 0); 
      
      setData(chartData);
      console.log(`[Reports] Дані для графіків сформовано. Кількість категорій: ${chartData.length}`);
      
    } catch (err) {
      console.error('[Reports] ПОМИЛКА: Не вдалося завантажити або обробити звіт:', err);
      Alert.alert('Помилка', 'Не вдалося завантажити звіт. Перевірте API та дані.');
    } finally {
      setLoading(false);
      console.log('[Reports] Завантаження завершено.');
    }
  };

  // Дані для кругової діаграми (тільки витрати)
  const pieData = data.filter(d => d.expense > 0).map(d => ({ 
    x: d.category, 
    y: d.expense
  }));

  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.modal}>
          <Text style={modalStyles.title}>Повні звіти</Text>

          {/* Селектор типу звіту (День, Тиждень, Місяць, Рік) */}
          <View style={modalStyles.typeSelector}>
            {REPORT_TYPES.map(rt => (
              <TouchableOpacity
                key={rt.type}
                style={[modalStyles.typeButton, reportType === rt.type && modalStyles.active]}
                onPress={() => {
                  console.log(`[Reports] Натиснуто: Змінити тип на ${rt.type}`);
                  setReportType(rt.type);
                }}
              >
                <Text style={[modalStyles.typeText, reportType === rt.type && modalStyles.activeText]}>{rt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {loading ? (
            <View style={modalStyles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={modalStyles.loadingText}>Завантаження...</Text>
            </View>
          ) : data.length === 0 ? (
            <Text style={modalStyles.noData}>Немає транзакцій за цей період</Text>
          ) : (
            // Контейнер для графіків
            <ScrollView style={modalStyles.chartContainer}>
              
              <Text style={modalStyles.chartSubtitle}>Чистий баланс по категоріях</Text>
              <VictoryChart 
                domainPadding={20}
                height={350}
                padding={{ top: 20, bottom: 80, left: 50, right: 20 }}
              >
                <VictoryAxis
                  style={{ 
                    tickLabels: { fontSize: 10, angle: -45, verticalAnchor: 'middle', textAnchor: 'end' } 
                  }}
                />
                <VictoryAxis dependentAxis style={{ grid: { stroke: "#EDEDED" } }} />
                
                <VictoryBar
                  data={data}
                  x="category"
                  y="amount"
                  style={{
                    data: { 
                        // Якщо amount < 0 (перевага витрат) - червоний, інакше (перевага доходів) - зелений
                        fill: d => d.datum.amount < 0 ? theme.colors.error : theme.colors.success, 
                        width: 20 
                    }
                  }}
                />
              </VictoryChart>

              {pieData.length > 0 && (
                <View style={{ marginTop: 20, alignItems: 'center' }}>
                    <Text style={modalStyles.chartSubtitle}>Розподіл витрат</Text>
                    <VictoryPie
                      data={pieData}
                      colorScale={[
                          '#FF6B6B', '#FFE66D', '#4ECDC4', '#A8DADC', '#1D3557', 
                          '#E63946', '#F1FAEE', '#A8DADC', '#457B9D', '#1D3557'
                      ]}
                      labels={({ datum }) => `${datum.x}\n${datum.y.toFixed(2)} грн`}
                      style={{ 
                        labels: { fontSize: 14, fill: theme.colors.text, fontWeight: '500' },
                        data: { stroke: theme.colors.surface, strokeWidth: 3 }
                      }}
                      innerRadius={50}
                      labelRadius={100}
                    />
                </View>
              )}
            </ScrollView>
          )}

          <TouchableOpacity style={modalStyles.closeButton} onPress={onClose}>
            <Text style={modalStyles.closeText}>Закрити</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// =========================================================================
// ОСНОВНИЙ КОМПОНЕНТ (ProfileScreen)
// =========================================================================

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuthStore();
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);

  // ЛОГІКА ВИХОДУ З АККАУНТУ
  const handleLogout = () => {
    Alert.alert(
      'Вихід з акаунту',
      'Ви дійсно хочете вийти?',
      [
        { text: 'Ні', style: 'cancel', onPress: () => console.log('[Logout] Скасовано.') },
        {
          text: 'Так',
          style: 'destructive',
          onPress: () => {
            console.log('[Logout] Підтверджено. Викликаємо logout()');
            logout(); 
            // Використовуйте navigation.replace, щоб скинути стек навігації та запобігти поверненню на цей екран
            navigation.replace('Welcome');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      
      {/* КОНТЕЙНЕР ІКОНКИ LOGOUT (Виправлено для коректного натискання) */}
      <View style={styles.logoutContainer}>
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={() => {
              console.log('[Logout] КНОПКА НАТИСНЕНА! Викликаємо handleLogout.');
              handleLogout();
          }}
        >
          <Ionicons name="log-out-outline" size={32} color={theme.colors.primaryDark} />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Особистий кабінет</Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Ім'я</Text>
        <Text style={styles.infoValue}>{user?.name || 'Не вказано'}</Text>

        <Text style={styles.infoLabel}>Email</Text>
        <Text style={styles.infoValue}>{user?.email || 'Не вказано'}</Text>

        <Text style={styles.infoLabel}>Дата народження</Text>
        <Text style={styles.infoValue}>
          {user?.birthDate ? new Date(user.birthDate).toLocaleDateString('uk-UA') : 'Не вказано'}
        </Text>
      </View>

      <TouchableOpacity style={styles.syncButton} onPress={() => Alert.alert('Monobank', 'Синхронізація в розробці')}>
        <Ionicons name="sync-outline" size={24} color="#FFF" style={styles.buttonIcon} />
        <Text style={styles.syncText}>Синхронізувати з Monobank</Text>
      </TouchableOpacity>

      {/* Кнопка "Повні звіти" */}
      <TouchableOpacity 
        style={styles.reportButton} 
        onPress={() => {
            console.log('[Reports] Натиснуто: Відкрити модалку.');
            setIsReportModalVisible(true);
        }}
      >
        <Ionicons name="bar-chart-outline" size={24} color="#FFF" style={styles.buttonIcon} />
        <Text style={styles.reportText}>Повні звіти</Text>
      </TouchableOpacity>

      {/* ВБУДОВАНА МОДАЛКА ЗІ ЗВІТАМИ */}
      <ReportContent
        isVisible={isReportModalVisible}
        onClose={() => {
            console.log('[Reports] Закриття модалки.');
            setIsReportModalVisible(false);
        }}
      />
    </View>
  );
}

// =========================================================================
// СТИЛІ
// =========================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 30,
    alignItems: 'center',
  },
  // ВИПРАВЛЕНИЙ КОНТЕЙНЕР ДЛЯ LOGOUT
  logoutContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 999, // Високий zIndex для гарантії натискання
    padding: 10,
  },
  logoutButton: {
    padding: 10, // Збільшує зону натискання
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginTop: 80,
    marginBottom: 40,
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    width: '100%',
    padding: 25,
    borderRadius: theme.borderRadius,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 40,
  },
  infoLabel: {
    fontSize: 16,
    color: theme.colors.textLight,
    marginBottom: 8,
  },
  infoValue: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 20,
  },
  syncButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: theme.borderRadius,
    width: '90%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  reportButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primaryDark,
    padding: 18,
    borderRadius: theme.borderRadius,
    width: '90%',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonIcon: {
    marginRight: 12,
  },
  syncText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  reportText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});

const modalStyles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.7)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modal: {
      backgroundColor: theme.colors.surface,
      width: '90%',
      maxHeight: '90%',
      borderRadius: theme.borderRadius * 2,
      padding: 20,
      alignItems: 'center',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: theme.colors.primaryDark,
      marginBottom: 20,
    },
    typeSelector: {
      flexDirection: 'row',
      marginBottom: 20,
      justifyContent: 'space-around',
      width: '100%',
      paddingHorizontal: 10,
    },
    typeButton: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: theme.borderRadius,
      backgroundColor: '#f0f0f0',
      minWidth: 70,
      alignItems: 'center',
    },
    active: {
      backgroundColor: theme.colors.primary,
    },
    typeText: {
      color: theme.colors.text,
      fontWeight: '600',
      fontSize: 14,
    },
    activeText: {
      color: '#FFF',
    },
    chartContainer: {
      width: '100%',
      marginBottom: 20,
      flexGrow: 1,
    },
    chartSubtitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginTop: 15,
        textAlign: 'center',
    },
    loadingContainer: {
        marginTop: 50,
        marginBottom: 50,
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 18,
        color: theme.colors.textLight,
        marginTop: 10,
    },
    noData: {
      fontSize: 18,
      color: theme.colors.textLight,
      marginTop: 50,
      marginBottom: 50,
    },
    closeButton: {
      backgroundColor: theme.colors.primaryDark,
      padding: 16,
      borderRadius: theme.borderRadius,
      width: '100%',
      alignItems: 'center',
      marginTop: 10,
    },
    closeText: {
      color: '#FFF',
      fontSize: 18,
      fontWeight: '600',
    },
});