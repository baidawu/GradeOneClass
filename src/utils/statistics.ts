/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamStats, StudentScore, StudentStats } from "../types";

/**
 * Calculate the mean of an array of numbers
 */
export function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

/**
 * Calculate the population or sample standard deviation
 * Default to population standard deviation as commonly taught in classrooms,
 * but let's provide a safe fallback for small datasets.
 */
export function calculateStdDev(values: number[], isSample = false): number {
  if (values.length <= 1) return 0;
  const mean = calculateMean(values);
  const squaresSum = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0);
  const divisor = isSample ? values.length - 1 : values.length;
  return Math.sqrt(squaresSum / divisor);
}

/**
 * Calculate percentile value using linear interpolation (PERCENTILE.INC method)
 */
export function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  
  // Sort ascending
  const sorted = [...values].sort((a, b) => a - b);
  
  const p = percentile / 100;
  const index = p * (sorted.length - 1);
  const low = Math.floor(index);
  const high = Math.ceil(index);
  
  if (low === high) {
    return sorted[low];
  }
  
  const fraction = index - low;
  return sorted[low] + fraction * (sorted[high] - sorted[low]);
}

/**
 * Calculate the skewness of a distribution (Fisher-Pearson skewness)
 * Safe handling for zero variance and small samples
 */
export function calculateSkewness(values: number[]): number {
  const n = values.length;
  if (n < 3) return 0; // Skewness is unstable for N < 3

  const mean = calculateMean(values);
  const std = calculateStdDev(values, true); // Use sample std dev for standard sample skewness

  if (std === 0) return 0;

  // Third central moment sum
  const sumCubedDeviations = values.reduce(
    (acc, val) => acc + Math.pow((val - mean) / std, 3),
    0
  );

  // Sample adjusted skewness formula
  const skewness = (n / ((n - 1) * (n - 2))) * sumCubedDeviations;
  return isNaN(skewness) ? 0 : skewness;
}

/**
 * Calculate the coefficient of variation (CV)
 */
export function calculateCoefficientOfVariation(values: number[]): number {
  const mean = calculateMean(values);
  if (mean === 0) return 0;
  const std = calculateStdDev(values); // population std dev
  return std / mean;
}

/**
 * Retrieve box plot metrics for a set of scores
 */
export function calculateBoxPlot(values: number[]): {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  outliers: number[];
} {
  if (values.length === 0) {
    return { min: 0, q1: 0, median: 0, q3: 0, max: 0, iqr: 0, outliers: [] };
  }
  
  const sorted = [...values].sort((a, b) => a - b);
  
  const q1 = calculatePercentile(sorted, 25);
  const median = calculatePercentile(sorted, 50);
  const q3 = calculatePercentile(sorted, 75);
  const iqr = q3 - q1;
  
  // Standard outlier limits (1.5 * IQR)
  const lowerBoundary = q1 - 1.5 * iqr;
  const upperBoundary = q3 + 1.5 * iqr;
  
  // Anything outside is an outlier
  const outliers = sorted.filter(v => v < lowerBoundary || v > upperBoundary);
  
  // Min/Max are the lowest and highest values within the non-outlier range
  const nonOutliers = sorted.filter(v => v >= lowerBoundary && v <= upperBoundary);
  
  const min = nonOutliers.length > 0 ? nonOutliers[0] : sorted[0];
  const max = nonOutliers.length > 0 ? nonOutliers[nonOutliers.length - 1] : sorted[sorted.length - 1];
  
  return {
    min,
    q1,
    median,
    q3,
    max,
    iqr,
    outliers
  };
}

/**
 * Calculate stats for all exams in parallel
 */
export function computeAllExamsStats(students: StudentScore[], exams: string[]): Record<string, ExamStats> {
  const statsMap: Record<string, ExamStats> = {};
  
  exams.forEach(exam => {
    // Collect all scores for this particular exam
    const scores = students
      .map(student => student.scores[exam])
      .filter(score => score !== undefined && score !== null && !isNaN(score));
      
    if (scores.length === 0) return;
    
    const mean = calculateMean(scores);
    const stdDev = calculateStdDev(scores);
    const box = calculateBoxPlot(scores);
    const skewness = calculateSkewness(scores);
    
    statsMap[exam] = {
      examName: exam,
      mean,
      stdDev,
      min: box.min,
      q1: box.q1,
      median: box.median,
      q3: box.q3,
      max: box.max,
      iqr: box.iqr,
      skewness,
      percentiles: {
        p10: calculatePercentile(scores, 10),
        p25: box.q1,
        p50: box.median,
        p75: box.q3,
        p90: calculatePercentile(scores, 90),
      },
      scoresCount: scores.length
    };
  });
  
  return statsMap;
}

/**
 * Compute detailed stats for a individual student including comparative percentile rankings
 */
export function computeStudentStats(
  student: StudentScore,
  allStudents: StudentScore[],
  exams: string[]
): StudentStats {
  const scoresList = exams
    .map(examName => ({
      examName,
      score: student.scores[examName]
    }))
    .filter(item => item.score !== undefined && item.score !== null && !isNaN(item.score));
    
  const scoresOnly = scoresList.map(item => item.score);
  const mean = calculateMean(scoresOnly);
  const stdDev = calculateStdDev(scoresOnly);
  const cv = calculateCoefficientOfVariation(scoresOnly);
  const skewness = calculateSkewness(scoresOnly);
  const box = calculateBoxPlot(scoresOnly);
  
  // Calculate historical percentile rankings for this student in each exam
  const percentileRoles: Record<string, number> = {};
  
  exams.forEach(examName => {
    const studentScore = student.scores[examName];
    if (studentScore === undefined || studentScore === null || isNaN(studentScore)) return;
    
    // Get all scores for this exam
    const examScores = allStudents
      .map(s => s.scores[examName])
      .filter(v => v !== undefined && v !== null && !isNaN(v))
      .sort((a, b) => a - b);
      
    if (examScores.length === 0) return;
    
    // How many students scored strictly less than this student
    const lessThanCount = examScores.filter(v => v < studentScore).length;
    // Number of students with same score
    const equalCount = examScores.filter(v => v === studentScore).length;
    
    // Percentile rank: (L + 0.5 * E) / N * 100
    const rank = ((lessThanCount + 0.5 * equalCount) / examScores.length) * 100;
    percentileRoles[examName] = Math.round(rank * 10) / 10;
  });
  
  return {
    studentName: student.name,
    scoresList,
    mean,
    stdDev,
    coefficientOfVariation: cv,
    skewness,
    min: box.min,
    q1: box.q1,
    median: box.median,
    q3: box.q3,
    max: box.max,
    percentileRoles
  };
}
