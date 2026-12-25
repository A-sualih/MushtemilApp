import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { MiniPlayer } from '../../src/components/MiniPlayer';

const TAB_ICONS = {
  index: { active: 'home-variant', inactive: 'home-variant-outline' },
  topics: { active: 'view-grid', inactive: 'view-grid-outline' },
  search: { active: 'magnify', inactive: 'magnify' },
  favorites: { active: 'heart', inactive: 'heart-outline' },
  settings: { active: 'tune-variant', inactive: 'tune-variant' },
};

function FloatingTabBar({ state, descriptors, navigation }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const colors = getThemeColors(theme, colorStyle);

  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrapper, { paddingBottom: bottomPadding }]}
    >
      <MiniPlayer />

      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: theme === 'dark' ? `${colors.gold}30` : colors.border,
            shadowColor: colors.shadow,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;
          const isFocused = state.index === index;
          const iconPair = TAB_ICONS[route.name] || {
            active: 'circle',
            inactive: 'circle-outline',
          };

          const onPress = () => {
            if (isFocused) return;
            if (navigation?.emit) {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (event?.defaultPrevented) return;
            }
            const targetPath = route.name === 'index' ? '/' : `/${route.name}`;
            if (navigation?.navigate) {
              navigation.navigate(route.name);
            } else {
              router.navigate(targetPath);
            }
          };

          const onLongPress = () => {
            navigation?.emit?.({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel || label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tabItem}
            >
              <View
                style={[
                  styles.iconPill,
                  isFocused && {
                    backgroundColor: colors.primarySoft,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={isFocused ? iconPair.active : iconPair.inactive}
                  size={21}
                  color={isFocused ? colors.primary : colors.textMuted}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? colors.primary : colors.textMuted,
                    fontFamily: isFocused
                      ? 'PlusJakartaSans_700Bold'
                      : 'PlusJakartaSans_600SemiBold',
                  },
                ]}
              >
                {label}
              </Text>
              {isFocused ? (
                <View style={[styles.activeDot, { backgroundColor: colors.gold }]} />
              ) : (
                <View style={styles.activeDotPlaceholder} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const colors = getThemeColors(theme, colorStyle);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
        <Tabs.Screen name="topics" options={{ title: t('tabs.topics') }} />
        <Tabs.Screen name="search" options={{ title: t('tabs.search') }} />
        <Tabs.Screen name="favorites" options={{ title: t('tabs.favorites') }} />
        <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 14,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 6,
    borderRadius: 26,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 14,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 10.5,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  activeDotPlaceholder: {
    width: 4,
    height: 4,
    marginTop: 2,
  },
});
