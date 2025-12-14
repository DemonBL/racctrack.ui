import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../store/authStore';
import api from '../services/api';
import theme from '../constants/theme';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get('/Auth/me');
        useAuthStore.getState().login(useAuthStore.getState().token, response.data);
      } catch (err) {
        console.log('Не вдалося завантажити дані користувача');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      setLoading(false);
    } else {
      fetchUser();
    }
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Вихід з акаунту',
      'Ви дійсно хочете вийти?',
      [
        { text: 'Ні', style: 'cancel' },
        {
          text: 'Так',
          style: 'destructive',
          onPress: () => {
            logout();
            navigation.replace('Welcome');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Завантаження профілю...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Іконка Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={32} color={theme.colors.primaryDark} />
      </TouchableOpacity>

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

      <TouchableOpacity style={styles.syncButton}>
        <Ionicons name="sync-outline" size={24} color="#FFF" style={styles.buttonIcon} />
        <Text style={styles.syncText}>Синхронізувати з Monobank</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reportButton}>
        <Ionicons name="bar-chart-outline" size={24} color="#FFF" style={styles.buttonIcon} />
        <Text style={styles.reportText}>Повні звіти</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 30,
    alignItems: 'center',
  },
  logoutButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    padding: 10,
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
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: theme.colors.textLight,
  },
});