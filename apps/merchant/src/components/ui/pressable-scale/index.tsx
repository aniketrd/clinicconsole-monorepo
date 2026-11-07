import React, { useState } from 'react';
import { Pressable, type GestureResponderEvent, type Insets } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

const AnimatedPressable = withUniwind(Animated.createAnimatedComponent(Pressable));

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

// Brings visually small controls (chips, small buttons, avatar, steppers)
// up to the 44pt touch target without growing them.
const HIT_SLOP: Insets = { top: 6, bottom: 6, left: 6, right: 6 };

type PressableScaleProps = Omit<React.ComponentProps<typeof Pressable>, 'style'> & {
  className?: string;
  // .98 for full-width cards, .97 for everything else (DESIGN.md section 7).
  pressedScale?: number;
  style?: React.ComponentProps<typeof Animated.View>['style'];
};

// Press feedback for every button-like control: a CSS transition, 60ms in and
// 160ms out on the strong ease-out. Pressed in shows at once; reduce motion
// keeps the control still.
const PressableScale = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  PressableScaleProps
>(function PressableScale(
  { pressedScale = 0.97, onPressIn, onPressOut, style, ...props },
  ref
) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  const scale = pressed && !reducedMotion ? pressedScale : 1;

  return (
    <AnimatedPressable
      ref={ref}
      pressRetentionOffset={16}
      onPressIn={(event: GestureResponderEvent) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      style={[
        style,
        {
          transform: [{ scale }],
          transitionProperty: 'transform',
          transitionDuration: pressed ? 60 : 160,
          transitionTimingFunction: EASE_OUT,
        },
      ]}
      {...props}
    />
  );
});

export { HIT_SLOP, PressableScale };
