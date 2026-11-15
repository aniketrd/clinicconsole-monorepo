'use client';

import {
  createDateTimePicker,
  DateTimePickerProvider,
  useDateTimePicker,
} from '@gluestack-ui/core/date-time-picker/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import {
  useStyleContext,
  withStyleContext,
} from '@gluestack-ui/utils/nativewind-utils';
import DateTimePickerNative from '@react-native-community/datetimepicker';
import { withUniwind } from 'uniwind';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, TextInput, View } from 'react-native';
import {
  dateTimePickerIconStyle,
  dateTimePickerInputStyle,
  dateTimePickerStyle,
  dateTimePickerTriggerStyle,
} from './styles';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { SheetTitle } from '@/components/ui/section-heading';

const SCOPE = 'DATE_TIME_PICKER';

export type DateTimePickerMode = 'date' | 'time' | 'datetime';

export interface DateTimePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  mode?: DateTimePickerMode;
  minimumDate?: Date;
  maximumDate?: Date;
  locale?: string;
  timeZoneOffsetInMinutes?: number;
  is24Hour?: boolean;
  disabled?: boolean;
  placeholder?: string;
  format?: string;
  display?: 'modal' | 'inline'; // iOS only: 'modal' shows picker in modal with backdrop, 'inline' shows picker directly
  // Our additions: step in minutes for time pickers (5 on session times), and the
  // title of the iOS sheet ("Start time"); falls back to "Select time"/"Select date".
  minuteInterval?: 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30;
  sheetTitle?: string;
  children?: React.ReactNode;
}

const DateTimePickerTriggerWrapper = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  React.ComponentProps<typeof Pressable>
>(function DateTimePickerTriggerWrapper({ ...props }, ref) {
  return <Pressable {...props} ref={ref} />;
});

const StyledTextInput = withUniwind(TextInput);

const StyledUIIcon = withUniwind(UIIcon);

const UIDateTimePicker = createDateTimePicker({
  Root: withStyleContext(View, SCOPE),
  Trigger: withStyleContext(DateTimePickerTriggerWrapper, SCOPE),
  Input: StyledTextInput,
  Icon: StyledUIIcon,
});



type IDateTimePickerProps = VariantProps<typeof dateTimePickerStyle> &
  DateTimePickerProps & { className?: string };

const DateTimePicker = React.forwardRef<
  React.ComponentRef<typeof UIDateTimePicker>,
  IDateTimePickerProps
>(function DateTimePicker(
  {
    className,
    value,
    onChange,
    mode = 'datetime',
    minimumDate,
    maximumDate,
    locale,
    timeZoneOffsetInMinutes,
    is24Hour,
    disabled,
    placeholder,
    format,
    display = 'modal', // Default to modal for iOS
    minuteInterval,
    sheetTitle,
    children,
    ...props
  },
  ref
) {
  const handleNativeChange = useCallback(
    (event: any, selectedDate?: Date) => {
      // The native picker handles its own close
      if (selectedDate) {
        onChange?.(selectedDate);
      }
    },
    [onChange]
  );

  // On iOS, use custom trigger + spinner in modal or inline
  if (Platform.OS === 'ios') {
    return (
      <DateTimePickerProvider
        value={value}
        onChange={onChange}
        mode={mode}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        locale={locale}
        timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
        is24Hour={is24Hour}
        disabled={disabled}
        placeholder={placeholder}
        format={format}
      >
        <UIDateTimePicker
          className={dateTimePickerStyle({ class: className })}
          ref={ref}
          {...props}
        >
          {children}
        </UIDateTimePicker>
        {/* iOS spinner picker shown in modal or inline based on display prop */}
        <IOSDateTimePicker
          value={value}
          mode={mode}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
          is24Hour={is24Hour}
          display={display}
          minuteInterval={minuteInterval}
          sheetTitle={sheetTitle}
          onChange={handleNativeChange}
        />
      </DateTimePickerProvider>
    );
  }

  return (
    <DateTimePickerProvider
      value={value}
      onChange={onChange}
      mode={mode}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      locale={locale}
      timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
      is24Hour={is24Hour}
      disabled={disabled}
      placeholder={placeholder}
      format={format}
    >
      <UIDateTimePicker
        className={dateTimePickerStyle({ class: className })}
        ref={ref}
        {...props}
      >
        {children}
      </UIDateTimePicker>
      {/* Native picker is rendered directly on Android */}
      <DateTimePickerNativeWrapper
        value={value}
        mode={mode}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
        is24Hour={is24Hour}
        onChange={handleNativeChange}
      />
    </DateTimePickerProvider>
  );
});

