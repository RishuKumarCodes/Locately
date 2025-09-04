import React, {
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  Animated,
  Modal,
  TouchableOpacity,
  View,
  StyleSheet,
  PanResponder,
  Platform,
} from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  height?: number;
  closeOnOverlayPress?: boolean;
};

export type CardPopupRef = {
  close: () => void;
};

function CardPopupContainerInner(
  {
    visible,
    onClose,
    children,
    height = 360,
    closeOnOverlayPress = true,
  }: Props,
  ref: React.Ref<CardPopupRef>
) {
  const translateY = useRef(new Animated.Value(height)).current;
  const isClosingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const closeThreshold = Math.min(140, height * 0.33);
  const moveThreshold = 3;

  // OPEN / CLOSE animator
  const animateOpen = () => {
    translateY.setValue(height);
    Animated.timing(translateY, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };
  const animateClose = (cb?: () => void) => {
    isClosingRef.current = true;
    Animated.timing(translateY, {
      toValue: height,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      isClosingRef.current = false;
      translateY.setValue(height);
      cb && cb();
    });
  };

  // expose `close()` to parent
  useImperativeHandle(ref, () => ({
    close: () => animateClose(onClose),
  }));

  useEffect(() => {
    isClosingRef.current = false;
    if (visible) animateOpen();
    else animateClose();
  }, [visible]);

  const getCurrentTranslate = () => {
    try {
      // @ts-ignore
      return translateY.__getValue?.() ?? 0;
    } catch {
      return 0;
    }
  };

  const createPanHandlers = (shouldCaptureStart: boolean = false) => ({
    onStartShouldSetPanResponder: () => shouldCaptureStart,
    onStartShouldSetPanResponderCapture: () => shouldCaptureStart,

    onMoveShouldSetPanResponder: (_, gs) =>
      gs.dy > moveThreshold && Math.abs(gs.dy) > Math.abs(gs.dx),
    onMoveShouldSetPanResponderCapture: (_, gs) =>
      gs.dy > moveThreshold && Math.abs(gs.dy) > Math.abs(gs.dx),

    onPanResponderGrant: () => {
      isDraggingRef.current = true;
      try {
        translateY.setOffset(getCurrentTranslate());
      } catch {
        translateY.setOffset(0);
      }
      translateY.setValue(0);
    },

    onPanResponderMove: (_, gs) => {
      const dy = Math.max(gs.dy, 0);
      translateY.setValue(dy);
    },

    onPanResponderRelease: (_, gs) => {
      isDraggingRef.current = false;
      translateY.flattenOffset();
      const dy = gs.dy;
      const vy = gs.vy ?? 0;

      if (dy > closeThreshold || vy > 1.2) {
        animateClose(onClose);
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 6,
          speed: 14,
        }).start();
      }
    },

    onPanResponderTerminate: () => {
      isDraggingRef.current = false;
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 6,
        speed: 14,
      }).start();
    },

    onShouldBlockNativeResponder: () => shouldCaptureStart,
  });

  const sheetPan = useRef(
    PanResponder.create(createPanHandlers(false))
  ).current;
  const handlePan = useRef(
    PanResponder.create(createPanHandlers(true))
  ).current;

  const onOverlayPress = () => {
    if (!closeOnOverlayPress || isDraggingRef.current || isClosingRef.current)
      return;
    animateClose(onClose);
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        animateClose(onClose);
      }}
    >
      <TouchableOpacity
        activeOpacity={1}
        style={styles.overlay}
        onPress={onOverlayPress}
      />

      <Animated.View
        {...sheetPan.panHandlers}
        style={[
          styles.sheet,
          {
            height,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.innerWrapper} collapsable={false}>
          <View {...handlePan.panHandlers} style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.content}>{children}</View>
        </View>
      </Animated.View>
    </Modal>
  );
}

export default forwardRef<CardPopupRef, Props>(CardPopupContainerInner);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -4 },
  },
  innerWrapper: {
    flex: 1,
  },
  handleWrap: {
    width: "100%",
    paddingVertical: 16,
    alignItems: "center",
    zIndex: 2,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 6,
    backgroundColor: "#3a3a3aff",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 20 : 12,
  },
});
