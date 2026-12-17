import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

export function AnimatedSplash({ ready, onFinish }) {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const counterRotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.92)).current;
  const fadeOutAnim = useRef(new Animated.Value(1)).current;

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
    }, 900);
    return () => clearTimeout(timer);
  }, [ready, fadeOutAnim, onFinish]);

  const deg1 = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const deg2 = counterRotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '-315deg'] });

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeOutAnim }]}>
      <View style={styles.patternBox}>
        {/* Outer rotating 8-pointed Islamic Rub el Hizb geometric lattice */}
        <Animated.View
          style={[
            styles.geoSquareOuter,
            { transform: [{ rotate: deg1 }, { scale: pulseAnim }] },
          ]}
        />
        <Animated.View
          style={[
            styles.geoSquareOuter,
            { transform: [{ rotate: deg2 }, { scale: pulseAnim }] },
          ]}
        />
        <View style={styles.geoInnerCircle}>
          <Text style={styles.calligraphyAr}>الشيخ أبو نبراس</Text>
        </View>
      </View>

      <Text style={styles.titleAm}>ሸይኽ አቡ ኒብራስ ሙስጦፋ</Text>
      <Text style={styles.subtitle}>የኪታብ እና የደርስ ስብስብ</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    backgroundColor: '#07241D',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  patternBox: {
    width: 176,
    height: 176,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  geoSquareOuter: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderWidth: 2,
    borderColor: '#C9A227',
    borderRadius: 12,
    backgroundColor: 'rgba(201, 162, 39, 0.06)',
  },
  geoInnerCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1.5,
    borderColor: '#C9A227',
    backgroundColor: '#0B5D4B',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  calligraphyAr: {
    color: '#FBF7EC',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  titleAm: {
    color: '#FBF7EC',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: '#C9A227',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
});
