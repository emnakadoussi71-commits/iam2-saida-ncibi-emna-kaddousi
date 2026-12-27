import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState, ErrorState, LoadingState, OfflineBanner } from '@/components/StateViews';
import { COURSE_CATEGORIES } from '@/db/seedData';
import {
  useCourses,
  useEducationalResources,
  useSavedBooks,
  useToggleSavedBook,
} from '@/features/courses/hooks';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { getOpenLibraryWorkUrl } from '@/lib/api';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import type { ReferenceBook } from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export function CatalogContent({ initialCategory }: { initialCategory?: string }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory || 'All'
  );
  const { isOnline } = useNetworkStatus();

  const { data: courses, isLoading, error, refetch } = useCourses({
    search,
    category: selectedCategory,
  });

  const activeSubjectSlug = useMemo(() => {
    const match = COURSE_CATEGORIES.find((c) => c.name === selectedCategory);
    return match?.slug ?? 'computer_science';
  }, [selectedCategory]);

  const {
    data: resources,
    isLoading: resourcesLoading,
    error: resourcesError,
    refetch: refetchResources,
  } = useEducationalResources(activeSubjectSlug, true);

  const { data: savedBooks } = useSavedBooks();
  const toggleSavedBook = useToggleSavedBook();

  const savedIds = useMemo(
    () => new Set((savedBooks ?? []).map((b) => b.id)),
    [savedBooks]
  );

  const categories = ['All', ...COURSE_CATEGORIES.map((c) => c.name)];

  const handleOpenBook = async (book: ReferenceBook) => {
    const url = getOpenLibraryWorkUrl(book.openLibraryKey);
    await WebBrowser.openBrowserAsync(url);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {!isOnline ? <OfflineBanner /> : null}

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={Colors.textMuted} />
        <TextInput
          placeholder="Search courses, instructors, or topics..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          accessibilityLabel="Search courses"
          returnKeyType="search"
        />
        {search.length > 0 ? (
          <Pressable
            onPress={() => setSearch('')}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={8}
          >
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={categories}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item }) => {
          const active = selectedCategory === item;
          return (
            <Pressable
              onPress={() => setSelectedCategory(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item}
              </Text>
            </Pressable>
          );
        }}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Courses</Text>
        <Text style={styles.countText}>{courses?.length ?? 0} available</Text>
      </View>

      {isLoading ? (
        <LoadingState message="Loading course catalog..." />
      ) : error ? (
        <ErrorState
          message="Could not load local courses from SQLite."
          onRetry={() => void refetch()}
        />
      ) : !courses || courses.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No matching courses"
          message="Try a different keyword or select another category."
          actionLabel="Reset filters"
          onAction={() => {
            setSearch('');
            setSelectedCategory('All');
          }}
        />
      ) : (
        <View style={styles.courseList}>
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onPress={() => router.push(`/courses/${course.id}`)}
            />
          ))}
        </View>
      )}

      {/* Live External REST API Section (Open Library + TanStack Query) */}
      <View style={styles.apiSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.apiTitleRow}>
            <Text style={styles.sectionTitle}>Recommended Textbooks</Text>
            <Badge
              label="Open Library API"
              backgroundColor={Colors.accentSoft}
              color={Colors.accent}
            />
          </View>
        </View>
        <Text style={styles.apiSubtitle}>
          Live reference books for{' '}
          <Text style={styles.bold}>
            {selectedCategory === 'All' ? 'Computer Science' : selectedCategory}
          </Text>
          . Bookmark any title to save it offline in SQLite.
        </Text>

        {resourcesLoading ? (
          <Card>
            <LoadingState message="Fetching live resources from Open Library..." />
          </Card>
        ) : resourcesError ? (
          <Card>
            <ErrorState
              title="Live library unavailable"
              message={
                isOnline
                  ? resourcesError.message
                  : 'You are offline. Saved textbooks remain accessible in My Learning.'
              }
              onRetry={() => void refetchResources()}
            />
          </Card>
        ) : !resources || resources.books.length === 0 ? (
          <Card>
            <EmptyState
              icon="library-outline"
              title="No textbooks found"
              message="Try switching categories to discover more academic titles."
            />
          </Card>
        ) : (
          <View style={styles.bookList}>
            {resources.books.map((book) => {
              const saved = savedIds.has(book.id);
              return (
                <Card key={book.id} style={styles.bookCard}>
                  <View style={styles.bookRow}>
                    <View style={styles.bookIcon}>
                      <Ionicons name="book" size={20} color={Colors.accent} />
                    </View>
                    <View style={styles.bookMeta}>
                      <Text style={styles.bookTitle} numberOfLines={2}>
                        {book.title}
                      </Text>
                      <Text style={styles.bookAuthor} numberOfLines={1}>
                        {book.authors}
                        {book.firstPublishYear ? ` · ${book.firstPublishYear}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => toggleSavedBook.mutate({ book, saved })}
                      accessibilityRole="button"
                      accessibilityLabel={
                        saved ? `Remove ${book.title} from offline library` : `Save ${book.title} offline`
                      }
                      style={[styles.bookmarkBtn, saved && styles.bookmarkBtnActive]}
                    >
                      <Ionicons
                        name={saved ? 'bookmark' : 'bookmark-outline'}
                        size={18}
                        color={saved ? Colors.textInverse : Colors.secondary}
                      />
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={() => void handleOpenBook(book)}
                    style={styles.bookLink}
                    accessibilityRole="link"
                  >
                    <Text style={styles.bookLinkText}>View on Open Library</Text>
                    <Ionicons name="open-outline" size={14} color={Colors.secondary} />
                  </Pressable>
                </Card>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
    paddingVertical: 10,
  },
  chipRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.primary,
  },
  countText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  courseList: {
    gap: Spacing.md,
  },
  apiSection: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  apiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  apiSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  bold: {
    fontWeight: '700',
    color: Colors.text,
  },
  bookList: {
    gap: Spacing.sm + 2,
  },
  bookCard: {
    gap: Spacing.sm,
    padding: Spacing.md + 2,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bookIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm + 2,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookMeta: {
    flex: 1,
    gap: 2,
  },
  bookTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
    fontSize: 14,
  },
  bookAuthor: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  bookmarkBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondarySoft,
  },
  bookmarkBtnActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  bookLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingLeft: 52,
  },
  bookLinkText: {
    ...Typography.label,
    color: Colors.secondary,
    fontWeight: '600',
  },
});
