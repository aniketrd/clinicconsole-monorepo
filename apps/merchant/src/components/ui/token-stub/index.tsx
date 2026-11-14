import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { formatToken } from '@/lib/format-token';

type TokenStubProps = {
  value: number;
  // The patient being served: peach, labelled NOW / अभी / आता.
  now?: boolean;
  // Nobody with the doctor (06, 07): neutral, NOW over "--". value is ignored.
  empty?: boolean;
  // hero is the token slip (Booked screen).
  size?: 'md' | 'hero';
  // The notches show the surface behind the stub.
  notchClassName?: string;
  className?: string;
};

// The notched ticket that carries every queue token. Plain numbers, never "#"
// or leading zeros; Devanagari digits in Hindi and Marathi.
function TokenStub({
  value,
  now = false,
  empty = false,
  size = 'md',
  notchClassName = 'bg-card',
  className,
}: TokenStubProps) {
  const { t, i18n } = useTranslation();
  const label = now || empty ? t('token.now') : t('token.label');
  const number = empty ? '--' : formatToken(value, i18n.language);
  const hero = size === 'hero';

  return (
    <View
      accessible
      accessibilityLabel={`${label} ${number}`}
      className={`items-center justify-center ${empty ? 'bg-neutral' : now ? 'bg-primary' : 'bg-tint'} ${
        hero
          ? 'min-w-[150px] rounded-2xl px-7 py-[18px]'
          : 'min-h-14 min-w-[52px] rounded-sm px-2 py-[3px]'
      } ${className ?? ''}`}
    >
      <View
        className={`absolute -left-[5px] h-2.5 w-2.5 rounded-full ${notchClassName}`}
        style={{ top: '50%', marginTop: -5 }}
      />
      <View
        className={`absolute -right-[5px] h-2.5 w-2.5 rounded-full ${notchClassName}`}
        style={{ top: '50%', marginTop: -5 }}
      />
      <Text variant="token-label" className={now ? 'text-foreground' : 'text-strong'}>
        {label}
      </Text>
      <Text variant={hero ? 'token-hero' : 'token'}>{number}</Text>
    </View>
  );
}

export { TokenStub };
