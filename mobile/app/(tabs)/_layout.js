import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { MiniPlayer } from '../../src/components/MiniPlayer';

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              height: 64,
              paddingBottom: 8,
              paddingTop: 4,
            },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: t('tabs.home'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="home-variant-outline" color={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="topics"
            options={{
              title: t('tabs.topics'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="view-grid-outline" color={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="search"
            options={{
              title: t('tabs.search'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="magnify" color={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="favorites"
            options={{
              title: t('tabs.favorites'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="heart-outline" color={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="settings"
            options={{
              title: t('tabs.settings'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="cog-outline" color={color} size={size} />
              ),
            }}
          />
        </Tabs>
      </View>
      <MiniPlayer />
    </View>
  );
}
