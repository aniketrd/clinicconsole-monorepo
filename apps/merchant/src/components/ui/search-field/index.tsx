import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { CircleX, Search } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon, InputSlot } from '@/components/ui/input';
import { useTokenColors } from '@/hooks/use-token-colors';

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  // Starts with "Search" and names the fields; it is also the accessibility label.
  placeholder: string;
  // A server search is running: the magnifier becomes a spinner in the same slot, so nothing moves.
  loading?: boolean;
};

// Every search box in the app (plan 36): the design's 48px search size, the
// magnifier or a spinner, and ✕ to clear once there is text.
// The ref is InputField's, as gluestack types it; callers focus it (the Session Board's sticky copy).
type SearchFieldRef = React.ComponentRef<typeof InputField>;

const SearchField = React.forwardRef<SearchFieldRef, SearchFieldProps>(function SearchField(
  { value, onChangeText, placeholder, loading = false },
  ref,
) {
  const { t } = useTranslation();
  const [muted] = useTokenColors(['--color-muted-foreground']);
  return (
    <Input size="search">
      {loading ? (
        <View className="h-5 w-5 items-center justify-center">
          <ActivityIndicator size="small" color={muted} accessibilityLabel={t('common.searching')} />
        </View>
      ) : (
        <InputIcon as={Search} />
      )}
      <InputField
        ref={ref}
        size="search"
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoComplete="off"
        autoCapitalize="none"
        returnKeyType="search"
      />
      {value ? (
        <InputSlot onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel={t('common.clearSearch')}>
          <Icon as={CircleX} size="md" className="text-muted-foreground" />
        </InputSlot>
      ) : null}
    </Input>
  );
});

export { SearchField, type SearchFieldRef };
