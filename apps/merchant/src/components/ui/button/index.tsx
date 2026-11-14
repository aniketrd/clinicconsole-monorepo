'use client';
import { createButton } from '@gluestack-ui/core/button/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import {
  tva,
  useStyleContext,
  withStyleContext,
  type VariantProps,
} from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import { PressableScale } from '@/components/ui/pressable-scale';
import { detectScript, typeClass } from '@/lib/script';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
const SCOPE = 'BUTTON';
const Root = withStyleContext(PressableScale, SCOPE);
const StyledUIIcon = withUniwind(UIIcon);
const UIButton = createButton({
  Root: Root,
  Text,
  Group: View,
  Spinner: ActivityIndicator,
  Icon: StyledUIIcon,
});
// Setu Light buttons (design/merchant-mobile/05 Design System/components/Button):
// one peach primary per screen, tonal for everything else, rose to cancel or
// destroy, white with a strong outline to add. Labels are Title Case.
const buttonStyle = tva({
  base: 'flex-row items-center justify-center gap-2.5 rounded-lg data-[focus-visible=true]:web:outline-none data-[focus-visible=true]:web:ring-[3px] data-[focus-visible=true]:web:ring-strong/35 data-[disabled=true]:opacity-40',
  variants: {
    variant: {
      primary: 'bg-primary',
      tonal: 'bg-tonal',
      destructive: 'bg-rose',
      add: 'border-[1.5px] border-strong bg-card',
      // White circle icon buttons on a tint panel (25b Copy, Share).
      surface: 'bg-card',
      ghost: 'min-h-11',
    },
    size: {
      dock: 'min-h-[52px] px-[18px]',
      auth: 'min-h-14 px-[18px]',
      sm: 'min-h-10 gap-1.5 rounded-full px-3.5',
      icon: 'h-11 w-11 rounded-full',
      // Today's session card actions (06): a 2 x 2 grid of 48pt tonal buttons.
      card: 'min-h-12 gap-2 px-2.5',
      // The live queue dock's secondary row (07): icon over a short label.
      tile: 'min-h-14 flex-col gap-[3px] rounded-md px-1 py-1.5',
    },
  },
});
const buttonTextStyle = tva({
  base: 'text-center web:select-none',
  parentVariants: {
    variant: {
      primary: 'text-primary-foreground',
      tonal: 'text-foreground',
      destructive: 'text-rose-foreground',
      add: 'text-strong',
      ghost: 'text-strong',
      surface: 'text-foreground',
    },
  },
});

const buttonSpinnerStyle = tva({
  base: '',
  parentVariants: {
    size: {
      dock: 'h-5 w-5',
      auth: 'h-5 w-5',
      sm: 'h-4 w-4',
      icon: 'h-5 w-5',
      card: 'h-[18px] w-[18px]',
      tile: 'h-[18px] w-[18px]',
    },
  },
});

const buttonIconStyle = tva({
  base: 'fill-none pointer-events-none shrink-0',
  parentVariants: {
    variant: {
      primary: 'text-primary-foreground',
      // Tonal buttons keep an ink label with a strong accent icon.
      tonal: 'text-strong',
      destructive: 'text-rose-foreground',
      add: 'text-strong',
      ghost: 'text-strong',
      surface: 'text-strong',
    },
    size: {
      dock: 'h-5 w-5',
      auth: 'h-5 w-5',
      sm: 'h-4 w-4',
      icon: 'h-5 w-5',
      card: 'h-[18px] w-[18px]',
      tile: 'h-[18px] w-[18px]',
    },
  },
});
const buttonGroupStyle = tva({
  base: '',
  variants: {
    space: {
      'xs': 'gap-1',
      'sm': 'gap-2',
      'md': 'gap-3',
      'lg': 'gap-4',
      'xl': 'gap-5',
      '2xl': 'gap-6',
      '3xl': 'gap-7',
      '4xl': 'gap-8',
    },
    isAttached: {
      true: 'gap-0',
    },
    flexDirection: {
      'row': 'flex-row',
      'column': 'flex-col',
      'row-reverse': 'flex-row-reverse',
      'column-reverse': 'flex-col-reverse',
    },
  },
});
type IButtonProps = Omit<
  React.ComponentPropsWithoutRef<typeof UIButton>,
  'context'
