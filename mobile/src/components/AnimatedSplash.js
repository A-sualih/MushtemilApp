import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getThemeColors } from '../theme/colors';
import { GeometricStar, OrnamentDivider } from './IslamicDecor';

const APP_LOGO = require('../../assets/icon.png');

export function AnimatedSplash({ ready, colorStyle = 'emerald', onFinish }) {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const counterRotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.95)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const textSlide = useRef(new Animated.Value(14)).current;
  const fadeOutAnim = useRef(new Animated.Value(1)).current;
  const colors = getThemeColors('dark', colorStyle);

  useEffect(() => {
    const spin1 = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const spin2 = Animated.loop(
      Animated.timing(counterRotateAnim, {
        toValue: 1,
        duration: 32000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    Animated.parallel([
      Animated.timing(textFade, {
        toValue: 1,
        duration: 600,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textSlide, {
        toValue: 0,
        duration: 600,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    spin1.start();
    spin2.start();
    pulse.start();

    return () => {
      spin1.stop();
      spin2.stop();
      pulse.stop();
    };
  }, [rotateAnim, counterRotateAnim, pulseAnim, textFade, textSlide]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      Animated.timing(fadeOutAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => onFinish?.());
    }, 120);
    return () => clearTimeout(timer);
  }, [ready, fadeOutAnim, onFinish]);

  const deg1 = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const deg2 = counterRotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeOutAnim }]}>
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.gradientFill}
      >
        {/* Subtle ambient corner geometric stars */}
        <GeometricStar
          size={180}
          color={colors.gold}
          opacity={0.07}
          strokeWidth={1.2}
          style={styles.cornerTopLeft}
        />
        <GeometricStar
          size={210}
          color={colors.gold}
          opacity={0.06}
          strokeWidth={1.2}
          style={styles.cornerBottomRight}
        />

        {/* Bismillah crown at top */}
        <Animated.Text
          style={[
            styles.bismillah,
            { color: colors.heroAccent, opacity: textFade },
          ]}
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </Animated.Text>

        {/* Central Rotating Islamic Mandala */}
        <View style={styles.patternBox}>
          <Animated.View
            style={[
              styles.outerHaloRing,
              {
                borderColor: `${colors.gold}30`,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.starLayer,
              { transform: [{ rotate: deg1 }, { scale: pulseAnim }] },
            ]}
          >
            <GeometricStar
              size={186}
              color={colors.gold}
              strokeWidth={1.4}
              fill="rgba(229, 195, 88, 0.04)"
              opacity={0.75}
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.starLayer,
              { transform: [{ rotate: deg2 }] },
            ]}
          >
            <GeometricStar
              size={146}
              color={colors.heroAccent}
              strokeWidth={1.2}
              opacity={0.5}
            />
          </Animated.View>

          <View
            style={[
              styles.geoInnerRing,
              { borderColor: `${colors.gold}90`, backgroundColor: colors.heroBg },
            ]}
          >
            <Image
              source={APP_LOGO}
              style={styles.logoImage}
              resizeMode="cover"
            />
          </View>
        </View>

        <Animated.View
          style={[
            styles.titleWrap,
            { opacity: textFade, transform: [{ translateY: textSlide }] },
          ]}
        >
          <Text style={styles.titleAm}>ሸይኽ አቡ ኒብራስ ሙስጦፋ</Text>
          <OrnamentDivider
            color={colors.heroAccent}
            style={{ width: 190, marginVertical: 12 }}
          />
          <Text style={[styles.subtitle, { color: colors.heroAccent }]}>
            የኪታብ እና የደርስ ስብስብ
          </Text>
          <Text style={styles.tagline}>MUSHTEMIL • OFFLINE ISLAMIC LIBRARY</Text>
        </Animated.View>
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
    padding: 28,
    overflow: 'hidden',
  },
  cornerTopLeft: {
    position: 'absolute',
    top: -40,
    left: -40,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: -55,
    right: -55,
  },
  bismillah: {
    fontFamily: 'Amiri_700Bold',
    fontSize: 20,
    lineHeight: 32,
    marginBottom: 24,
    letterSpacing: 0.3,
  },
  patternBox: {
    width: 224,
    height: 224,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  outerHaloRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
  },
  starLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  geoInnerRing: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 2,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 70,
  },
  geoCoreRing: {
    width: '100%',
    height: '100%',
    borderRadius: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  calligraphyAr: {
    color: '#FBF7EC',
    fontSize: 20,
    fontFamily: 'Amiri_700Bold',
    textAlign: 'center',
    lineHeight: 28,
  },
  titleWrap: {
    alignItems: 'center',
  },
  titleAm: {
    color: '#FBF7EC',
    fontSize: 23,
    fontFamily: 'NotoSansEthiopic_700Bold',
    textAlign: 'center',
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'NotoSansEthiopic_600SemiBold',
    textAlign: 'center',
  },
  tagline: {
    color: 'rgba(251, 247, 236, 0.52)',
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 1.6,
    marginTop: 14,
  },
});
