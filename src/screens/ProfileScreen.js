import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
  Platform,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import useAuthStore from '../store/authStore';
import theme from '../constants/theme';
import api from '../services/api';
import monobankService from '../services/monobankService';

// =========================================================================
// ✅ WEB-safe Alert/Confirm (бо Alert з кнопками на web "не працює" як у мобілці)
// =========================================================================
const uiAlert = (title, message) => {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
};

const uiConfirm = (title, message, onYes) => {
  if (Platform.OS === 'web') {
    const ok = window.confirm(`${title}\n\n${message}`);
    if (ok) Promise.resolve(onYes?.());
    return;
  }

  Alert.alert(title, message, [
    { text: 'Ні', style: 'cancel' },
    { text: 'Так', style: 'destructive', onPress: () => Promise.resolve(onYes?.()) },
  ]);
};

// =========================================================================
// VICTORY
// =========================================================================
let VictoryPie;

if (Platform.OS === 'web') {
  try {
    const Victory = require('victory');
    VictoryPie = Victory.VictoryPie;
  } catch (e) {
    VictoryPie = () => null;
  }
} else {
  try {
    const VictoryNative = require('victory-native');
    VictoryPie = VictoryNative.VictoryPie;
  } catch (e) {
    VictoryPie = () => null;
  }
}

if (!VictoryPie) {
  VictoryPie = () => (
    <View style={{ height: 350 }}>
      <Text style={{ textAlign: 'center', color: theme.colors.error }}>
        Помилка завантаження графіків
      </Text>
    </View>
  );
}

