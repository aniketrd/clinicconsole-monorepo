import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { useTokenColors } from '@/hooks/use-token-colors';

const StyledAnimatedView = withUniwind(Animated.View);

const TRACK_WIDTH = 54;
const THUMB = 26;
const INSET = 3;
const TRAVEL = TRACK_WIDTH - THUMB - INSET * 2;
// DESIGN.md section 7: toggles spring at stiffness 632, damping 50, with the
// thumb and the track colour driven from one value.
const TOGGLE_SPRING = { stiffness: 632, damping: 50 };

type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

// The 54x32 switch from the screen code: peach when on, switch-off when off.
// Drawn rather than native, because the platform switches can't take this
// size or colour on both iOS and Android.
function SwitchTrack({ value }: { value: boolean }) {
  const [on, off] = useTokenColors(['--color-primary', '--color-switch-off']);
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(reducedMotion ? (value ? 1 : 0) : withSpring(value ? 1 : 0, TOGGLE_SPRING));
  }, [progress, reducedMotion, value]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [off ?? '#968676', on ?? '#FFB27A']),
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.get() * TRAVEL }],
  }));

  return (
    <Animated.View
      style={[{ width: TRACK_WIDTH, height: 32, borderRadius: 999, padding: INSET }, trackStyle]}
    >
      <StyledAnimatedView
        className="rounded-full bg-card shadow-rest"
        style={[{ width: THUMB, height: THUMB }, thumbStyle]}
      />
    </Animated.View>
  );
}

function Switch({ value, onValueChange, disabled = false, accessibilityLabel }: SwitchProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => onValueChange(!value)}
      className={disabled ? 'opacity-40' : ''}
    >
      <SwitchTrack value={value} />
    </Pressable>
  );
}

type SwitchRowProps = SwitchProps & {
  label: string;
  helper?: string;
  // Before the label, e.g. the next patient's token stub on Checkout (17b, plan 30).
  leading?: React.ReactNode;
  className?: string;
};

// The whole row is the touch target. Sentence-case label; helper text only
// when it adds meaning.
function SwitchRow({
  label,
  helper,
  leading,
  value,
  onValueChange,
  disabled = false,
  className,
}: SwitchRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={helper}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      className={`min-h-11 flex-row items-center gap-3 ${disabled ? 'opacity-40' : ''} ${
        className ?? ''
      }`}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text variant="label">{label}</Text>
        {helper ? (
          <Text variant="caption" className="text-muted-foreground">
            {helper}
          </Text>
        ) : null}
      </View>
      <SwitchTrack value={value} />
    </Pressable>
  );
}

export { Switch, SwitchRow };
