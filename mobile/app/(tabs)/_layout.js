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
  const colorStyle = useAppStore((s) => s.colorStyle);
  const colors = getThemeColors(theme, colorStyle);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarLabelStyle: {
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 11,
            },
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              height: 68,
              paddingBottom: 10,
              paddingTop: 6,
              shadowColor: colors.shadow,
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.06,
              shadowRadius: 12,
              elevation: 8,
            },
            headerStyle: {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
            headerTitleStyle: {
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 18,
              color: colors.text,
            },
            headerTintColor: colors.text,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: t('tabs.home'),
              tabBarIcon: ({ color, size, focused }) => (
                <MaterialCommunityIcons
                  name={focused ? 'home-variant' : 'home-variant-outline'}
                  color={color}
                  size={size + 1}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="topics"
            options={{
              title: t('tabs.topics'),
              tabBarIcon: ({ color, size, focused }) => (
                <MaterialCommunityIcons
                  name={focused ? 'view-grid' : 'view-grid-outline'}
                  color={color}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="search"
            options={{
              title: t('tabs.search'),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="magnify" color={color} size={size + 1} />
              ),
            }}
          />
          <Tabs.Screen
            name="favorites"
            options={{
              title: t('tabs.favorites'),
              tabBarIcon: ({ color, size, focused }) => (
                <MaterialCommunityIcons
                  name={focused ? 'heart' : 'heart-outline'}
                  color={color}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="settings"
            options={{
              title: t('tabs.settings'),
              tabBarIcon: ({ color, size, focused }) => (
                <MaterialCommunityIcons
                  name={focused ? 'cog' : 'cog-outline'}
                  color={color}
                  size={size}
                />
              ),
            }}
          />
        </Tabs>
      </View>
      <MiniPlayer />
    </View>
  );
}
