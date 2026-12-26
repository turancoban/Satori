export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface WordQuestion {
  id: string;
  answer: string;
  clue: string;
  category: string;
  difficulty: DifficultyLevel;
}

export interface QuestionOutcome {
  questionId: string;
  answer: string;
  solved: boolean;
  revealedCount: number;
  pointsEarned: number;
}