> &
  VariantProps<typeof buttonStyle> & { className?: string };
const Button = React.forwardRef<
  React.ElementRef<typeof UIButton>,
  IButtonProps
>(({ className, variant = 'primary', size = 'dock', ...props }, ref) => {
  return (
    <UIButton
      ref={ref}
      {...props}
      className={buttonStyle({ variant, size, class: className })}
      context={{ variant, size }}
    />
  );
});
type IButtonTextProps = React.ComponentPropsWithoutRef<typeof UIButton.Text> &
  VariantProps<typeof buttonTextStyle> & { className?: string };
const ButtonText = React.forwardRef<
  React.ElementRef<typeof UIButton.Text>,
  IButtonTextProps
>(({ className, ...props }, ref) => {
  const { size: parentSize, variant: parentVariant } = useStyleContext(SCOPE);
  // Dock tiles (07) use the 13px semibold label, so End Session fits four across.
  const type = typeClass(parentSize === 'tile' ? 'badge' : parentSize === 'sm' ? 'button-sm' : 'button', props.children);
  // Devanagari sits high in its line box; nudge it to the optical centre.
  const nudge = detectScript(props.children) === 'devanagari' ? 'pt-[3px]' : '';
  return (
    <UIButton.Text
      ref={ref}
      {...props}
      className={buttonTextStyle({
        parentVariants: {
          variant: parentVariant,
        },
        class: `${type} ${nudge} ${className ?? ''}`,
      })}
    />
  );
});
const ButtonSpinner = React.forwardRef<
  React.ElementRef<typeof UIButton.Spinner>,
  React.ComponentPropsWithoutRef<typeof UIButton.Spinner>
>(({ className, ...props }, ref) => {
  const { size: parentSize } = useStyleContext(SCOPE);
  return <UIButton.Spinner ref={ref} {...props} className={buttonSpinnerStyle({ parentVariants: { size: parentSize }, class: className })} />;
});
type IButtonIcon = React.ComponentPropsWithoutRef<typeof UIButton.Icon> &
  VariantProps<typeof buttonIconStyle> & {
    className?: string | undefined;
    as?: React.ElementType;
    height?: number;
    width?: number;
  };
const ButtonIcon = React.forwardRef<
  React.ElementRef<typeof UIButton.Icon>,
  IButtonIcon
>(({ className, size, ...props }, ref) => {
  const { size: parentSize, variant: parentVariant } = useStyleContext(SCOPE);
  if (typeof size === 'number') {
    return (
      <UIButton.Icon
        ref={ref}
        {...props}
        className={buttonIconStyle({ class: className })}
        size={size}
      />
    );
  } else if (
    (props.height !== undefined || props.width !== undefined) &&
    size === undefined
  ) {
    return (
      <UIButton.Icon
        ref={ref}
        {...props}
        className={buttonIconStyle({ class: className })}
      />
    );
  }
  return (
    <UIButton.Icon
      {...props}
      className={buttonIconStyle({
        parentVariants: {
          size: parentSize,
          variant: parentVariant,
        },
        size,
        class: className,
      })}
      ref={ref}
    />
  );
});
type IButtonGroupProps = React.ComponentPropsWithoutRef<typeof UIButton.Group> &
  VariantProps<typeof buttonGroupStyle>;
const ButtonGroup = React.forwardRef<
  React.ElementRef<typeof UIButton.Group>,
  IButtonGroupProps
>(
  (
    {
      className,
      space = 'md',
      isAttached = false,
      flexDirection = 'column',
      ...props
    },
    ref
  ) => {
    return (
      <UIButton.Group
        className={buttonGroupStyle({
          class: className,
          space,
          isAttached,
          flexDirection,
        })}
        {...props}
        ref={ref}
      />
    );
  }
);
Button.displayName = 'Button';
ButtonText.displayName = 'ButtonText';
ButtonSpinner.displayName = 'ButtonSpinner';
ButtonIcon.displayName = 'ButtonIcon';
ButtonGroup.displayName = 'ButtonGroup';
export { Button, ButtonGroup, ButtonIcon, ButtonSpinner, ButtonText };
