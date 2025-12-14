import React, { useState } from 'react'; // <<<< ІМПОРТУЄМО useState
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Ionicons } from '@expo/vector-icons'; // <<<< ІМПОРТУЄМО IONICONS
import api from '../services/api';
import useAuthStore from '../store/authStore';
import theme from '../constants/theme';

const schema = yup.object({
  email: yup.string().email('Невірний email').required('Email обов\'язковий'),
  password: yup.string().min(6, 'Пароль мінімум 6 символів').required('Пароль обов\'язковий'),
});

export default function LoginScreen({ navigation }) {
  // Стан для видимості пароля
  const [showPassword, setShowPassword] = useState(false); // <<<< НОВИЙ СТАН

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
  });

  const login = useAuthStore((state) => state.login);

  const onSubmit = async (data) => {
    try {
      const response = await api.post('/Auth/login', data);
      const { token } = response.data;
      login(token, { email: data.email });
    } catch (err) {
      Alert.alert('Помилка', err.response?.data || 'Не вдалося увійти');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <Text style={styles.title}>Увійти</Text>

      {/* Поле Email */}
      <Controller
        control={control}
        name="email"
        defaultValue=""
        render={({ field: { onChange, value } }) => (
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={theme.colors.textLight}
            value={value}
            onChangeText={onChange}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        )}
      />
      {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}

      {/* Поле Password з кнопкою показу/приховування */}
      <Controller
        control={control}
        name="password"
        defaultValue=""
        render={({ field: { onChange, value } }) => (
          <View style={styles.passwordContainer}> {/* <<<< ОБГОРТКА */}
            <TextInput
              style={styles.inputWithIcon} // <<<< ОНОВЛЕНИЙ СТИЛЬ
              placeholder="Пароль"
              placeholderTextColor={theme.colors.textLight}
              value={value}
              onChangeText={onChange}
              secureTextEntry={!showPassword} // <<<< ДИНАМІЧНЕ ЗНАЧЕННЯ
            />
            <TouchableOpacity
              style={styles.toggleButton} // <<<< КНОПКА-ІКОНКА
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'} // <<<< ДИНАМІЧНА ІКОНКА
                size={24}
                color={theme.colors.textLight}
              />
            </TouchableOpacity>
          </View>
        )}
      />
      {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}

      {/* Кнопка Увійти */}
      <TouchableOpacity
        style={[styles.button, isSubmitting && styles.disabled]}
        onPress={handleSubmit(onSubmit)}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>
          {isSubmitting ? 'Вхід...' : 'Увійти'}
        </Text>
      </TouchableOpacity>

      {/* Посилання на реєстрацію */}
      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>Немає акаунту? Зареєструватися</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing ? theme.spacing(3) : 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 40,
  },
  // НОВІ СТИЛІ ДЛЯ ПОЛЯ ПАРОЛЯ
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius,
    marginBottom: 8,
    position: 'relative', // Для позиціонування кнопки
  },
  inputWithIcon: {
    flex: 1,
    padding: 16,
    color: theme.colors.text,
    backgroundColor: 'transparent', // Фон уже на контейнері
  },
  toggleButton: {
    padding: 12,
    position: 'absolute',
    right: 0,
  },
  // ІСНУЮЧІ СТИЛІ
  input: {
    width: '80%',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 8,
    color: theme.colors.text,
  },
  error: {
    color: theme.colors.error,
    alignSelf: 'flex-start',
    marginLeft: '10%',
    marginBottom: 8,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: theme.borderRadius,
    marginTop: 20,
  },
  disabled: {
    backgroundColor: '#A0A0A0',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  link: {
    marginTop: 20,
    color: theme.colors.primaryDark,
    fontSize: 16,
  },
});