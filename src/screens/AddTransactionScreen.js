import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import theme from '../constants/theme';

export default function AddTransactionScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Додати транзакцію</Text>
      <Text style={styles.text}>Тут буде форма з полями: назва, сума, категорія, дата</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: 20,
  },
  text: {
    fontSize: 18,
    color: theme.colors.textLight,
    textAlign: 'center',
  },
});