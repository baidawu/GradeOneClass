/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  ReferenceArea
} from "recharts";
import { Sigma, Calendar, Award, Compass, BarChart4, ArrowUpRight, ArrowDownRight, Info } from "lucide-react";
import { ExamStats, StudentScore } from "../types";

interface ClassOverviewProps {
  students: StudentScore[];
  exams: string[];
  examStats: Record<string, ExamStats>;
}

export default function ClassOverview({ students, exams, examStats }: ClassOverviewProps) {
  const [selectedExam, setSelectedExam] = useState<string>(exams[0] || "");

  if (exams.length === 0 || !selectedExam || !examStats[selectedExam]) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center text-slate-500 shadow-sm border border-slate-100">
        请先在上方导入成绩数据文件
      </div>
    );
  }

  const activeStats = examStats[selectedExam];
  const allScoresForActive = students
    .map(s => s.scores[selectedExam])
    .filter(v => v !== undefined && v !== null && !isNaN(v));

  // Determine skewness classification label
  const getSkewnessDesc = (skew: number) => {
    if (skew > 0.5) {
      return {
        label: "右偏 / 正偏 (Right skewed)",
        badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
        desc: "绝大多数学生成绩分布在低分段，少数几名极高分的尖子生拉高了平均分。考试难度可能偏高。"
      };
    } else if (skew < -0.5) {
      return {
        label: "左偏 / 负偏 (Left skewed)",
        badgeBg: "bg-blue-50 text-blue-800 border-blue-200",
        desc: "大部分学生成绩集中在高分段，低分段学生人数较少，拉低了整体平均分。考试属于基础普测。"
      };
    } else {
      return {
        label: "近似对称分布 (Symmetric)",
        badgeBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
        desc: "分数在平均值两侧分布较为均匀。测试具有非常经典的区分度和科学性。"
      };
    }
  };

  const skewInfo = getSkewnessDesc(activeStats.skewness);

  // Organize histogram data (score buckets)
  const buckets = [
    { name: "不及格 (<60)", range: [0, 59.99], count: 0 },
    { name: "及格 (60-69)", range: [60, 69.99], count: 0 },
    { name: "中等 (70-79)", range: [70, 79.99], count: 0 },
    { name: "良好 (80-89)", range: [80, 89.99], count: 0 },
    { name: "优秀 (90-100)", range: [90, 100], count: 0 },
  ];

  allScoresForActive.forEach(score => {
    for (const bucket of buckets) {
      if (score >= bucket.range[0] && score <= bucket.range[1]) {
        bucket.count++;
        break;
      }
    }
  });

  // Series representation of average change across all exams
  const trendData = exams.map(exam => {
    const stats = examStats[exam];
    return {
      name: exam,
      "平均分": stats ? Math.round(stats.mean * 10) / 10 : 0,
      "标准差": stats ? Math.round(stats.stdDev * 10) / 10 : 0,
      "中位数": stats ? Math.round(stats.percentiles.p50 * 10) / 10 : 0,
    };
  });

  // Calculate boxplot limits dynamically scaled on a horizontal grid
  // To avoid divide-by-zero or weird visual effects:
  const globalMinScore = Math.max(0, Math.min(...students.flatMap(s => Object.values(s.scores))) - 8);
  const globalMaxScore = Math.min(100, Math.max(...students.flatMap(s => Object.values(s.scores))) + 8);
  const scoreDomain = globalMaxScore - globalMinScore;

  const getPercentOffset = (score: number) => {
    const offset = ((score - globalMinScore) / scoreDomain) * 100;
    return `${Math.max(0, Math.min(98, offset))}%`;
  };

  return (
    <div id="class-overview-tab" className="space-y-6">
      {/* Exam selector tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-500" />
            <span>选择多批次考试：</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">切换不同的考试查看特定的班级指标</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {exams.map(exam => (
            <button
              id={`tab-exam-${exam}`}
              key={exam}
              onClick={() => setSelectedExam(exam)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                selectedExam === exam
                  ? "bg-blue-600 border-blue-600 text-white shadow-xs font-bold"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              {exam}
            </button>
          ))}
        </div>
      </div>

      {/* Main bento stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Mean Core Stat */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-800 text-white rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="absolute right-[-15px] bottom-[-15px] opacity-15">
            <Sigma className="w-32 h-32" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100 uppercase tracking-wider">班级平均分</span>
            <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">MEAN</span>
          </div>
          <p className="text-4xl font-extrabold tracking-tight mt-4">
            {activeStats.mean.toFixed(2)}
            <span className="text-lg font-light text-blue-100 ml-1">分</span>
          </p>
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-blue-100">
            <span>总参考学生：</span>
            <span className="font-bold">{activeStats.scoresCount} 人</span>
          </div>
        </div>

        {/* Std Dev core stat */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-medium">标准差 (SD)</span>
              <span className="bg-slate-50 text-slate-500 text-[10px] font-mono font-medium px-2 py-0.5 rounded">
                σ (Sigma)
              </span>
            </div>
            <p className="text-3xl font-bold tracking-tight text-slate-800 mt-4">
              {activeStats.stdDev.toFixed(2)}
              <span className="text-sm font-normal text-slate-400 ml-1">分</span>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-50 text-xs text-slate-500">
            {activeStats.stdDev > 12 ? (
              <span className="text-amber-600 font-medium flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5" /> 离散度偏高，同学间差距大
              </span>
            ) : (
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5" /> 离散度较低，分数较为凝聚
              </span>
            )}
          </div>
        </div>

        {/* Quantile info */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-medium">四分位数与中位数</span>
              <span className="bg-slate-50 text-slate-500 text-[10px] font-mono font-medium px-2 py-0.5 rounded">
                Median & Q1-Q3
              </span>
            </div>
            <div className="grid grid-cols-2 gap-y-2 mt-4">
              <div>
                <p className="text-2xl font-bold text-slate-800">{activeStats.percentiles.p50.toFixed(1)}</p>
                <p className="text-[10px] text-slate-400 font-medium">中位数 (P50)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">{activeStats.iqr.toFixed(1)}</p>
                <p className="text-[10px] text-slate-400 font-medium">四分位距 (IQR)</p>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-50 flex justify-between text-[11px] text-slate-500">
            <span>下四分位 Q1: {activeStats.percentiles.p25.toFixed(1)}</span>
            <span>上四分位 Q3: {activeStats.percentiles.p75.toFixed(1)}</span>
          </div>
        </div>

        {/* Skewness Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-medium">分布偏度 (Skewness)</span>
              <span className="bg-slate-50 text-slate-500 text-[10px] font-mono font-medium px-2 py-0.5 rounded">
                Skew
              </span>
            </div>
            <p className="text-3xl font-bold tracking-tight text-slate-800 mt-4">
              {activeStats.skewness > 0 ? "+" : ""}
              {activeStats.skewness.toFixed(3)}
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-55 flex items-center justify-end">
            <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded border ${skewInfo.badgeBg}`}>
              {skewInfo.label}
            </span>
          </div>
        </div>
      </div>

      {/* Skew description notice */}
      <div className="border-l-4 border-blue-500 bg-white border border-slate-200 rounded-r-2xl p-4 flex gap-3 text-xs leading-relaxed text-slate-600 shadow-2xs">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="text-slate-800 font-bold">偏度解读报告：</strong>
          <p>{skewInfo.desc}</p>
        </div>
      </div>

      {/* Boxplot View */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-500" />
            <span>箱线图与五数概括 (Box Plot Visualization)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">展示分数的区间极值、中心趋势与变异范围</p>
        </div>

        {/* SVG Horizontal Boxplot */}
        <div className="relative py-8 bg-slate-50/50 rounded-2xl px-6 border border-slate-200">
          {/* Axis Labels Group */}
          <div className="relative h-12 w-full">
            {/* Box region representation bar */}
            <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1 bg-slate-200 rounded-full" />
            
            {/* Left Extreme Line / Whiskey */}
            <div 
              className="absolute top-1/4 bottom-1/4 w-0.5 bg-blue-500"
              style={{ left: getPercentOffset(activeStats.min) }}
            >
              <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-white text-[10px] text-slate-500 border border-slate-200 rounded px-1.5 font-mono shadow-2xs whitespace-nowrap">
                下限 {activeStats.min.toFixed(1)}
              </span>
            </div>

            {/* Connecting line Left Whisker */}
            <div 
              className="absolute top-1/2 -translate-y-1/2 h-0.5 bg-blue-500/60"
              style={{ 
                left: getPercentOffset(activeStats.min),
                width: `calc(${getPercentOffset(activeStats.percentiles.p25)} - ${getPercentOffset(activeStats.min)})`
              }}
            />

            {/* Box Body (Q1 to Q3) */}
            <div 
              className="absolute top-2 bottom-2 bg-blue-100 hover:bg-blue-200/80 border-2 border-blue-600 rounded shadow-sm opacity-90 transition-all duration-200"
              style={{ 
                left: getPercentOffset(activeStats.percentiles.p25),
                width: `calc(${getPercentOffset(activeStats.percentiles.p75)} - ${getPercentOffset(activeStats.percentiles.p25)})`
              }}
            >
              <div className="absolute inset-x-0 -bottom-8 flex justify-between px-1 text-[9px] text-slate-400 font-mono select-none">
                <span>Q1 ({activeStats.percentiles.p25.toFixed(1)})</span>
                <span>Q3 ({activeStats.percentiles.p75.toFixed(1)})</span>
              </div>
            </div>

            {/* Median Mark Line */}
            <div 
              className="absolute top-1.5 bottom-1.5 w-1 bg-violet-600 z-10"
              style={{ left: getPercentOffset(activeStats.percentiles.p50) }}
            >
              <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-violet-100 text-[10px] font-bold text-violet-700 border border-violet-200 rounded px-1.5 font-mono shadow-2xs whitespace-nowrap z-20">
                中位 {activeStats.percentiles.p50.toFixed(1)}
              </span>
            </div>

            {/* Connecting line Right Whisker */}
            <div 
              className="absolute top-1/2 -translate-y-1/2 h-0.5 bg-blue-500/60"
              style={{ 
                left: getPercentOffset(activeStats.percentiles.p75),
                width: `calc(${getPercentOffset(activeStats.max)} - ${getPercentOffset(activeStats.percentiles.p75)})`
              }}
            />

            {/* Right Extreme Line / Whiskey */}
            <div 
              className="absolute top-1/4 bottom-1/4 w-0.5 bg-blue-500"
              style={{ left: getPercentOffset(activeStats.max) }}
            >
              <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-white text-[10px] text-slate-500 border border-slate-200 rounded px-1.5 font-mono shadow-2xs whitespace-nowrap">
                上限 {activeStats.max.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Background Ruler Scale Axis */}
          <div className="relative mt-8 pt-2 border-t border-slate-200 flex justify-between text-[10px] text-slate-400 font-mono px-1">
            <span>{globalMinScore.toFixed(0)}分</span>
            <span>{Math.round(globalMinScore + scoreDomain * 0.25)}分</span>
            <span>{Math.round(globalMinScore + scoreDomain * 0.5)}分</span>
            <span>{Math.round(globalMinScore + scoreDomain * 0.75)}分</span>
            <span>{globalMaxScore.toFixed(0)}分</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs bg-slate-50 p-4 rounded-xl">
          <div className="border-r border-slate-200 last:border-0 pr-2">
            <span className="text-slate-400 block mb-0.5">10% 百分位数 (P10)</span>
            <span className="font-mono font-semibold text-slate-700">{activeStats.percentiles.p10.toFixed(1)} 分</span>
          </div>
          <div className="border-r border-slate-200 last:border-0 pr-2">
            <span className="text-slate-400 block mb-0.5">25% 百分位数 (Q1)</span>
            <span className="font-mono font-semibold text-slate-700">{activeStats.percentiles.p25.toFixed(1)} 分</span>
          </div>
          <div className="border-r border-slate-200 last:border-0 pr-2">
            <span className="text-slate-400 block mb-0.5">中位数 (P50/Q2)</span>
            <span className="font-mono font-semibold text-violet-700 font-bold">{activeStats.percentiles.p50.toFixed(1)} 分</span>
          </div>
          <div className="border-r border-slate-200 last:border-0 pr-2">
            <span className="text-slate-400 block mb-0.5">75% 百分位数 (Q3)</span>
            <span className="font-mono font-semibold text-slate-700">{activeStats.percentiles.p75.toFixed(1)} 分</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">90% 百分位数 (P90)</span>
            <span className="font-mono font-semibold text-slate-700">{activeStats.percentiles.p90.toFixed(1)} 分</span>
          </div>
        </div>
      </div>

      {/* Recharts Layout (Distribution Bars and Class Trends) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Score Distribution Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart4 className="w-4 h-4 text-blue-500" />
              <span>分数段人数分布直方图</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">反映本次考试中各分数段的人数占比情况</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets} margin={{ top: 20, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "rgba(37, 99, 235, 0.04)", radius: 8 }}
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    borderRadius: "12px",
                    border: "none",
                    color: "white",
                    fontSize: "12px"
                  }}
                  itemStyle={{ color: "#93c5fd" }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} name="学生人数" maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* All Exam Averages Trend Line */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart4 className="w-4 h-4 text-blue-500" />
              <span>历次考试平均分及波动趋势</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">追踪班级整体成绩在时间轴上的演变走势</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis domain={["dataMin - 10", "dataMax + 10"]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    borderRadius: "12px",
                    border: "none",
                    color: "white",
                    fontSize: "12px"
                  }}
                  itemStyle={{ color: "#f472b6" }}
                />
                <Line
                  type="monotone"
                  dataKey="平均分"
                  stroke="#ec4899"
                  strokeWidth={3}
                  activeDot={{ r: 6 }}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="中位数"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="标准差"
                  stroke="#64748b"
                  strokeWidth={1.5}
                  dot={{ r: 3 }}
                  name="标准差(离散值)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
