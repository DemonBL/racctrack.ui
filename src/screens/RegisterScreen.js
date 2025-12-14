import React, { useState, useEffect } from 'react'; 
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Modal } from 'react-native'; 
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Ionicons } from '@expo/vector-icons';
// ВИДАЛЯЄМО ІМПОРТ DateTimePicker
import api from '../services/api';
import useAuthStore from '../store/authStore';
import theme from '../constants/theme';

// =========================================================================
// ФУНКЦІЯ ФОРМАТУВАННЯ ДАТИ (YYYY-MM-DD)
// =========================================================================
const formatDate = (date) => {
    if (!date) return '';
    if (typeof date === 'string') {
        date = new Date(date);
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// =========================================================================
// 🆕 КАСТОМНИЙ КОМПОНЕНТ МОДАЛКИ З ПОЛЯМИ ВВОДУ
// =========================================================================
const CustomDatePickerModal = ({ isVisible, initialDate, onClose, onConfirm }) => {
    const [day, setDay] = useState('');
    const [month, setMonth] = useState('');
    const [year, setYear] = useState('');
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isVisible) {
            setError(null);
            if (initialDate && initialDate.length === 10) {
                const parts = initialDate.split('-'); // YYYY-MM-DD
                setYear(parts[0]);
                setMonth(parts[1]);
                setDay(parts[2]);
            } else {
                setDay(''); setMonth(''); setYear('');
            }
        }
    }, [isVisible, initialDate]);

    const handleConfirm = () => {
        setError(null);
        const dayInt = parseInt(day, 10);
        const monthInt = parseInt(month, 10);
        const yearInt = parseInt(year, 10);

        if (isNaN(dayInt) || isNaN(monthInt) || isNaN(yearInt) || 
            day.length !== 2 || month.length !== 2 || year.length !== 4) 
        {
            setError('Введіть дату у форматі ДД/ММ/РРРР');
            return;
        }

        const dateString = `${yearInt}-${monthInt}-${dayInt}`;
        const dateObj = new Date(dateString);
        
        // Валідація: 1) чи це справжня дата, 2) чи не в майбутньому, 3) чи рік відповідає введеному
        if (isNaN(dateObj) || dateObj.getDate() !== dayInt || dateObj.getMonth() !== monthInt - 1 || dateObj.getFullYear() !== yearInt) {
            setError('Некоректна дата (наприклад, 30 лютого)');
            return;
        }

        if (dateObj > new Date()) {
            setError('Дата народження не може бути у майбутньому');
            return;
        }

        onConfirm(dateObj); 
        onClose();
    };

    const handleCancel = () => {
        setError(null);
        onClose();
    };

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={isVisible}
            onRequestClose={handleCancel}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.dateModalContent}>
                    <Text style={styles.modalTitle}>Введіть дату народження</Text>
                    
                    {/* Поля вводу Day/Month/Year */}
                    <View style={styles.dateInputFields}>
                        <TextInput
                            style={[styles.dateInputField, { flex: 1.2 }, error && styles.inputError]}
                            placeholder="ДД"
                            keyboardType="numeric"
                            maxLength={2}
                            value={day}
                            onChangeText={setDay}
                        />
                        <Text style={styles.dateSeparator}>/</Text>
                        <TextInput
                            style={[styles.dateInputField, { flex: 1.2 }, error && styles.inputError]}
                            placeholder="ММ"
                            keyboardType="numeric"
                            maxLength={2}
                            value={month}
                            onChangeText={setMonth}
                        />
                        <Text style={styles.dateSeparator}>/</Text>
                        <TextInput
                            style={[styles.dateInputField, { flex: 2.2 }, error && styles.inputError]}
                            placeholder="РРРР"
                            keyboardType="numeric"
                            maxLength={4}
                            value={year}
                            onChangeText={setYear}
                        />
                    </View>

                    {error && <Text style={[styles.error, styles.modalErrorText]}>{error}</Text>}

                    {/* Кнопки підтвердження */}
                    <View style={styles.modalButtons}>
                        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
                            <Text style={styles.cancelText}>Скасувати</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveButton} onPress={handleConfirm}>
                            <Text style={styles.saveText}>Підтвердити</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};