// Separate component to handle the native picker display (Android only)
function DateTimePickerNativeWrapper({
  value,
  mode,
  minimumDate,
  maximumDate,
  timeZoneOffsetInMinutes,
  is24Hour,
  onChange,
}: {
  value?: Date;
  mode: DateTimePickerMode;
  minimumDate?: Date;
  maximumDate?: Date;
  timeZoneOffsetInMinutes?: number;
  is24Hour?: boolean;
  onChange: (event: any, date?: Date) => void;
}) {
  const { isOpen, setIsOpen } = useDateTimePicker();

  const handleChange = useCallback(
    (event: any, selectedDate?: Date) => {
      setIsOpen(false);
      onChange(event, selectedDate);
    },
    [onChange, setIsOpen]
  );

  // Android doesn't support 'datetime' mode - use two-step picker
  if (mode === 'datetime') {
    return (
      <AndroidDateTimePicker
        value={value}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        is24Hour={is24Hour}
        isOpen={isOpen}
        onChange={onChange}
        setIsOpen={setIsOpen}
      />
    );
  }

  // Android: Use display="default" which opens system dialogs for date/time
  if (!isOpen) return null;

  return (
    <DateTimePickerNative
      key={`picker-${mode}`}
      value={value || new Date()}
      mode={mode}
      display="default"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
      is24Hour={is24Hour}
      onChange={handleChange}
    />
  );
}

// Android-specific datetime picker (uses two separate pickers)
function AndroidDateTimePicker({
  value,
  minimumDate,
  maximumDate,
  is24Hour,
  isOpen,
  onChange,
  setIsOpen,
}: {
  value?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  is24Hour?: boolean;
  isOpen: boolean;
  onChange: (event: any, date?: Date) => void;
  setIsOpen: (open: boolean) => void;
}) {
  const [step, setStep] = React.useState<'date' | 'time' | null>(null);
  const [tempDate, setTempDate] = React.useState<Date | undefined>(value);

  // Reset when the dialog opens or closes (during render, not in an effect).
  const [opened, setOpened] = React.useState(isOpen);
  if (isOpen !== opened) {
    setOpened(isOpen);
    setStep(isOpen ? 'date' : null);
    if (isOpen) setTempDate(value || new Date());
  }

  const handleDateChange = React.useCallback(
    (event: any, selectedDate?: Date) => {
      if (selectedDate) {
        setTempDate(selectedDate);
        setStep('time');
      } else {
        setIsOpen(false);
      }
    },
    [setIsOpen]
  );

  const handleTimeChange = React.useCallback(
    (event: any, selectedTime?: Date) => {
      setIsOpen(false);
      setStep(null);
      if (selectedTime && tempDate) {
        // Combine date and time
        const combinedDate = new Date(tempDate);
        combinedDate.setHours(selectedTime.getHours());
        combinedDate.setMinutes(selectedTime.getMinutes());
        onChange(event, combinedDate);
      } else if (selectedTime) {
        onChange(event, selectedTime);
      }
    },
    [tempDate, onChange, setIsOpen]
  );

  if (!isOpen || !step) return null;

  if (step === 'date') {
    return (
      <DateTimePickerNative
        key="android-date"
        value={tempDate || new Date()}
        mode="date"
        display="default"
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onChange={handleDateChange}
      />
    );
  }

  return (
    <DateTimePickerNative
      key="android-time"
      value={tempDate || new Date()}
      mode="time"
      display="default"
      is24Hour={is24Hour}
      onChange={handleTimeChange}
    />
  );
}

