import React, { useEffect, useRef } from "react";
import { StyleSheet, TouchableOpacity, View, Animated, Easing } from "react-native";
import { SimpleLineIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";

interface Props {
  onClick: () => void;
  isSharing?: boolean;
  endTime?: Date | null;
}

const SIZE = 70; // button diameter
const STROKE_WIDTH = 6; // circular progress width
const RADIUS = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const LocationSharingBtn = ({ onClick, isSharing = false, endTime = null }: Props) => {
  const progress = useRef(new Animated.Value(1)).current; // full circle initially
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!isSharing || !endTime) {
      progress.setValue(1);
      animationRef.current?.stop();
      return;
    }

    const now = new Date();
    const remainingMs = endTime.getTime() - now.getTime();
    if (remainingMs <= 0) {
      progress.setValue(0);
      return;
    }

    animationRef.current = Animated.timing(progress, {
      toValue: 0,
      duration: remainingMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    animationRef.current.start();

    return () => animationRef.current?.stop();
  }, [isSharing, endTime]);

  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0], // starts full, decreases
  });

  return (
    <View style={styles.container}>
      {isSharing && (
        <Svg
          width={SIZE + STROKE_WIDTH}
          height={SIZE + STROKE_WIDTH}
          style={styles.svg}
        >
          {/* Background circle */}
          <Circle
            cx={(SIZE + STROKE_WIDTH) / 2}
            cy={(SIZE + STROKE_WIDTH) / 2}
            r={RADIUS}
            stroke="#e5e7eb"
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />
          {/* Animated progress circle */}
          <AnimatedCircle
            cx={(SIZE + STROKE_WIDTH) / 2}
            cy={(SIZE + STROKE_WIDTH) / 2}
            r={RADIUS}
            stroke="#6366f1"
            strokeWidth={STROKE_WIDTH}
            fill="none"
            strokeDasharray={`${CIRCUMFERENCE}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </Svg>
      )}

      <TouchableOpacity style={styles.button} onPress={onClick}>
        <SimpleLineIcons name="location-pin" size={30} color="black" />
      </TouchableOpacity>
    </View>
  );
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default LocationSharingBtn;

const styles = StyleSheet.create({
  container: {
    width: SIZE + STROKE_WIDTH,
    height: SIZE + STROKE_WIDTH,
    justifyContent: "center",
    alignItems: "center",
  },
  svg: {
    position: "absolute",
    transform: [{ rotate: "-90deg" }], // start from top
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2, // above SVG
  },
});
