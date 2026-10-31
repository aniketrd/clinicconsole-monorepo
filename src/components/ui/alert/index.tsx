'use client';
import { createAlert } from '@gluestack-ui/core/alert/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva, useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import { typeClass } from '@/lib/script';
import React from 'react';
import { X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

const SCOPE = 'ALERT';

const alertStyle = tva({
  base: 'flex-row items-center gap-2.5 rounded-md px-3.5 py-3',
  variants: {
    variant: {
      mint: 'bg-mint',
      butter: 'bg-butter',
      rose: 'bg-rose',
    },
  },
});

const alertTextStyle = tva({
  base: 'flex-1',
  parentVariants: {
    variant: {
      mint: 'text-mint-foreground',
      butter: 'text-butter-foreground',
      rose: 'text-rose-foreground',
    },
  },
});

const alertIconStyle = tva({
  base: 'fill-none h-5 w-5',
  parentVariants: {
    variant: {
      mint: 'text-mint-foreground',
      butter: 'text-butter-foreground',
      rose: 'text-rose-foreground',
    },
  },
});

const StyledUIIcon = withUniwind(UIIcon);

export const UIAlert = createAlert({
  Root: withStyleContext(View, SCOPE),
  Text: Text,
  Icon: StyledUIIcon,
});

type IAlertProps = Omit<
  React.ComponentPropsWithoutRef<typeof UIAlert>,
  'context'
> &
  VariantProps<typeof alertStyle>;

const Alert = React.forwardRef<React.ComponentRef<typeof UIAlert>, IAlertProps>(
  function Alert({ className, variant = 'mint', ...props }, ref) {
    return (
      <UIAlert
        className={alertStyle({ variant, class: className })}
        context={{ variant }}
        ref={ref}
        {...props}
      />
    );
  }
);

type IAlertTextProps = React.ComponentPropsWithoutRef<typeof UIAlert.Text> &
  VariantProps<typeof alertTextStyle>;

const AlertText = React.forwardRef<
  React.ComponentRef<typeof UIAlert.Text>,
  IAlertTextProps
>(function AlertText({ className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UIAlert.Text
      className={alertTextStyle({
        class: `${typeClass('label', props.children)} ${className ?? ''}`,
        parentVariants: {
          variant: parentVariant,
        },
      })}
      {...props}
      ref={ref}
    />
  );
});

type IAlertIconProps = React.ComponentPropsWithoutRef<typeof UIAlert.Icon> &
  VariantProps<typeof alertIconStyle> & {
    height?: number;
    width?: number;
  };

const AlertIcon = React.forwardRef<
  React.ComponentRef<typeof UIAlert.Icon>,
  IAlertIconProps
>(function AlertIcon({ className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UIAlert.Icon
      className={alertIconStyle({
        parentVariants: {
          variant: parentVariant,
        },
        class: className,
      })}
      {...props}
      ref={ref}
    />
  );
});

type IAlertCloseProps = React.ComponentPropsWithoutRef<typeof Pressable> & {
  accessibilityLabel: string;
};

function AlertClose({ className, ...props }: IAlertCloseProps) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={12}
      className={`active:opacity-60 ${className ?? ''}`}
      {...props}
    >
      <UIAlert.Icon
        as={X}
        className={alertIconStyle({ parentVariants: { variant: parentVariant } })}
      />
    </Pressable>
  );
}

Alert.displayName = 'Alert';
AlertText.displayName = 'AlertText';
AlertIcon.displayName = 'AlertIcon';

export { Alert, AlertClose, AlertIcon, AlertText };
