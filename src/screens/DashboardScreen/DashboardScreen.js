import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import api from '../../services/api';
import theme from '../../constants/theme';
//Далі не треба стирати 
let VictoryPie;

if (Platform.OS === 'web') {
  VictoryPie = require('victory').VictoryPie;
  console.log('🌐 Using victory (web)');
} else {
  VictoryPie = require('victory-native').VictoryPie;
  console.log('📱 Using victory-native (mobile)');
}


export default function DashboardScreen() {
  console.log('🔵 DashboardScreen render');

  const [balance, setBalance] = useState(0);
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    console.log('🟡 useEffect triggered');

    const fetchData = async () => {
      console.log('🟠 fetchData start');

      try {
        console.log('🟠 API request: GET /Transaction');
        const response = await api.get('/Transaction');

        console.log('🟢 API response status:', response?.status);
        console.log('🟢 API response data:', response?.data);

        if (!Array.isArray(response?.data)) {
          console.error('❌ response.data is NOT an array', response?.data);
          return;
        }

        const transactions = response.data;

        console.log('🟢 Transactions count:', transactions.length);

        const totalIncome = transactions
          .filter(t => {
            console.log('➡️ income check:', t);
            return t?.type === 'income';
          })
          .reduce((sum, t) => {
            console.log('➕ income add:', t?.amount);
            return sum + Number(t?.amount || 0);
          }, 0);

        const totalExpense = transactions
          .filter(t => {
            console.log('➡️ expense check:', t);
            return t?.type === 'expense';
          })
          .reduce((sum, t) => {
            console.log('➖ expense add:', t?.amount);
            return sum + Number(t?.amount || 0);
          }, 0);

        console.log('🟢 totalIncome:', totalIncome);
        console.log('🟢 totalExpense:', totalExpense);

        setIncome(totalIncome);
        setExpense(totalExpense);
        setBalance(totalIncome - totalExpense);

        const total = totalIncome + totalExpense;

const chart = total > 0 ? [
  {
    x: 'Дохід',
    y: (totalIncome / total) * 100,
    value: totalIncome,
    color: theme.colors.primary,
  },
  {
    x: 'Витрати',
    y: (totalExpense / total) * 100,
    value: totalExpense,
    color: theme.colors.error,
  },
] : [];


        console.log('🟢 chartData prepared:', chart);

        setChartData(chart);

      } catch (err) {
        console.error('🔥 Помилка завантаження даних', err?.message);
        console.error(err);
      }
    };

    fetchData();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Дашборд</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Поточний баланс</Text>
        <Text
          style={[
            styles.balanceAmount,
            { color: balance >= 0 ? theme.colors.primary : theme.colors.error }
          ]}
        >
          {Number(balance).toFixed(2)} грн
        </Text>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Дохід</Text>
          <Text style={[styles.summaryAmount, { color: theme.colors.primary }]}>
            {Number(income).toFixed(2)} грн
          </Text>
        </View>

        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Витрати</Text>
          <Text style={[styles.summaryAmount, { color: theme.colors.primaryDark }]}>
            {Number(expense).toFixed(2)} грн
          </Text>
        </View>
      </View>

      <Text style={styles.chartTitle}>Структура за місяць</Text>

      <View style={styles.chartContainer}>
        {chartData.length > 0 ? (
          <>
            {console.log('🟣 Rendering VictoryPie with data:', chartData)}
            <VictoryPie
  data={chartData}
  colorScale={chartData.map(d => d.color)}
  innerRadius={60}
  labels={() => null}
  width={420}
  height={320}
/>
<View style={styles.legend}>
  {chartData.map((item, index) => (
    <View key={index} style={styles.legendRow}>
      <View
        style={[
          styles.legendDot,
          { backgroundColor: item.color }
        ]}
      />
      <Text style={styles.legendText}>
        {item.x}
      </Text>
      <Text style={styles.legendValue}>
        {item.y.toFixed(0)}%
      </Text>
    </View>
  ))}
</View>

          </>
        ) : (
          <Text style={styles.noData}>Немає даних для графіка</Text>
        )}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    textAlign: 'center',
    marginVertical: 30,
  },

  balanceCard: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: 20,
    padding: 25,
    borderRadius: theme.borderRadius,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },

  balanceLabel: {
    fontSize: 18,
    color: theme.colors.textLight,
    marginBottom: 10,
  },

  balanceAmount: {
    fontSize: 40,
    fontWeight: 'bold',
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 30,
    paddingHorizontal: 20,
  },

  summaryItem: {
    alignItems: 'center',
  },

  summaryLabel: {
    fontSize: 16,
    color: theme.colors.textLight,
  },

  summaryAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },

  chartTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    textAlign: 'center',
    marginBottom: 20,
  },

  chartContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },

  /* ===== ЛЕГЕНДА (як у monobank) ===== */

  legend: {
    marginTop: 29,
    width: '85%',
  },

  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  legendText: {
    flex: 1,
    marginLeft: 14,
    fontSize: 20,
    color: theme.colors.primaryDark,
  },

  legendValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
  },

  noData: {
    fontSize: 18,
    color: theme.colors.textLight,
    marginTop: 20,
  },

  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: theme.colors.textLight,
  },
});
