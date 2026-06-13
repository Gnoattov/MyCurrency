import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator({ route }) {
  const params = route.params ?? {};

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="HomeTab" component={HomeScreen} initialParams={params} />
      <Tab.Screen name="PerfilTab" component={ProfileScreen} initialParams={params} />
    </Tab.Navigator>
  );
}