import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from "react-native";
import CardPopupContainer, { CardPopupRef } from "./CardPopupContainer";

interface Props {
  visible: boolean;
  onClose: () => void;
  setEndTime: React.Dispatch<React.SetStateAction<Date | null>>;
  setIsSharing: React.Dispatch<React.SetStateAction<boolean>>;
  isSharing: boolean;
  endTime: Date | null;
}

export default function LocationSharing({
  visible,
  onClose,
  setEndTime,
  setIsSharing,
  isSharing,
  endTime,
}: Props) {
  const popupRef = useRef<CardPopupRef>(null);

  const [audience, setAudience] = useState<"everyone" | "link">("everyone");
  const [duration, setDuration] = useState<number>(60);

  const timerRef = useRef<number | null>(null);

  const startSharing = () => {
    if (duration > 0) {
      const now = new Date();
      const end = new Date(now.getTime() + duration * 60000);
      setEndTime(end);

      // Stop sharing automatically after duration
      timerRef.current = setTimeout(() => {
        stopSharing();
      }, duration * 60000);
    } else {
      setEndTime(null); // Until off
    }

    setIsSharing(true);
    popupRef.current?.close();
  };

  const stopSharing = () => {
    setIsSharing(false);
    setEndTime(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const minStr = minutes < 10 ? `0${minutes}` : minutes;
    return `${hours}:${minStr} ${ampm}`;
  };

  return (
    <CardPopupContainer
      ref={popupRef}
      visible={visible}
      onClose={onClose}
      height={450}
    >
      <View style={styles.container}>
        <View style={{ flex: 1 }}>
          <Text style={styles.header}>Share location</Text>

          {isSharing ? (
            <>
              <Text style={[styles.subHeader, { marginTop: 24 }]}>
                {`Sharing ${
                  endTime ? `until ${formatTime(endTime)}` : "indefinitely"
                }`}
              </Text>
            </>
          ) : (
            <>
              {/* Audience Selector */}
              <Text style={styles.subHeader}>Visibility</Text>
              <View style={styles.segmentRow}>
                <TouchableOpacity
                  style={[
                    styles.segment,
                    audience === "everyone" && styles.segmentActive,
                  ]}
                  onPress={() => setAudience("everyone")}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      audience === "everyone" && styles.segmentTextActive,
                    ]}
                  >
                    Everyone
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.segment, styles.segmentDisabled]}
                  disabled
                >
                  <Text style={[styles.segmentText, { opacity: 0.4 }]}>
                    Only with link
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Duration Selector */}
              <Text style={[styles.subHeader, { marginTop: 24 }]}>
                Duration
              </Text>
              <View style={styles.chipRow}>
                {[
                  { label: "15 min", value: 15 },
                  { label: "1 hr", value: 60 },
                  { label: "8 hr", value: 480 },
                  { label: "Until off", value: -1 },
                ].map((item) => (
                  <AnimatedChip
                    key={item.value}
                    label={item.label}
                    active={duration === item.value}
                    onPress={() => setDuration(item.value)}
                  />
                ))}
              </View>
            </>
          )}
        </View>

        <TouchableOpacity
          style={styles.updateButton}
          onPress={isSharing ? stopSharing : startSharing}
        >
          <Text style={styles.updateText}>
            {isSharing ? "Stop Sharing" : "Start Sharing"}
          </Text>
        </TouchableOpacity>
      </View>
    </CardPopupContainer>
  );
}

// AnimatedChip remains the same as before
const AnimatedChip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => {
  const radius = useRef(new Animated.Value(active ? 18 : 60)).current;
  const bg = useRef(new Animated.Value(active ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(radius, {
      toValue: active ? 18 : 60,
      useNativeDriver: false,
    }).start();

    Animated.timing(bg, {
      toValue: active ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [active]);

  const backgroundColor = bg.interpolate({
    inputRange: [0, 1],
    outputRange: ["#f3f4f6", "#4a4b83ff"],
  });

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
      <Animated.View
        style={[
          styles.chip,
          {
            borderRadius: radius,
            backgroundColor,
          },
        ]}
      >
        <Text style={[styles.chipText, { color: active ? "#fff" : "#444" }]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    alignSelf: "center",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 24,
  },
  subHeader: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 12,
    color: "#555",
  },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    borderRadius: 40,
    padding: 5,
    overflow: "hidden",
  },
  segment: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  segmentActive: {
    backgroundColor: "#4a4b83ff",
    borderRadius: 340,
  },
  segmentDisabled: {},
  segmentText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#444",
  },
  segmentTextActive: {
    color: "#fff",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  chip: {
    paddingVertical: 18,
    paddingHorizontal: 22,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "500",
  },
  updateButton: {
    backgroundColor: "#6366f1",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  updateText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
