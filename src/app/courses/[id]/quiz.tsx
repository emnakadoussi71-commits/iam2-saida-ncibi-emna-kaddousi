import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState, LoadingState } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import { useCourseDetails } from '@/features/courses/hooks';
import {
  useCourseQuizHistory,
  useQuizQuestions,
  useSubmitQuizResult,
} from '@/features/quizzes/hooks';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function QuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const { data: course } = useCourseDetails(id);
  const { data: questions, isLoading } = useQuizQuestions(id);
  const { data: history } = useCourseQuizHistory(user?.uid, id);
  const submitQuiz = useSubmitQuizResult(user?.uid, id);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasChecked, setHasChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [finalPercentage, setFinalPercentage] = useState(0);

  if (isLoading) {
    return <LoadingState message="Loading quiz questions..." />;
  }

  if (!questions || questions.length === 0) {
    return (
      <EmptyState
        icon="help-circle-outline"
        title="No quiz yet"
        message="This course does not have quiz questions configured yet."
        actionLabel="Go Back"
        onAction={() => router.back()}
      />
    );
  }

  const question = questions[currentIndex];
  const isCorrect = selectedOption === question.correctIndex;

  const handleCheckAnswer = () => {
    if (selectedOption === null) return;
    setHasChecked(true);
    if (selectedOption === question.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    const isLast = currentIndex === questions.length - 1;
    if (isLast) {
      const pct = Math.round((score / questions.length) * 100);
      setFinalPercentage(pct);
      setFinished(true);
      try {
        await submitQuiz.mutateAsync({
          score,
          totalQuestions: questions.length,
        });
      } catch {
        // Keep results visible even if save throws
      }
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setHasChecked(false);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setHasChecked(false);
    setScore(0);
    setFinished(false);
    setFinalPercentage(0);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: `${course?.title ?? 'Course'} Quiz` }} />

      {finished ? (
        <Card elevated style={styles.resultCard}>
          <View
            style={[
              styles.trophyCircle,
              {
                backgroundColor:
                  finalPercentage >= 70 ? Colors.successSoft : Colors.warningSoft,
              },
            ]}
          >
            <Ionicons
              name={finalPercentage >= 70 ? 'trophy' : 'ribbon-outline'}
              size={38}
              color={finalPercentage >= 70 ? Colors.success : Colors.warning}
            />
          </View>
          <Text style={styles.resultTitle}>
            {finalPercentage >= 70 ? 'Great job!' : 'Keep practicing!'}
          </Text>
          <Text style={styles.resultScore}>{finalPercentage}%</Text>
          <Text style={styles.resultSubtitle}>
            You answered {score} out of {questions.length} questions correctly. Results
            are saved to SQLite history.
          </Text>
          <View style={styles.resultButtons}>
            <Button
              title="Retry Quiz"
              onPress={handleRestart}
              variant="secondary"
              style={styles.flexOne}
            />
            <Button
              title="Back to Course"
              onPress={() => router.back()}
              variant="outline"
              style={styles.flexOne}
            />
          </View>
        </Card>
      ) : (
        <>
          <Card style={styles.progressCard}>
            <ProgressBar
              progress={Math.round(((currentIndex + 1) / questions.length) * 100)}
              color={Colors.accent}
              showLabel
              label={`Question ${currentIndex + 1} of ${questions.length}`}
            />
          </Card>

          <Card elevated style={styles.questionCard}>
            <Badge
              label="Multiple Choice"
              backgroundColor={Colors.accentSoft}
              color={Colors.accent}
            />
            <Text style={styles.prompt}>{question.prompt}</Text>

            <View style={styles.optionsList}>
              {question.options.map((opt, idx) => {
                const selected = selectedOption === idx;
                const isAnswer = idx === question.correctIndex;

                let borderColor: string = Colors.border;
                let bgColor: string = Colors.surface;

                if (hasChecked) {
                  if (isAnswer) {
                    borderColor = Colors.success;
                    bgColor = Colors.successSoft;
                  } else if (selected && !isAnswer) {
                    borderColor = Colors.danger;
                    bgColor = Colors.dangerSoft;
                  }
                } else if (selected) {
                  borderColor = Colors.secondary;
                  bgColor = Colors.secondarySoft;
                }

                return (
                  <Pressable
                    key={idx}
                    disabled={hasChecked}
                    onPress={() => setSelectedOption(idx)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={[
                      styles.optionItem,
                      { borderColor, backgroundColor: bgColor },
                    ]}
                  >
                    <View
                      style={[
                        styles.optionKey,
                        selected && !hasChecked && { backgroundColor: Colors.secondary },
                        hasChecked && isAnswer && { backgroundColor: Colors.success },
                        hasChecked && selected && !isAnswer && { backgroundColor: Colors.danger },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionKeyText,
                          ((selected && !hasChecked) ||
                            (hasChecked && (isAnswer || selected))) && {
                            color: Colors.textInverse,
                          },
                        ]}
                      >
                        {String.fromCharCode(65 + idx)}
                      </Text>
                    </View>
                    <Text style={styles.optionText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>

            {hasChecked ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: isCorrect
                      ? Colors.successSoft
                      : Colors.dangerSoft,
                  },
                ]}
              >
                <Ionicons
                  name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                  size={20}
                  color={isCorrect ? Colors.success : Colors.danger}
                />
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.feedbackTitle,
                      { color: isCorrect ? Colors.success : Colors.danger },
                    ]}
                  >
                    {isCorrect ? 'Correct!' : 'Not quite right'}
                  </Text>
                  <Text style={styles.feedbackText}>{question.explanation}</Text>
                </View>
              </View>
            ) : null}

            {!hasChecked ? (
              <Button
                title="Check Answer"
                onPress={handleCheckAnswer}
                disabled={selectedOption === null}
                variant="secondary"
                fullWidth
              />
            ) : (
              <Button
                title={
                  currentIndex === questions.length - 1
                    ? 'Finish & View Score'
                    : 'Next Question'
                }
                onPress={() => void handleNext()}
                variant="primary"
                fullWidth
              />
            )}
          </Card>
        </>
      )}

      {/* Quiz History */}
      {history && history.length > 0 ? (
        <View style={styles.historyBlock}>
          <Text style={styles.historyTitle}>Previous Attempts</Text>
          {history.map((item) => (
            <Card key={item.id} style={styles.historyCard}>
              <View style={styles.historyRow}>
                <View style={styles.flexOne}>
                  <Text style={styles.historyScore}>
                    {item.score} / {item.totalQuestions} correct
                  </Text>
                  <Text style={styles.historyDate}>
                    {new Date(item.takenAt).toLocaleString()}
                  </Text>
                </View>
                <Badge
                  label={`${item.percentage}%`}
                  backgroundColor={
                    item.percentage >= 70 ? Colors.successSoft : Colors.warningSoft
                  }
                  color={item.percentage >= 70 ? Colors.success : Colors.warning}
                />
              </View>
            </Card>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  progressCard: {
    padding: Spacing.md + 2,
  },
  questionCard: {
    gap: Spacing.lg,
  },
  prompt: {
    ...Typography.h3,
    color: Colors.text,
    lineHeight: 25,
  },
  optionsList: {
    gap: Spacing.sm + 2,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1.5,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  optionKey: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionKeyText: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  optionText: {
    ...Typography.bodyMedium,
    color: Colors.text,
    flex: 1,
  },
  feedbackBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    alignItems: 'flex-start',
  },
  feedbackTitle: {
    ...Typography.caption,
    fontWeight: '700',
  },
  feedbackText: {
    ...Typography.caption,
    color: Colors.text,
  },
  resultCard: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xxl,
  },
  trophyCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTitle: {
    ...Typography.h2,
    color: Colors.primary,
  },
  resultScore: {
    fontSize: 42,
    fontWeight: '800',
    color: Colors.secondary,
  },
  resultSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  resultButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.sm,
  },
  historyBlock: {
    gap: Spacing.sm,
  },
  historyTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  historyCard: {
    padding: Spacing.md,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyScore: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  historyDate: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
});