// iOS-specific picker with spinner in modal or inline
function IOSDateTimePicker({
  value,
  mode,
  minimumDate,
  maximumDate,
  timeZoneOffsetInMinutes,
  is24Hour,
  display,
  minuteInterval,
  sheetTitle,
  onChange,
}: {
  value?: Date;
  mode: DateTimePickerMode;
  minimumDate?: Date;
  maximumDate?: Date;
  timeZoneOffsetInMinutes?: number;
  is24Hour?: boolean;
  display: 'modal' | 'inline';
  minuteInterval?: DateTimePickerProps['minuteInterval'];
  sheetTitle?: string;
  onChange: (event: any, date?: Date) => void;
}) {
  const { t, i18n } = useTranslation();
  const { isOpen, setIsOpen } = useDateTimePicker();
  const [tempValue, setTempValue] = React.useState(value || new Date());
  const [opened, setOpened] = React.useState(isOpen);

  // Start from the current value each time the sheet opens.
  if (isOpen !== opened) {
    setOpened(isOpen);
    if (isOpen) setTempValue(value || new Date());
  }

  const picker = (
    <DateTimePickerNative
      value={tempValue}
      mode={mode}
      display="spinner"
      themeVariant="light"
      // iOS ignores is24Hour; a 24-hour locale gives 09:00, as the design shows.
      locale={is24Hour && mode === 'time' ? 'en-GB' : nativeLocale(i18n.language)}
      minuteInterval={minuteInterval}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
      is24Hour={is24Hour}
      onValueChange={(_event, date) => setTempValue(date)}
    />
  );

  // Inline mode: the spinner sits in the page and every turn is applied.
  if (display === 'inline') {
    if (!isOpen) return null;
    return (
      <View className="w-full">
        <DateTimePickerNative
          value={tempValue}
          mode={mode}
          display="spinner"
          themeVariant="light"
          locale={is24Hour && mode === 'time' ? 'en-GB' : nativeLocale(i18n.language)}
          minuteInterval={minuteInterval}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          timeZoneOffsetInMinutes={timeZoneOffsetInMinutes}
          is24Hour={is24Hour}
          onValueChange={(event, date) => {
            setTempValue(date);
            onChange(event, date);
          }}
        />
      </View>
    );
  }

  // Our sheet (as the language sheet): drag down or tap outside to cancel, Done applies.
  const title = sheetTitle ?? t(mode === 'date' ? 'common.selectDate' : 'common.selectTime');
  return (
    <Actionsheet isOpen={isOpen} onClose={() => setIsOpen(false)}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full gap-3 pb-4">
          <SheetTitle title={title} sheet={mode === 'time' ? 'time' : 'date'} />
          <View className="items-center">{picker}</View>
          <Button
            variant="primary"
            size="auth"
            onPress={() => {
              onChange({ type: 'set' }, tempValue);
              setIsOpen(false);
            }}
          >
            <ButtonText>{t('common.done')}</ButtonText>
          </Button>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}

type IDateTimePickerTriggerProps = VariantProps<
  typeof dateTimePickerTriggerStyle
> &
  React.ComponentProps<typeof UIDateTimePicker.Trigger> & {
    className?: string;
  };

const DateTimePickerTrigger = React.forwardRef<
  React.ComponentRef<typeof UIDateTimePicker.Trigger>,
  IDateTimePickerTriggerProps
>(function DateTimePickerTrigger(
  { className, size = 'md', variant = 'plain', ...props },
  ref
) {
  const { disabled, isOpen, setIsOpen } = useDateTimePicker();

  return (
    <UIDateTimePicker.Trigger
      // Ours: the field reads as focused while its picker is open, so it's clear
      // which value is being changed (Start or End).
      className={dateTimePickerTriggerStyle({
        class: `${isOpen ? 'border-2 border-strong' : ''} ${className ?? ''}`,
        size,
        variant,
      })}
      ref={ref}
      context={{ size, variant }}
      disabled={disabled}
      onPress={() => !disabled && setIsOpen(true)}
      {...props}
    />
  );
});

type IDateTimePickerInputProps = VariantProps<typeof dateTimePickerInputStyle> &
  React.ComponentProps<typeof UIDateTimePicker.Input> & { className?: string };

const DateTimePickerInput = React.forwardRef<
  React.ComponentRef<typeof UIDateTimePicker.Input>,
  IDateTimePickerInputProps
>(function DateTimePickerInput({ className, ...props }, ref) {
  const { size: parentSize, variant: parentVariant } = useStyleContext(SCOPE);
  const { value, placeholder, format } = useDateTimePicker();
  const { i18n } = useTranslation();

  const displayValue = useMemo(() => {
    if (!value) return '';
    if (format) {
      return formatDate(value, format);
    }
    return value.toLocaleString(nativeLocale(i18n.language));
  }, [value, format, i18n.language]);

  return (
    <UIDateTimePicker.Input
      className={dateTimePickerInputStyle({
        class: className,
        parentVariants: {
          size: parentSize,
          variant: parentVariant,
        },
      })}
      ref={ref}
      value={displayValue}
      placeholder={placeholder}
      // The same placeholder colour as Input.
      placeholderTextColorClassName="accent-placeholder"
      editable={false}
      style={{ pointerEvents: 'none' }}
      {...props}
    />
  );
});

type IDateTimePickerIconProps = VariantProps<typeof dateTimePickerIconStyle> &
  React.ComponentProps<typeof UIDateTimePicker.Icon> & { className?: string };

const DateTimePickerIcon = React.forwardRef<
  React.ComponentRef<typeof UIDateTimePicker.Icon>,
  IDateTimePickerIconProps
>(function DateTimePickerIcon({ className, size, ...props }, ref) {
  const { size: parentSize } = useStyleContext(SCOPE);

  if (typeof size === 'number') {
    return (
      <UIDateTimePicker.Icon
        ref={ref as never}
        {...props}
        className={dateTimePickerIconStyle({ class: className })}
        size={size}
      />
    );
  }

  return (
    <UIDateTimePicker.Icon
      className={dateTimePickerIconStyle({
        class: className,
        size,
        parentVariants: {
          size: parentSize,
        },
      })}
      ref={ref as never}
      {...props}
    />
  );
});

// The native picker's month and day names follow the app language (plan 28).
function nativeLocale(language: string): string {
  return { hi: 'hi-IN', mr: 'mr-IN' }[language.split('-')[0]] ?? 'en-IN';
}

function formatDate(date: Date, format: string): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return format
    .replace('YYYY', date.getFullYear().toString())
    .replace('MM', pad(date.getMonth() + 1))
    .replace('DD', pad(date.getDate()))
    .replace('HH', pad(date.getHours()))
    .replace('mm', pad(date.getMinutes()))
    .replace('ss', pad(date.getSeconds()));
}

export {
  DateTimePicker, DateTimePickerIcon, DateTimePickerInput, DateTimePickerTrigger
};
