import { CatalogContent } from '@/components/CatalogContent';
import { Colors } from '@/theme';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

export default function CoursesCatalogScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <CatalogContent initialCategory={category} />
    </View>
  );
}
