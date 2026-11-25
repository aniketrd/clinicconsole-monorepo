'use client';
import React from 'react';
import { createInput } from '@gluestack-ui/core/input/creator';
import { View, Pressable, TextInput } from 'react-native';
import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import { detectScript } from '@/lib/script';

const SCOPE = 'INPUT';

const StyledUIIcon = withUniwind(UIIcon);

const UIInput = createInput({
  Root: withStyleContext(View, SCOPE),
  Icon: StyledUIIcon,
  Slot: Pressable,
  Input: TextInput,
});


// plain: on the page, white with a resting shadow. field: inside a white card.
// locked: a value that can't be changed here (20b Email), with muted text and a lock.
// size search: the design's 48px search box (06, 11, 28), used only by SearchField.
const inputStyle = tva({
  base: 'w-full flex-row items-center gap-3 rounded-lg border-[1.5px] border-transparent px-3.5 data-[focus=true]:border-2 data-[focus=true]:border-strong data-[focus=true]:web:outline-none data-[invalid=true]:border-2 data-[invalid=true]:border-rose-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
  variants: {
    variant: {
      plain: 'bg-card shadow-rest',
      field: 'bg-field',
      locked: 'bg-field',
    },
    size: {
      default: 'min-h-[52px]',
      search: 'min-h-[48px]',
    },
  },
});

const inputIconStyle = tva({
  base: 'justify-center items-center text-muted-foreground fill-none h-5 w-5',
});

// Trailing actions (show password, scan) are full 44pt targets.
const inputSlotStyle = tva({
  base: 'min-h-11 min-w-11 justify-center items-center web:disabled:cursor-not-allowed',
});

const inputFieldStyle = tva({
  base: 'flex-1 py-1 ios:leading-[0px] web:outline-none web:cursor-text web:data-[disabled=true]:cursor-not-allowed',
  variants: {
    tone: {
      default: 'text-foreground',
      locked: 'text-muted-foreground',
    },
  },
});

type IInputProps = React.ComponentProps<typeof UIInput> &
  VariantProps<typeof inputStyle> & { className?: string };
const Input = React.forwardRef<React.ComponentRef<typeof UIInput>, IInputProps>(
  function Input({ className, variant = 'plain', size = 'default', ...props }, ref) {
    return (
      <UIInput
        ref={ref}
        {...props}
        className={inputStyle({ variant, size, class: className })}
        context={{}}
      />
    );
  }
);

type IInputIconProps = React.ComponentProps<typeof UIInput.Icon> &
  VariantProps<typeof inputIconStyle> & {
    className?: string;
    height?: number;
    width?: number;
  };

const InputIcon = React.forwardRef<
  React.ComponentRef<typeof UIInput.Icon>,
  IInputIconProps
>(function InputIcon({ className, ...props }, ref) {
  return (
    <UIInput.Icon
      ref={ref}
      {...props}
      className={inputIconStyle({ class: className })}
    />
  );
});

type IInputSlotProps = React.ComponentProps<typeof UIInput.Slot> &
  VariantProps<typeof inputSlotStyle> & { className?: string };

const InputSlot = React.forwardRef<
  React.ComponentRef<typeof UIInput.Slot>,
  IInputSlotProps
>(function InputSlot({ className, ...props }, ref) {
  return (
    <UIInput.Slot
      ref={ref}
      {...props}
      className={inputSlotStyle({
        class: className,
      })}
    />
  );
});

type IInputFieldProps = React.ComponentProps<typeof UIInput.Input> &
  VariantProps<typeof inputFieldStyle> & { className?: string; size?: 'default' | 'search' };

const InputField = React.forwardRef<
  React.ComponentRef<typeof UIInput.Input>,
  IInputFieldProps
>(function InputField({ className, tone = 'default', size = 'default', ...props }, ref) {
  const isDevanagari =
    detectScript(props.value || props.placeholder) === 'devanagari';
  // Search text is 15px (Devanagari a step up); 16px on web, or iOS Safari zooms in.
  const textSize = size === 'search' && !isDevanagari ? 'text-[15px] web:text-[16px]' : 'text-[16px]';

  return (
    <UIInput.Input
      ref={ref}
      {...props}
      className={inputFieldStyle({
        tone,
        class: `${textSize} ${isDevanagari ? 'font-deva-regular' : 'font-sans-regular'} ${className ?? ''}`,
      })}
      placeholderTextColorClassName="accent-placeholder"
      cursorColorClassName="accent-strong"
      selectionColorClassName="accent-strong"
    />
  );
});

Input.displayName = 'Input';
InputIcon.displayName = 'InputIcon';
InputSlot.displayName = 'InputSlot';
InputField.displayName = 'InputField';

export { Input, InputField, InputIcon, InputSlot };