// =========================================================================
// ReportContent (твій код як був — лишаю без змін по логіці)
// =========================================================================
const ReportContent = ({ isVisible, onClose }) => {
  const [reportType, setReportType] = useState('month');
  const [data, setData] = useState([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [loading, setLoading] = useState(true);

  const REPORT_TYPES = [
    { type: 'day', label: 'День' },
    { type: 'week', label: 'Тиждень' },
    { type: 'month', label: 'Місяць' },
    { type: 'year', label: 'Рік' },
  ];

  useEffect(() => {
    if (isVisible) fetchReportData(reportType);
  }, [isVisible, reportType]);

  const fetchReportData = async (currentReportType) => {
    setLoading(true);
    setData([]);
    setTotalIncome(0);
    setTotalExpense(0);

    try {
      const response = await api.get('/Transaction');
      const transactions = response.data || [];

      const now = new Date();
      let startDate;

      if (currentReportType === 'day') startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      else if (currentReportType === 'week') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      else if (currentReportType === 'month') startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      else startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

      const filtered = transactions.filter((t) => new Date(t.date) >= startDate);

      let incomeSum = 0;
      let expenseSum = 0;

      filtered.forEach((t) => {
        const amount = Number(t.amount || 0);
        const typeNormalized = String(t.type).toLowerCase().trim();
        if (typeNormalized === 'income') incomeSum += amount;
        else if (typeNormalized === 'expense') expenseSum += amount;
      });

      setTotalIncome(incomeSum);
      setTotalExpense(expenseSum);

      const total = incomeSum + expenseSum;
      let chartData = [];

      if (total > 0) {
        if (incomeSum > 0) chartData.push({ x: 'Дохід', y: (incomeSum / total) * 100, value: incomeSum, color: theme.colors.primary });
        if (expenseSum > 0) chartData.push({ x: 'Витрати', y: (expenseSum / total) * 100, value: expenseSum, color: theme.colors.error });
      }

      setData(chartData);
    } catch (err) {
      console.error('[Reports] ПОМИЛКА:', err);
      uiAlert('Помилка', 'Не вдалося завантажити звіт. Перевірте API та дані.');
    } finally {
      setLoading(false);
    }
  };

  const currentBalance = totalIncome - totalExpense;

  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.modal}>
          <Text style={modalStyles.title}>Повні звіти</Text>

          <View style={modalStyles.typeSelector}>
            {REPORT_TYPES.map((rt) => (
              <TouchableOpacity
                key={rt.type}
                style={[modalStyles.typeButton, reportType === rt.type && modalStyles.active]}
                onPress={() => setReportType(rt.type)}
              >
                <Text style={[modalStyles.typeText, reportType === rt.type && modalStyles.activeText]}>
                  {rt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={modalStyles.summaryCard}>
            <Text style={modalStyles.summaryLabel}>Чистий баланс за період:</Text>
            <Text style={[modalStyles.summaryValue, { color: currentBalance >= 0 ? theme.colors.primary : theme.colors.error }]}>
              {currentBalance.toFixed(2)} грн
            </Text>
          </View>

          {loading ? (
            <View style={modalStyles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={modalStyles.loadingText}>Завантаження...</Text>
            </View>
          ) : data.length === 0 ? (
            <Text style={modalStyles.noData}>Немає даних для відображення за цей період</Text>
          ) : (
            <ScrollView style={modalStyles.chartContainer}>
              <Text style={modalStyles.chartSubtitle}>Співвідношення Дохід/Витрати</Text>
              <View style={{ alignItems: 'center' }}>
                <VictoryPie
                  data={data}
                  colorScale={data.map((d) => d.color)}
                  innerRadius={60}
                  labels={() => null}
                  width={350}
                  height={350}
                />
              </View>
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
// ProfileScreen
// =========================================================================
export default function ProfileScreen({ navigation }) {
  const { user, token, logout } = useAuthStore();

  const [isReportModalVisible, setIsReportModalVisible] = useState(false);

  const [monoTokenInput, setMonoTokenInput] = useState('');
  const [monoConnectedAt, setMonoConnectedAt] = useState('');
  const [lastSyncUtc, setLastSyncUtc] = useState('');
  const [monoLoading, setMonoLoading] = useState(false);

  const prettyDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleString('uk-UA');
  };

  const refreshMonoStatus = async () => {
    console.log('[Profile] refreshMonoStatus()');
    try {
      const stored = await monobankService.getStoredToken();
      setMonoTokenInput(stored || '');

      const ls = await monobankService.getLastSyncUtc();
      setLastSyncUtc(ls || '');

      // Якщо токена немає локально — вважаємо відключеним
      if (!stored) {
        setMonoConnectedAt('');
        return;
      }

      // Перевіримо бек
      const status = await monobankService.checkStatus();
      setMonoConnectedAt(status?.connectedAt ? String(status.connectedAt) : '');
    } catch (e) {
      console.log('[Profile] refreshMonoStatus error:', e?.message);
      setMonoConnectedAt('');
    }
  };

  useEffect(() => {
    refreshMonoStatus();
    const unsub = navigation?.addListener?.('focus', refreshMonoStatus);
    return () => unsub && unsub();
  }, [navigation]);

  const handleLogout = () => {
    console.log('[Profile] handleLogout press');
    uiConfirm('Вихід', 'Ви дійсно хочете вийти?', async () => {
      try {
        console.log('[Profile] logout -> disconnect mono (best effort)');
        await monobankService.disconnect();
      } catch (e) {
        console.log('[Profile] disconnect on logout ignored:', e?.message);
      }

      console.log('[Profile] calling auth logout()');
      await logout();

      // чистимо UI
      setMonoTokenInput('');
      setMonoConnectedAt('');
      setLastSyncUtc('');

      console.log('[Profile] logout done');
    });
  };

  const handleMonoConnectAndSync = async () => {
    console.log('[Profile] handleMonoConnectAndSync press');
    if (!token) return uiAlert('Доступ заборонено', 'Потрібно увійти в акаунт.');

    const t = (monoTokenInput || '').trim();
    if (!t) return uiAlert('Monobank', 'Введіть токен Monobank.');

    setMonoLoading(true);
    try {
      await monobankService.connect(t);
      const res = await monobankService.syncNow({ reason: 'manual' });
      await refreshMonoStatus();

      uiAlert('Monobank', `Синхронізація ✅\nSynced: ${res?.synced ?? 0}\nSkipped: ${res?.skipped ?? 0}`);
    } catch (e) {
      uiAlert('Monobank', e?.message || 'Помилка');
    } finally {
      setMonoLoading(false);
    }
  };

  const handleMonoDisconnect = () => {
    console.log('[Profile] handleMonoDisconnect press');
    if (!token) return uiAlert('Доступ заборонено', 'Потрібно увійти в акаунт.');

    uiConfirm('Monobank', 'Відключити Monobank?', async () => {
      setMonoLoading(true);

      // миттєво в UI
      setMonoTokenInput('');
      setMonoConnectedAt('');
      setLastSyncUtc('');

      try {
        await monobankService.disconnect();
        await refreshMonoStatus();
        uiAlert('Monobank', 'Відключено ✅');
      } catch (e) {
        uiAlert('Monobank', e?.message || 'Відключено локально');
      } finally {
        setMonoLoading(false);
      }
    });
  };

  return (
    <View style={styles.root}>
      <View style={styles.logoutContainer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={32} color={theme.colors.primaryDark} />
        </TouchableOpacity>
      </View>

      {/* ✅ СКРОЛ */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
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

        <View style={styles.monoCard}>
          <Text style={styles.monoTitle}>Monobank</Text>

          <Text style={styles.monoLabel}>Токен</Text>
          <TextInput
            value={monoTokenInput}
            onChangeText={setMonoTokenInput}
            placeholder="Встав токен Monobank"
            placeholderTextColor={theme.colors.textLight}
            style={styles.monoInput}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />

          <View style={styles.monoStatusRow}>
            <Text style={styles.monoStatusLabel}>Підключено:</Text>
            <Text style={styles.monoStatusValue}>{monoConnectedAt ? 'Так' : 'Ні'}</Text>
          </View>

          <View style={styles.monoStatusRow}>
            <Text style={styles.monoStatusLabel}>Останній синх:</Text>
            <Text style={styles.monoStatusValue}>{prettyDate(lastSyncUtc)}</Text>
          </View>

          {monoLoading ? (
            <View style={{ marginTop: 12 }}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
            </View>
          ) : (
            <>
              <TouchableOpacity style={styles.syncButton} onPress={handleMonoConnectAndSync}>
                <Ionicons name="sync-outline" size={22} color="#FFF" style={styles.buttonIcon} />
                <Text style={styles.syncText}>Синхронізувати</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.disconnectButton} onPress={handleMonoDisconnect}>
                <Ionicons name="close-circle-outline" size={22} color="#FFF" style={styles.buttonIcon} />
                <Text style={styles.disconnectText}>Відключити</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <TouchableOpacity style={styles.reportButton} onPress={() => setIsReportModalVisible(true)}>
          <Ionicons name="bar-chart-outline" size={24} color="#FFF" style={styles.buttonIcon} />
          <Text style={styles.reportText}>Повні звіти</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      <ReportContent isVisible={isReportModalVisible} onClose={() => setIsReportModalVisible(false)} />
    </View>
  );
}

// =========================================================================
// styles
// =========================================================================
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: 30,
    alignItems: 'center',
    paddingTop: 90,
  },
  logoutContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 999,
  },
  logoutButton: {
    padding: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 20,
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    width: '100%',
    padding: 25,
    borderRadius: theme.borderRadius,
    marginBottom: 16,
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
    marginBottom: 18,
  },

  monoCard: {
    backgroundColor: theme.colors.surface,
    width: '100%',
    padding: 18,
    borderRadius: theme.borderRadius,
    marginBottom: 18,
  },
  monoTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    marginBottom: 10,
  },
  monoLabel: {
    fontSize: 14,
    color: theme.colors.textLight,
    marginBottom: 6,
  },
  monoInput: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: theme.borderRadius,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: theme.colors.text,
    backgroundColor: '#fafafa',
  },
  monoStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  monoStatusLabel: { color: theme.colors.textLight, fontSize: 14 },
  monoStatusValue: { color: theme.colors.text, fontSize: 14, fontWeight: '700' },

  syncButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    padding: 16,
    borderRadius: theme.borderRadius,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  disconnectButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.error,
    padding: 14,
    borderRadius: theme.borderRadius,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonIcon: { marginRight: 10 },
  syncText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  disconnectText: { color: '#FFF', fontSize: 15, fontWeight: '700' },

  reportButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primaryDark,
    padding: 18,
    borderRadius: theme.borderRadius,
    width: '90%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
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
  activeText: { color: '#FFF' },
  summaryCard: {
    backgroundColor: '#f8f8f8',
    padding: 20,
    borderRadius: theme.borderRadius,
    marginBottom: 20,
    width: '100%',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 16, color: theme.colors.textLight, marginBottom: 5 },
  summaryValue: { fontSize: 32, fontWeight: 'bold' },
  chartContainer: { width: '100%', flexGrow: 1 },
  chartSubtitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.primaryDark, marginTop: 15, textAlign: 'center' },
  loadingContainer: { marginTop: 50, marginBottom: 50, alignItems: 'center' },
  loadingText: { fontSize: 18, color: theme.colors.textLight, marginTop: 10 },
  noData: { fontSize: 18, color: theme.colors.textLight, marginTop: 50, marginBottom: 50 },
  closeButton: {
    backgroundColor: theme.colors.primaryDark,
    padding: 16,
    borderRadius: theme.borderRadius,
    width: '100%',
    alignItems: 'center',
    marginTop: 10,
  },
  closeText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
});
