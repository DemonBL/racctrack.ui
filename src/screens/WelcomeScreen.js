import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import theme from '../constants/theme';

export default function WelcomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>RaccTrack</Text>
      <Text style={styles.subtitle}>Особистий фінансовий трекер</Text>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.buttonText}>Увійти</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.button, styles.registerButton]} onPress={() => navigation.navigate('Register')}>
        <Text style={styles.buttonText}>Зареєструватися</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing(3),
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: theme.spacing(1),
  },
  subtitle: {
    fontSize: 20,
    color: theme.colors.textLight,
    marginBottom: theme.spacing(6),
    textAlign: 'center',
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(6),
    borderRadius: theme.borderRadius,
    width: '80%',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  registerButton: {
    backgroundColor: theme.colors.primaryDark,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
