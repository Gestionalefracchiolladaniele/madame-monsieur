import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { MNMTabBar } from '@/components/ui/MNMTabBar';
import { RoleProvider } from '@/features/role-provider/RoleProvider';

export default function TabsLayout() {
  return (
    <RoleProvider>
      <View style={{ flex: 1 }}>
        <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }} />
        <MNMTabBar />
      </View>
    </RoleProvider>
  );
}