// =========================================================================
// СХЕМА ВАЛІДАЦІЇ
// =========================================================================

const schema = yup.object({
  name: yup.string().min(2, 'Ім\'я занадто коротке').required('Ім\'я обов\'язкове'),
  email: yup.string().email('Невірний email').required('Email обов\'язковий'),
  password: yup.string().min(6, 'Пароль мінімум 6 символів').required('Пароль обов\'язковий'),
  confirmPassword: yup.string().oneOf([yup.ref('password')], 'Паролі не співпадають').required('Підтвердіть пароль'),
  birthDate: yup.string().required('Дата народження обов\'язкова'), 
});


// =========================================================================
// ОСНОВНИЙ КОМПОНЕНТ РЕЄСТРАЦІЇ
// =========================================================================

export default function RegisterScreen({ navigation }) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [datePickerVisible, setDatePickerVisible] = useState(false); 

    const { control, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm({
        resolver: yupResolver(schema),
        defaultValues: {
            birthDate: '', 
            name: '', email: '', password: '', confirmPassword: ''
        }
    });

    const birthDateValue = watch('birthDate'); 

    const login = useAuthStore((state) => state.login);

    const onSubmit = async (data) => {
        try {
            const response = await api.post('/Auth/register', {
                name: data.name,
                email: data.email,
                password: data.password,
                birthDate: data.birthDate,
            });

            const { token } = response.data;
            login(token, { name: data.name, email: data.email });
            navigation.replace('Login');
        } catch (err) {
            Alert.alert('Помилка', err.response?.data || 'Не вдалося зареєструватися');
        }
    };

    const handleDateConfirm = (dateObj) => { 
        setValue('birthDate', formatDate(dateObj), { shouldValidate: true });
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <Text style={styles.title}>Реєстрація</Text>

            {/* Ім'я, Email */}
            <Controller control={control} name="name" render={({ field }) => (
                <TextInput style={styles.input} placeholder="Ім'я" value={field.value} onChangeText={field.onChange} />
            )} />
            {errors.name && <Text style={styles.error}>{errors.name.message}</Text>}

            <Controller control={control} name="email" render={({ field }) => (
                <TextInput style={styles.input} placeholder="Email" keyboardType="email-address" autoCapitalize="none" value={field.value} onChangeText={field.onChange} />
            )} />
            {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}

            {/* ПАРОЛЬ */}
            <Controller 
                control={control} 
                name="password" 
                render={({ field }) => (
                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.inputWithIcon} 
                            placeholder="Пароль" 
                            secureTextEntry={!showPassword} 
                            value={field.value} 
                            onChangeText={field.onChange} 
                        />
                        <TouchableOpacity
                            style={styles.toggleButton}
                            onPress={() => setShowPassword(!showPassword)}
                        >
                            <Ionicons
                                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                size={24}
                                color={theme.colors.textLight}
                            />
                        </TouchableOpacity>
                    </View>
                )} 
            />
            {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}

            {/* ПІДТВЕРДЖЕННЯ ПАРОЛЯ */}
            <Controller 
                control={control} 
                name="confirmPassword" 
                render={({ field }) => (
                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.inputWithIcon} 
                            placeholder="Підтвердіть пароль" 
                            secureTextEntry={!showConfirmPassword} 
                            value={field.value} 
                            onChangeText={field.onChange} 
                        />
                        <TouchableOpacity
                            style={styles.toggleButton}
                            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                            <Ionicons
                                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                                size={24}
                                color={theme.colors.textLight}
                            />
                        </TouchableOpacity>
                    </View>
                )} 
            />
            {errors.confirmPassword && <Text style={styles.error}>{errors.confirmPassword.message}</Text>}

            {/* <<<< КАСТОМНЕ ПОЛЕ ВИБОРУ ДАТИ >>>> */}
            <Controller 
                control={control} 
                name="birthDate" 
                render={({ field: { value } }) => (
                    <View style={styles.datePickerWrapper}>
                        <TouchableOpacity 
                            style={styles.dateInputTouchable} 
                            onPress={() => setDatePickerVisible(true)}
                        >
                            <Text 
                                style={[
                                    styles.dateText, 
                                    value ? { color: theme.colors.text } : { color: theme.colors.textLight }
                                ]}
                            >
                                {value || "Дата народження (YYYY-MM-DD)"}
                            </Text>
                            <Ionicons name="calendar-outline" size={24} color={theme.colors.textLight} style={styles.calendarIcon} />
                        </TouchableOpacity>
                        {errors.birthDate && <Text style={styles.error}>{errors.birthDate.message}</Text>}
                    </View>
                )} 
            />

            <TouchableOpacity
                style={[styles.button, isSubmitting && styles.disabled]}
                onPress={handleSubmit(onSubmit)}
                disabled={isSubmitting}
            >
                <Text style={styles.buttonText}>
                    {isSubmitting ? 'Реєстрація...' : 'Зареєструватися'}
                </Text>
            </TouchableOpacity>

            {/* ІНТЕГРАЦІЯ КАСТОМНОЇ МОДАЛКИ ВИБОРУ ДАТИ */}
            <CustomDatePickerModal
                isVisible={datePickerVisible}
                initialDate={birthDateValue}
                onClose={() => setDatePickerVisible(false)}
                onConfirm={handleDateConfirm}
            />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 30,
  },
  input: {
    width: '80%',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 8,
    color: theme.colors.text,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius,
    marginBottom: 8,
    position: 'relative',
  },
  inputWithIcon: {
    flex: 1,
    padding: 16,
    color: theme.colors.text,
    backgroundColor: 'transparent',
  },
  toggleButton: {
    padding: 12,
    position: 'absolute',
    right: 0,
  },
  // СТИЛІ ДЛЯ ВИБОРУ ДАТИ
  datePickerWrapper: {
    width: '80%',
    marginBottom: 8,
  },
  dateInputTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.borderRadius,
    marginBottom: 8,
    justifyContent: 'space-between', 
  },
  dateText: {
    fontSize: 16,
    flex: 1,
  },
  calendarIcon: {
    //
  },
  // СТИЛІ ДЛЯ МОДАЛЬНОГО ВІКНА ДАТИ
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  dateModalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius * 2,
    padding: 20,
    width: '85%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.primaryDark,
      marginBottom: 15,
  },
  // СТИЛІ ДЛЯ ПОЛІВ ДД/ММ/РРРР
  dateInputFields: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  dateInputField: {
    paddingVertical: 8, // Зменшено з 10
    paddingHorizontal: 5, 
    fontSize: 14, // Зменшено з 16
    backgroundColor: '#f0f0f0',
    borderRadius: theme.borderRadius,
    textAlign: 'center',
    color: theme.colors.text,
    marginHorizontal: 2, // Зменшено з 4
  },
  dateSeparator: {
    fontSize: 16, // Зменшено з 20
    color: theme.colors.textLight,
    marginHorizontal: 1, // Зменшено з 2
  },
  inputError: {
    borderColor: theme.colors.error,
    borderWidth: 1,
  },
  modalErrorText: {
    alignSelf: 'center',
    marginBottom: 10,
    marginTop: 0,
  },
  modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
      marginTop: 20,
  },
  cancelButton: {
      flex: 1,
      padding: 12,
      marginRight: 10,
      borderRadius: theme.borderRadius,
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
  // ІСНУЮЧІ СТИЛІ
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
});