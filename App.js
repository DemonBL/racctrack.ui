import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

import DashboardScreen from './src/screens/DashboardScreen/DashboardScreen';
import CategoriesScreen from "./src/screens/CategoriesScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import TransactionsScreen from './src/screens/TransactionsScreen';

// Store
import useAuthStore from './src/store/authStore';

// Background mono scheduler
import { startMonobankScheduler, stopMonobankScheduler } from './src/services/monobankBackground';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  useEffect(() => {
    console.log('✅ MainTabs завантажено — користувач увійшов');
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName = 'help-outline';

          if (route.name === 'Dashboard') iconName = 'home-outline';
          else if (route.name === 'Transactions') iconName = 'swap-horizontal-outline';
          else if (route.name === 'Categories') iconName = 'pricetag-outline';
          else if (route.name === 'Profile') iconName = 'person-outline';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#91BAA4',
        tabBarInactiveTintColor: '#666',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const token = useAuthStore((state) => state.token);
  const init = useAuthStore((state) => state.init);

  useEffect(() => {
    console.log('App: стартуємо — завантажуємо токен');
    init();
  }, [init]);

  // Вмикаємо/вимикаємо фонову синхронізацію тільки коли є JWT
  useEffect(() => {
    if (token) {
      console.log('App: токен є — стартуємо monobank scheduler');
      startMonobankScheduler();
    } else {
      console.log('App: токена немає — стоп monobank scheduler');
      stopMonobankScheduler();
    }

    return () => {
      // на всяк випадок
      stopMonobankScheduler();
    };
  }, [token]);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {token ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
