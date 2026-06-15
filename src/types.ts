/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StudentScore {
  name: string;
  // Map of exam/subject name to score
  scores: Record<string, number>;
}

export interface ExamStats {
  examName: string;
  mean: number;
  stdDev: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  skewness: number;
  percentiles: {
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  scoresCount: number;
}

export interface StudentStats {
  studentName: string;
  scoresList: { examName: string; score: number }[];
  mean: number;
  stdDev: number;
  coefficientOfVariation: number; // CV = stdDev / mean
  skewness: number; // Skewness of student's own scores across different exams
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  percentileRoles: Record<string, number>; // Rank percentile in each exam
}
