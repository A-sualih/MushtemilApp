import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getThemeColors } from '../theme/colors';

export function AnimatedSplash({ ready, colorStyle = 'emerald', onFinish }) {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const counterRotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.92)).current;
  const fadeOutAnim = useRef(new Animated.Value(1)).current;
  const colors = getThemeColors('dark', colorStyle);

  useEffect(() => {
    const spin1 = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const spin2 = Animated.loop(
      Animated.timing(counterRotateAnim, {
        toValue: 1,
        duration: 18000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.94,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    spin1.start();
    spin2.start();
    pulse.start();

    return () => {
      spin1.stop();
      spin2.stop();
      pulse.stop();
    };
  }, [rotateAnim, counterRotateAnim, pulseAnim]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      Animated.timing(fadeOutAnim, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => onFinish?.());
    }, 850);
    return () => clearTimeout(timer);
  }, [ready, fadeOutAnim, onFinish]);

  const deg1 = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const deg2 = counterRotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '-315deg'] });

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeOutAnim }]}>
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientFill}
      >
        <View style={styles.patternBox}>
          <Animated.View
            style={[
              styles.geoSquareOuter,
              {
                borderColor: colors.gold,
                transform: [{ rotate: deg1 }, { scale: pulseAnim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.geoSquareOuter,
              {
                borderColor: colors.gold,
                transform: [{ rotate: deg2 }, { scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.geoInnerCircle,
              { borderColor: colors.gold, backgroundColor: colors.heroBg },
            ]}
          >
            <Text style={styles.calligraphyAr}>الشيخ أبو نبراس</Text>
          </View>
        </View>

        <Text style={styles.titleAm}>ሸይኽ አቡ ኒብራስ ሙስጦፋ</Text>
        <Text style={[styles.subtitle, { color: colors.gold }]}>የኪታብ እና የደርስ ስብስብ</Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
  },
  gradientFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  patternBox: {
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  geoSquareOuter: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderWidth: 2,
    borderRadius: 16,
    backgroundColor: 'rgba(201, 162, 39, 0.08)',
  },
  geoInnerCircle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  calligraphyAr: {
    color: '#FBF7EC',
    fontSize: 19,
    fontFamily: 'Amiri_700Bold',
    textAlign: 'center',
    lineHeight: 28,
  },
  titleAm: {
    color: '#FBF7EC',
    fontSize: 22,
    fontFamily: 'NotoSansEthiopic_700Bold',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'NotoSansEthiopic_600SemiBold',
    marginTop: 6,
  },
});
